from typing import Any

import httpx

from .settings import Settings

OPENROUTER_URL = "https://openrouter.ai/api/v1"
GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta"
EMBEDDING_DIMENSIONS = 1536
MAX_OUTPUT_TOKENS = 700


class ProviderError(Exception):
    def __init__(self, message: str, status_code: int | None = None) -> None:
        super().__init__(message)
        self.status_code = status_code


def _request(
    path: str,
    payload: dict[str, Any],
    settings: Settings,
    timeout: float = 30,
) -> dict[str, Any]:
    if not settings.openrouter_api_key:
        raise ProviderError("The OpenRouter API key is not configured.")

    headers = {
        "Authorization": f"Bearer {settings.openrouter_api_key}",
        "Content-Type": "application/json",
        "HTTP-Referer": settings.site_url,
        "X-Title": "Naman Portfolio Career Assistant",
    }

    try:
        response = httpx.post(
            f"{OPENROUTER_URL}{path}",
            headers=headers,
            json=payload,
            timeout=timeout,
        )
        response.raise_for_status()
    except httpx.TimeoutException as error:
        raise ProviderError("The OpenRouter request timed out.") from error
    except httpx.HTTPStatusError as error:
        provider_message = "The selected model or provider rejected the request."
        try:
            error_body = error.response.json()
            provider_error = (
                error_body.get("error")
                if isinstance(error_body, dict)
                else None
            )
            if isinstance(provider_error, dict):
                message = provider_error.get("message")
                if isinstance(message, str) and message.strip():
                    provider_message = message.strip()[:300]
        except ValueError:
            pass
        raise ProviderError(
            f"OpenRouter returned HTTP {error.response.status_code}: "
            f"{provider_message}",
            status_code=error.response.status_code,
        ) from error
    except httpx.RequestError as error:
        raise ProviderError("OpenRouter could not be reached.") from error

    try:
        result = response.json()
    except ValueError as error:
        raise ProviderError("OpenRouter returned an invalid response.") from error
    if not isinstance(result, dict):
        raise ProviderError("OpenRouter returned an invalid response.")
    return result


def _gemini_request(
    model: str,
    method: str,
    payload: dict[str, Any],
    settings: Settings,
    timeout: float = 30,
) -> dict[str, Any]:
    if not settings.gemini_api_key:
        raise ProviderError("The Gemini API key is not configured.")

    try:
        response = httpx.post(
            f"{GEMINI_URL}/models/{model}:{method}",
            headers={
                "x-goog-api-key": settings.gemini_api_key,
                "Content-Type": "application/json",
            },
            json=payload,
            timeout=timeout,
        )
        response.raise_for_status()
    except httpx.TimeoutException as error:
        raise ProviderError("The Gemini request timed out.") from error
    except httpx.HTTPStatusError as error:
        provider_message = "The selected model rejected the request."
        try:
            error_body = error.response.json()
            provider_error = (
                error_body.get("error")
                if isinstance(error_body, dict)
                else None
            )
            if isinstance(provider_error, dict):
                message = provider_error.get("message")
                if isinstance(message, str) and message.strip():
                    provider_message = message.strip()[:300]
        except ValueError:
            pass
        raise ProviderError(
            f"Gemini returned HTTP {error.response.status_code}: "
            f"{provider_message}",
            status_code=error.response.status_code,
        ) from error
    except httpx.RequestError as error:
        raise ProviderError("Gemini could not be reached.") from error

    try:
        result = response.json()
    except ValueError as error:
        raise ProviderError("Gemini returned an invalid response.") from error
    if not isinstance(result, dict):
        raise ProviderError("Gemini returned an invalid response.")
    return result


def create_embeddings(
    texts: list[str],
    settings: Settings,
    task_type: str = "RETRIEVAL_QUERY",
) -> list[list[float]]:
    if settings.ai_provider == "gemini":
        if not texts:
            return []
        result = _gemini_request(
            settings.gemini_embedding_model,
            "batchEmbedContents",
            {
                "requests": [
                    {
                        "model": f"models/{settings.gemini_embedding_model}",
                        "content": {"parts": [{"text": text}]},
                        "taskType": task_type,
                        "outputDimensionality": EMBEDDING_DIMENSIONS,
                    }
                    for text in texts
                ]
            },
            settings,
            timeout=60,
        )
        data = result.get("embeddings")
        if not isinstance(data, list) or len(data) != len(texts):
            raise ProviderError("Gemini returned an incomplete embedding response.")

        embeddings: list[list[float]] = []
        for item in data:
            values = item.get("values") if isinstance(item, dict) else None
            if (
                not isinstance(values, list)
                or len(values) != EMBEDDING_DIMENSIONS
                or any(not isinstance(value, (int, float)) for value in values)
            ):
                raise ProviderError("Gemini returned an invalid embedding.")
            embeddings.append([float(value) for value in values])
        return embeddings

    result = _request(
        "/embeddings",
        {"model": settings.embedding_model, "input": texts},
        settings,
    )
    data = result.get("data")
    if not isinstance(data, list) or len(data) != len(texts):
        raise ProviderError("OpenRouter returned an incomplete embedding response.")

    indexed_embeddings: list[tuple[int, list[float]]] = []
    for fallback_index, item in enumerate(data):
        if not isinstance(item, dict):
            raise ProviderError("OpenRouter returned an invalid embedding.")
        values = item.get("embedding")
        if (
            not isinstance(values, list)
            or len(values) != EMBEDDING_DIMENSIONS
            or any(not isinstance(value, (int, float)) for value in values)
        ):
            raise ProviderError("OpenRouter returned an invalid embedding.")
        index = item.get("index", fallback_index)
        if not isinstance(index, int):
            raise ProviderError("OpenRouter returned an invalid embedding index.")
        indexed_embeddings.append(
            (index, [float(value) for value in values])
        )

    indexed_embeddings.sort(key=lambda item: item[0])
    return [embedding for _, embedding in indexed_embeddings]


