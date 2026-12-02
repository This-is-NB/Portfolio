import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


@dataclass(frozen=True)
class Settings:
    ai_provider: str
    openrouter_api_key: str | None
    gemini_api_key: str | None
    chat_model: str
    chat_fallback_models: tuple[str, ...]
    gemini_chat_model: str
    embedding_model: str
    gemini_embedding_model: str
    database_url: str | None
    rate_limit_hash_secret: str | None
    allowed_origins: tuple[str, ...]
    site_url: str
    similarity_threshold: float
    retrieval_limit: int
    chat_rate_limit_requests: int
    chat_rate_limit_window_seconds: int

    @property
    def active_provider_api_key(self) -> str | None:
        if self.ai_provider == "gemini":
            return self.gemini_api_key
        return self.openrouter_api_key


def get_settings() -> Settings:
    origins = os.getenv(
        "ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,https://this-is-nb.github.io",
    )
    threshold = float(os.getenv("SIMILARITY_THRESHOLD", "0.28"))
    retrieval_limit = int(os.getenv("RETRIEVAL_LIMIT", "5"))
    rate_limit_requests = int(os.getenv("CHAT_RATE_LIMIT_REQUESTS", "8"))
    rate_limit_window_seconds = int(
        os.getenv("CHAT_RATE_LIMIT_WINDOW_SECONDS", "600")
    )
    chat_model = os.getenv(
        "OPENROUTER_CHAT_MODEL",
        "google/gemma-4-31b-it:free",
    )
    ai_provider = os.getenv("AI_PROVIDER", "openrouter").strip().lower()
    if ai_provider not in {"gemini", "openrouter"}:
        raise ValueError("AI_PROVIDER must be either 'gemini' or 'openrouter'.")
    fallback_models = tuple(
        model.strip()
        for model in os.getenv(
            "OPENROUTER_CHAT_FALLBACK_MODELS",
            "google/gemma-4-26b-a4b-it:free,particle-ai/particle-1:free",
        ).split(",")
        if model.strip()
    )
    if not 0 <= threshold <= 1:
        raise ValueError("SIMILARITY_THRESHOLD must be between 0 and 1.")
    if not 1 <= retrieval_limit <= 10:
        raise ValueError("RETRIEVAL_LIMIT must be between 1 and 10.")
    if rate_limit_requests < 1:
        raise ValueError("CHAT_RATE_LIMIT_REQUESTS must be positive.")
    if rate_limit_window_seconds < 1:
        raise ValueError("CHAT_RATE_LIMIT_WINDOW_SECONDS must be positive.")
    if chat_model in fallback_models or len(set(fallback_models)) != len(
        fallback_models
    ):
        raise ValueError("Chat model and fallback models must be unique.")

    return Settings(
        ai_provider=ai_provider,
        openrouter_api_key=os.getenv("OPENROUTER_API_KEY"),
        gemini_api_key=os.getenv("GEMINI_API_KEY"),
        chat_model=chat_model,
        chat_fallback_models=fallback_models,
        gemini_chat_model=os.getenv(
            "GEMINI_CHAT_MODEL",
            "gemini-3.5-flash-lite",
        ),
        embedding_model=os.getenv(
            "OPENROUTER_EMBEDDING_MODEL",
            "openai/text-embedding-3-small",
        ),
        gemini_embedding_model=os.getenv(
            "GEMINI_EMBEDDING_MODEL",
            "gemini-embedding-001",
        ),
        database_url=os.getenv("DATABASE_URL"),
        rate_limit_hash_secret=os.getenv("RATE_LIMIT_HASH_SECRET"),
        allowed_origins=tuple(
            origin.strip() for origin in origins.split(",") if origin.strip()
        ),
        site_url=os.getenv(
            "SITE_URL",
            "https://this-is-nb.github.io/Portfolio/",
        ),
        similarity_threshold=threshold,
        retrieval_limit=retrieval_limit,
        chat_rate_limit_requests=rate_limit_requests,
        chat_rate_limit_window_seconds=rate_limit_window_seconds,
    )
