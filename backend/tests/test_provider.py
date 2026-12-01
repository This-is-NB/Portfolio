import pytest

import app.provider as provider
from app.provider import ProviderError
from app.settings import Settings


def _settings() -> Settings:
    return Settings(
        openrouter_api_key="test-key",
        chat_model="google/gemma-4-31b-it:free",
        chat_fallback_models=(
            "google/gemma-4-26b-a4b-it:free",
            "particle-ai/particle-1:free",
        ),
        embedding_model="openai/text-embedding-3-small",
        database_url=None,
        rate_limit_hash_secret=None,
        allowed_origins=(),
        site_url="https://example.test",
        similarity_threshold=0.28,
        retrieval_limit=5,
        chat_rate_limit_requests=8,
        chat_rate_limit_window_seconds=600,
    )


def test_chat_completion_uses_larger_output_budget(monkeypatch) -> None:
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
    assert captured["payload"]["max_tokens"] == 2500
    assert captured["timeout"] == 60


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