def _create_openrouter_chat_completion(
    messages: list[dict[str, str]],
    settings: Settings,
) -> str:
    payload: dict[str, Any] = {
        "model": settings.chat_model,
        "messages": messages,
        "temperature": 0.2,
        "max_tokens": MAX_OUTPUT_TOKENS,
    }
    if settings.chat_fallback_models:
        payload["models"] = list(settings.chat_fallback_models)

    result = _request(
        "/chat/completions",
        payload,
        settings,
        timeout=60,
    )
    choices = result.get("choices")
    if not isinstance(choices, list) or not choices:
        raise ProviderError("OpenRouter returned no answer.")
    choice = choices[0]
    if not isinstance(choice, dict):
        raise ProviderError("OpenRouter returned an invalid answer.")
    message = choice.get("message")
    if not isinstance(message, dict):
        raise ProviderError("OpenRouter returned an invalid answer.")
    content = message.get("content")
    answer: str | None = None
    if isinstance(content, str) and content.strip():
        answer = content.strip()
    elif isinstance(content, list):
        text_parts = [
            item["text"]
            for item in content
            if isinstance(item, dict)
            and item.get("type") == "text"
            and isinstance(item.get("text"), str)
        ]
        combined_content = "\n".join(part.strip() for part in text_parts).strip()
        if combined_content:
            answer = combined_content

    if answer is None:
        refusal = message.get("refusal")
        if isinstance(refusal, str) and refusal.strip():
            answer = refusal.strip()

    model = result.get("model", settings.chat_model)
    finish_reason = choice.get("finish_reason", "unknown")
    if answer is not None and finish_reason == "length":
        raise ProviderError(
            f"OpenRouter model {model} truncated the answer "
            f"(finish reason: {finish_reason})."
        )
    if answer is not None:
        return answer
    raise ProviderError(
        f"OpenRouter model {model} returned no visible answer "
        f"(finish reason: {finish_reason})."
    )


def _create_gemini_chat_completion(
    messages: list[dict[str, str]],
    settings: Settings,
) -> str:
    system_parts = [
        message["content"]
        for message in messages
        if message["role"] == "system"
    ]
    contents = [
        {
            "role": "model" if message["role"] == "assistant" else "user",
            "parts": [{"text": message["content"]}],
        }
        for message in messages
        if message["role"] != "system"
    ]
    payload: dict[str, Any] = {
        "contents": contents,
        "generationConfig": {
            "temperature": 0.2,
            "maxOutputTokens": MAX_OUTPUT_TOKENS,
        },
    }
    if system_parts:
        payload["systemInstruction"] = {
            "parts": [{"text": "\n\n".join(system_parts)}]
        }

    result = _gemini_request(
        settings.gemini_chat_model,
        "generateContent",
        payload,
        settings,
        timeout=60,
    )
    candidates = result.get("candidates")
    if not isinstance(candidates, list) or not candidates:
        raise ProviderError("Gemini returned no answer.")
    candidate = candidates[0]
    if not isinstance(candidate, dict):
        raise ProviderError("Gemini returned an invalid answer.")
    content = candidate.get("content")
    parts = content.get("parts") if isinstance(content, dict) else None
    answer = (
        "\n".join(
            part["text"].strip()
            for part in parts
            if isinstance(part, dict)
            and isinstance(part.get("text"), str)
            and part["text"].strip()
        ).strip()
        if isinstance(parts, list)
        else ""
    )
    finish_reason = candidate.get("finishReason", "unknown")
    model = result.get("modelVersion", settings.gemini_chat_model)
    if answer and finish_reason == "MAX_TOKENS":
        raise ProviderError(
            f"Gemini model {model} truncated the answer "
            f"(finish reason: {finish_reason})."
        )
    if answer:
        return answer
    raise ProviderError(
        f"Gemini model {model} returned no visible answer "
        f"(finish reason: {finish_reason})."
    )


def create_chat_completion(
    messages: list[dict[str, str]],
    settings: Settings,
) -> str:
    if settings.ai_provider == "gemini":
        return _create_gemini_chat_completion(messages, settings)
    return _create_openrouter_chat_completion(messages, settings)
