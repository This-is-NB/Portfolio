from pathlib import Path

import psycopg

from app.knowledge import KnowledgeChunk, load_knowledge
from app.provider import create_embeddings
from app.retrieval import encode_vector
from app.settings import get_settings

KNOWLEDGE_PATH = Path(__file__).resolve().parents[1] / "data" / "portfolio_knowledge.md"


def _embedding_text(chunk: KnowledgeChunk) -> str:
    return (
        f"Project: {chunk.project}\n"
        f"Section: {chunk.section}\n"
        f"Content: {chunk.content}"
    )


def ingest() -> int:
    settings = get_settings()
    if not settings.active_provider_api_key:
        key_name = (
            "GEMINI_API_KEY"
            if settings.ai_provider == "gemini"
            else "OPENROUTER_API_KEY"
        )
        raise RuntimeError(f"Set {key_name} before ingestion.")
    if not settings.database_url:
        raise RuntimeError("Set DATABASE_URL before ingestion.")

    chunks = load_knowledge(KNOWLEDGE_PATH)
    if not chunks:
        raise RuntimeError(f"No knowledge chunks were found in {KNOWLEDGE_PATH}.")

    embeddings = create_embeddings(
        [_embedding_text(chunk) for chunk in chunks],
        settings,
        task_type="RETRIEVAL_DOCUMENT",
    )
    if len(embeddings) != len(chunks):
        raise RuntimeError("Embedding count did not match the knowledge chunks.")

    with psycopg.connect(
        settings.database_url,
        connect_timeout=8,
        prepare_threshold=None,
    ) as connection:
        with connection.transaction():
            connection.execute(
                "DELETE FROM public.portfolio_chunks WHERE source_file = %s",
                ("portfolio_knowledge.md",),
            )
            for chunk, embedding in zip(chunks, embeddings, strict=True):
                connection.execute(
                    """
                    INSERT INTO public.portfolio_chunks
                      (id, project, section, source_file, content, embedding)
                    VALUES (%s, %s, %s, %s, %s, %s::extensions.vector(1536))
                    """,
                    (
                        chunk.chunk_id,
                        chunk.project,
                        chunk.section,
                        chunk.source,
                        chunk.content,
                        encode_vector(embedding),
                    ),
                )
    return len(chunks)


if __name__ == "__main__":
    print(f"Ingested {ingest()} reviewed portfolio knowledge chunks.")
