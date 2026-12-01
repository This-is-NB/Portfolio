from dataclasses import dataclass

import psycopg

from .provider import EMBEDDING_DIMENSIONS
from .settings import Settings


@dataclass(frozen=True)
class RetrievedChunk:
    chunk_id: str
    project: str
    section: str
    content: str
    similarity: float


def encode_vector(vector: list[float]) -> str:
    if len(vector) != EMBEDDING_DIMENSIONS:
        raise ValueError(
            f"Expected an embedding with {EMBEDDING_DIMENSIONS} dimensions."
        )
    return "[" + ",".join(format(value, ".8f") for value in vector) + "]"


def retrieve_chunks(
    embedding: list[float],
    settings: Settings,
) -> list[RetrievedChunk]:
    if not settings.database_url:
        raise ValueError("DATABASE_URL is not configured.")

    vector = encode_vector(embedding)
    query = """
        SELECT id, project, section, content,
               1 - (embedding <=> %s::extensions.vector(1536)) AS similarity
        FROM public.portfolio_chunks
        WHERE 1 - (embedding <=> %s::extensions.vector(1536)) >= %s
        ORDER BY embedding <=> %s::extensions.vector(1536)
        LIMIT %s
    """
    with psycopg.connect(
        settings.database_url,
        connect_timeout=8,
        prepare_threshold=None,
    ) as connection:
        rows = connection.execute(
            query,
            (
                vector,
                vector,
                settings.similarity_threshold,
                vector,
                settings.retrieval_limit,
            ),
        ).fetchall()

    return [
        RetrievedChunk(
            chunk_id=row[0],
            project=row[1],
            section=row[2],
            content=row[3],
            similarity=float(row[4]),
        )
        for row in rows
    ]


def consume_chat_request(
    client_hash: str,
    settings: Settings,
) -> bool:
    if not settings.database_url:
        raise ValueError("DATABASE_URL is not configured.")

    query = """
        INSERT INTO public.chat_rate_limits AS limits
          (client_hash, window_started_at, request_count)
        VALUES (%s, now(), 1)
        ON CONFLICT (client_hash) DO UPDATE SET
          request_count = CASE
            WHEN limits.window_started_at <=
              now() - (%s * interval '1 second')
            THEN 1
            ELSE limits.request_count + 1
          END,
          window_started_at = CASE
            WHEN limits.window_started_at <=
              now() - (%s * interval '1 second')
            THEN now()
            ELSE limits.window_started_at
          END
        RETURNING request_count
    """
    with psycopg.connect(
        settings.database_url,
        connect_timeout=8,
        prepare_threshold=None,
    ) as connection:
        with connection.transaction():
            connection.execute(
                "DELETE FROM public.chat_rate_limits "
                "WHERE window_started_at < now() - interval '1 day'"
            )
            result = connection.execute(
                query,
                (
                    client_hash,
                    settings.chat_rate_limit_window_seconds,
                    settings.chat_rate_limit_window_seconds,
                ),
            ).fetchone()

    if result is None:
        raise RuntimeError("The chat rate limiter returned no result.")
    return result[0] <= settings.chat_rate_limit_requests
