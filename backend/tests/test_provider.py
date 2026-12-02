from dataclasses import replace

import pytest

import app.provider as provider
from app.provider import ProviderError
from app.settings import Settings


def _settings() -> Settings:
    return Settings(
        ai_provider="openrouter",
        openrouter_api_key="test-key",
        gemini_api_key="gemini-test-key",
        chat_model="google/gemma-4-31b-it:free",
        chat_fallback_models=(
            "google/gemma-4-26b-a4b-it:free",
            "particle-ai/particle-1:free",
        ),
        gemini_chat_model="gemini-3.5-flash-lite",
        embedding_model="openai/text-embedding-3-small",
        gemini_embedding_model="gemini-embedding-001",
        database_url=None,
        rate_limit_hash_secret=None,
        allowed_origins=(),
        site_url="https://example.test",
        similarity_threshold=0.28,
        retrieval_limit=5,
        chat_rate_limit_requests=8,
        chat_rate_limit_window_seconds=600,
    )


def test_chat_completion_uses_token_budget(monkeypatch) -> None:
    captured = {}

    def request(path, payload, settings, timeout=30):
        captured.update(path=path, payload=payload, timeout=timeout)
        return {
            "model": "openrouter/free",
            "choices": [
                {"message": {"content": "Answer"}, "finish_reason": "stop"}
            ],
        }

    monkeypatch.setattr(provider, "_request", request)

    assert provider.create_chat_completion([], _settings()) == "Answer"
    assert captured["payload"]["model"] == "google/gemma-4-31b-it:free"
    assert captured["payload"]["models"] == [
        "google/gemma-4-26b-a4b-it:free",
        "particle-ai/particle-1:free",
    ]
    assert captured["payload"]["max_tokens"] == provider.MAX_OUTPUT_TOKENS
    assert captured["timeout"] == 60


def test_gemini_chat_completion_maps_roles_and_limits_output(monkeypatch) -> None:
    captured = {}

    def request(model, method, payload, settings, timeout=30):
        captured.update(model=model, method=method, payload=payload, timeout=timeout)
        return {
            "modelVersion": "gemini-3.5-flash-lite",
            "candidates": [
                {
                    "content": {"parts": [{"text": "Short answer."}]},
                    "finishReason": "STOP",
                }
            ],
        }

    monkeypatch.setattr(provider, "_gemini_request", request)
    settings = replace(_settings(), ai_provider="gemini")

    answer = provider.create_chat_completion(
        [
            {"role": "system", "content": "Use the supplied evidence."},
            {"role": "user", "content": "Question"},
            {"role": "assistant", "content": "Earlier answer"},
        ],
        settings,
    )

    assert answer == "Short answer."
    assert captured["model"] == "gemini-3.5-flash-lite"
    assert captured["method"] == "generateContent"
    assert captured["payload"]["systemInstruction"]["parts"] == [
        {"text": "Use the supplied evidence."}
    ]
    assert captured["payload"]["contents"] == [
        {"role": "user", "parts": [{"text": "Question"}]},
        {"role": "model", "parts": [{"text": "Earlier answer"}]},
    ]
    assert (
        captured["payload"]["generationConfig"]["maxOutputTokens"]
        == provider.MAX_OUTPUT_TOKENS
    )


def test_gemini_embeddings_use_retrieval_task_and_existing_vector_size(
    monkeypatch,
) -> None:
    captured = {}

    def request(model, method, payload, settings, timeout=30):
        captured.update(model=model, method=method, payload=payload)
        return {
            "embeddings": [
                {"values": [0.25] * provider.EMBEDDING_DIMENSIONS}
            ]
        }

    monkeypatch.setattr(provider, "_gemini_request", request)
    settings = replace(_settings(), ai_provider="gemini")

    embeddings = provider.create_embeddings(
        ["A retrieval document"],
        settings,
        task_type="RETRIEVAL_DOCUMENT",
    )

    assert captured["model"] == "gemini-embedding-001"
    assert captured["method"] == "batchEmbedContents"
    assert captured["payload"]["requests"][0]["taskType"] == "RETRIEVAL_DOCUMENT"
    assert (
        captured["payload"]["requests"][0]["outputDimensionality"]
        == provider.EMBEDDING_DIMENSIONS
    )
    assert len(embeddings) == 1
    assert len(embeddings[0]) == provider.EMBEDDING_DIMENSIONS


def test_empty_completion_reports_model_and_finish_reason(monkeypatch) -> None:
    monkeypatch.setattr(
        provider,
        "_request",
        lambda path, payload, settings, timeout=30: {
            "model": "reasoning-model",
            "choices": [
                {
                    "message": {"content": "", "reasoning": "private reasoning"},
                    "finish_reason": "length",
                }
            ],
        },
    )

    with pytest.raises(ProviderError, match="reasoning-model.*finish reason: length") as exc:
        provider.create_chat_completion([], _settings())

    assert "private reasoning" not in str(exc.value)


def test_truncated_completion_is_not_returned_as_a_complete_answer(
    monkeypatch,
) -> None:
    monkeypatch.setattr(
        provider,
        "_request",
        lambda path, payload, settings, timeout=30: {
            "model": "reasoning-model",
            "choices": [
                {
                    "message": {"content": "Partial answer"},
                    "finish_reason": "length",
                }
            ],
        },
    )

    with pytest.raises(ProviderError, match="truncated the answer"):
        provider.create_chat_completion([], _settings())
