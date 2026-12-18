from fastapi.testclient import TestClient
import pytest

import app.main as main
from app.retrieval import RetrievedChunk

client = TestClient(main.app)


@pytest.fixture(autouse=True)
def disable_chat_analytics(monkeypatch) -> None:
    monkeypatch.setattr(main, "record_chat_question", lambda *args, **kwargs: None)


def test_chat_preflight_allows_localhost_and_loopback_origins() -> None:
    for origin in ("http://localhost:5173", "http://127.0.0.1:5173"):
        response = client.options(
            "/chat",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "POST",
                "Access-Control-Request-Headers": "content-type",
            },
        )

        assert response.status_code == 200
        assert response.headers["access-control-allow-origin"] == origin


def test_unknown_personal_question_uses_llm_but_marks_missing_evidence(
    monkeypatch,
) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    monkeypatch.setenv("RATE_LIMIT_HASH_SECRET", "test-secret")
    monkeypatch.setattr(main, "consume_chat_request", lambda client_hash, settings: True)
    monkeypatch.setattr(main, "create_embeddings", lambda texts, settings: [[0.0] * 1536])
    monkeypatch.setattr(main, "retrieve_chunks", lambda embedding, settings: [])
    captured_messages = []

    def generate(messages, settings):
        captured_messages.extend(messages)
        return "I don't have that personal information in the reviewed portfolio."

    monkeypatch.setattr(main, "create_chat_completion", generate)

    response = client.post("/chat", json={"question": "What is my favorite food?"})

    assert response.status_code == 200
    assert response.json()["insufficient_evidence"] is True
    assert response.json()["sources"] == []
    assert response.json()["answer"].startswith("I don't have")
    assert "general questions" in captured_messages[0]["content"]


def test_greeting_is_conversational_without_retrieval(monkeypatch) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    monkeypatch.setenv("RATE_LIMIT_HASH_SECRET", "test-secret")
    monkeypatch.setattr(main, "consume_chat_request", lambda client_hash, settings: True)
    monkeypatch.setattr(
        main,
        "create_embeddings",
        lambda texts, settings: (_ for _ in ()).throw(
            AssertionError("A greeting should not trigger retrieval.")
        ),
    )
    monkeypatch.setattr(
        main,
        "retrieve_chunks",
        lambda embedding, settings: (_ for _ in ()).throw(
            AssertionError("A greeting should not query the vector store.")
        ),
    )
    analytics_records = []

    def record_analytics(question, had_context, answered, settings):
        analytics_records.append((question, had_context, answered))

    monkeypatch.setattr(main, "record_chat_question", record_analytics)
    monkeypatch.setattr(
        main,
        "create_chat_completion",
        lambda messages, settings: "Hi! I can chat or answer questions about Naman's work.",
    )

    response = client.post("/chat", json={"question": "hi what can u answer"})

    assert response.status_code == 200
    assert response.json()["answer"].startswith("Hi!")
    assert response.json()["sources"] == []
    assert response.json()["insufficient_evidence"] is False
    assert analytics_records == [("hi what can u answer", False, True)]


def test_general_question_reaches_llm_without_matching_portfolio_evidence(
    monkeypatch,
) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    monkeypatch.setenv("RATE_LIMIT_HASH_SECRET", "test-secret")
    monkeypatch.setattr(main, "consume_chat_request", lambda client_hash, settings: True)
    monkeypatch.setattr(main, "create_embeddings", lambda texts, settings: [[0.0] * 1536])
    monkeypatch.setattr(main, "retrieve_chunks", lambda embedding, settings: [])
    monkeypatch.setattr(
        main,
        "create_chat_completion",
        lambda messages, settings: "Vector search retrieves items by semantic similarity.",
    )

    response = client.post("/chat", json={"question": "What is vector search?"})

    assert response.status_code == 200
    assert "semantic similarity" in response.json()["answer"]
    assert response.json()["sources"] == []
    assert response.json()["insufficient_evidence"] is False


