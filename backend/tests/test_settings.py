import pytest

from app.settings import get_settings


def test_settings_select_gemini_with_its_server_key(monkeypatch) -> None:
    monkeypatch.setenv("AI_PROVIDER", "gemini")
    monkeypatch.setenv("GEMINI_API_KEY", "gemini-test-key")

    settings = get_settings()

    assert settings.ai_provider == "gemini"
    assert settings.active_provider_api_key == "gemini-test-key"
    assert settings.gemini_chat_model == "gemini-3.5-flash-lite"
    assert settings.gemini_embedding_model == "gemini-embedding-001"


def test_settings_reject_unknown_ai_provider(monkeypatch) -> None:
    monkeypatch.setenv("AI_PROVIDER", "unknown")

    with pytest.raises(ValueError, match="AI_PROVIDER"):
        get_settings()