def test_chat_accepts_both_roles_in_followup_history(monkeypatch) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    monkeypatch.setenv("RATE_LIMIT_HASH_SECRET", "test-secret")
    monkeypatch.setattr(main, "consume_chat_request", lambda client_hash, settings: True)
    retrieval_queries = []
    generation_messages = []
    def create_embeddings(texts, settings):
        retrieval_queries.extend(texts)
        return [[float(index)] + [0.0] * 1535 for index in range(len(texts))]

    current_chunk = RetrievedChunk(
        chunk_id="current-1",
        project="Current question",
        section="Implementation",
        content="Current-question evidence.",
        similarity=0.72,
    )
    duplicate_chunk = RetrievedChunk(
        chunk_id="shared-1",
        project="AIReady",
        section="Repository intelligence",
        content="Relevant repository evidence.",
        similarity=0.65,
    )
    contextual_chunk = RetrievedChunk(
        chunk_id="context-1",
        project="Follow-up context",
        section="Implementation",
        content="Contextual evidence.",
        similarity=0.74,
    )
    stronger_duplicate = RetrievedChunk(
        chunk_id="shared-1",
        project="AIReady",
        section="Repository intelligence",
        content="Relevant repository evidence.",
        similarity=0.85,
    )

    def retrieve(embedding, settings):
        if embedding[0] == 0:
            return [current_chunk, duplicate_chunk]
        return [stronger_duplicate, contextual_chunk]

    monkeypatch.setattr(main, "create_embeddings", create_embeddings)
    monkeypatch.setattr(main, "retrieve_chunks", retrieve)
    monkeypatch.setattr(
        main,
        "create_chat_completion",
        lambda messages, settings: (
            generation_messages.extend(messages) or "Here is more detail."
        ),
    )

    response = client.post(
        "/chat",
        json={
            "question": "Tell me more about AIReady implementation",
            "history": [
                {"role": "user", "content": "Tell me about AIReady"},
                {"role": "assistant", "content": "AIReady is a repository intelligence platform."},
            ],
        },
    )

    assert response.status_code == 200
    assert retrieval_queries == [
        "Tell me more about AIReady implementation",
        "Tell me about AIReady Tell me more about AIReady implementation",
    ]
    assert "repository intelligence platform" not in retrieval_queries[1]
    assert response.json()["sources"] == [
        {
            "chunk_id": "shared-1",
            "project": "AIReady",
            "section": "Repository intelligence",
        },
        {
            "chunk_id": "context-1",
            "project": "Follow-up context",
            "section": "Implementation",
        },
        {
            "chunk_id": "current-1",
            "project": "Current question",
            "section": "Implementation",
        },
    ]
    assert generation_messages[1:3] == [
        {"role": "user", "content": "Tell me about AIReady"},
        {
            "role": "assistant",
            "content": "AIReady is a repository intelligence platform.",
        },
    ]


def test_chat_returns_retrieved_citations(monkeypatch) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    monkeypatch.setenv("RATE_LIMIT_HASH_SECRET", "test-secret")
    monkeypatch.setattr(main, "consume_chat_request", lambda client_hash, settings: True)
    monkeypatch.setattr(main, "create_embeddings", lambda texts, settings: [[0.0] * 1536])
    monkeypatch.setattr(
        main,
        "retrieve_chunks",
        lambda embedding, settings: [
            RetrievedChunk(
                chunk_id="dart-sez-123",
                project="DART-SEZ",
                section="Enterprise platform",
                content="Delivered configurable enterprise workflows.",
                similarity=0.8,
            )
        ],
    )
    monkeypatch.setattr(
        main,
        "create_chat_completion",
        lambda messages, settings: "DART-SEZ is a configurable enterprise platform.",
    )

    response = client.post("/chat", json={"question": "Hi, tell me about DART-SEZ"})

    assert response.status_code == 200
    assert response.json()["insufficient_evidence"] is False
    assert response.json()["sources"] == [
        {
            "chunk_id": "dart-sez-123",
            "project": "DART-SEZ",
            "section": "Enterprise platform",
        }
    ]


def test_chat_deduplicates_and_limits_citations_to_top_retrievals(monkeypatch) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    monkeypatch.setenv("RATE_LIMIT_HASH_SECRET", "test-secret")
    monkeypatch.setattr(main, "consume_chat_request", lambda client_hash, settings: True)
    monkeypatch.setattr(main, "create_embeddings", lambda texts, settings: [[0.0] * 1536])
    monkeypatch.setattr(
        main,
        "retrieve_chunks",
        lambda embedding, settings: [
            RetrievedChunk(
                chunk_id="ai-ready-1",
                project="AIReady",
                section="AI and agentic engineering",
                content="Repository context.",
                similarity=0.8,
            ),
            RetrievedChunk(
                chunk_id="ai-ready-2",
                project="AIReady",
                section="AI and agentic engineering",
                content="Evaluation results.",
                similarity=0.78,
            ),
            RetrievedChunk(
                chunk_id="ai-productivity-1",
                project="AI-enabled developer productivity",
                section="AI and agentic engineering",
                content="Related AI initiatives.",
                similarity=0.6,
            ),
            RetrievedChunk(
                chunk_id="unrelated-1",
                project="Education",
                section="Education",
                content="Degree details.",
                similarity=0.55,
            ),
        ],
    )
    monkeypatch.setattr(
        main,
        "create_chat_completion",
        lambda messages, settings: "AIReady uses repository context.",
    )

    response = client.post("/chat", json={"question": "Tell me about AIReady"})

    assert response.status_code == 200
    assert response.json()["sources"] == [
        {
            "chunk_id": "ai-ready-1",
            "project": "AIReady",
            "section": "AI and agentic engineering",
        },
        {
            "chunk_id": "ai-productivity-1",
            "project": "AI-enabled developer productivity",
            "section": "AI and agentic engineering",
        },
    ]


def test_experience_duration_uses_timeline_and_calculates_without_llm(
    monkeypatch,
) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    monkeypatch.setenv("RATE_LIMIT_HASH_SECRET", "test-secret")
    monkeypatch.setattr(main, "consume_chat_request", lambda client_hash, settings: True)
    retrieval_queries = []
    monkeypatch.setattr(
        main,
        "create_embeddings",
        lambda texts, settings: (
            retrieval_queries.extend(texts) or [[0.0] * 1536]
        ),
    )
    monkeypatch.setattr(
        main,
        "retrieve_chunks",
        lambda embedding, settings: [
            RetrievedChunk(
                chunk_id="career-timeline-123",
                project="Career timeline",
                section="Experience timeline and calculations",
                content=(
                    "JPMorgan Chase SDE internship January 2023 to June 2023; "
                    "full-time SDE from June 2023 to present."
                ),
                similarity=0.8,
            )
        ],
    )
    monkeypatch.setattr(
        main,
        "create_chat_completion",
        lambda messages, settings: (_ for _ in ()).throw(
            AssertionError("A date calculation should use the verified timeline.")
        ),
    )

    response = client.post(
        "/chat",
        json={"question": "How many YOE does Naman have?"},
    )

    assert response.status_code == 200
    result = response.json()
    assert "continuous engineering experience" in result["answer"]
    assert "Full-time SDE experience" in result["answer"]
    assert result["sources"][0]["chunk_id"] == "career-timeline-123"
    assert result["insufficient_evidence"] is False
    assert "years of experience" in retrieval_queries[0]


def test_chat_rejects_oversized_questions() -> None:
    response = client.post("/chat", json={"question": "x" * 2001})

    assert response.status_code == 422


def test_chat_rejects_requests_over_rate_limit(monkeypatch) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    monkeypatch.setenv("RATE_LIMIT_HASH_SECRET", "test-secret")
    monkeypatch.setattr(main, "consume_chat_request", lambda client_hash, settings: False)

    response = client.post("/chat", json={"question": "Tell me about DART-SEZ"})

    assert response.status_code == 429
