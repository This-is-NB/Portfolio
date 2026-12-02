import logging
import re

import psycopg

from .settings import Settings

logger = logging.getLogger("portfolio_assistant")

EMAIL_PATTERN = re.compile(
    r"\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b",
    re.IGNORECASE,
)
PHONE_PATTERN = re.compile(r"(?<!\w)\+?\d[\d\s().-]{5,}\d(?!\w)")


def redact_question(question: str) -> str:
    without_emails = EMAIL_PATTERN.sub("[redacted email]", question)

    def redact_phone(match: re.Match[str]) -> str:
        if sum(character.isdigit() for character in match.group()) >= 7:
            return "[redacted phone]"
        return match.group()

    return PHONE_PATTERN.sub(redact_phone, without_emails)


def record_chat_question(
    question: str,
    had_context: bool,
    answered: bool,
    settings: Settings,
) -> None:
    if not settings.database_url:
        logger.warning("Chat analytics were not saved because DATABASE_URL is missing.")
        return

    try:
        with psycopg.connect(
            settings.database_url,
            connect_timeout=8,
            prepare_threshold=None,
        ) as connection:
            connection.execute(
                """
                INSERT INTO public.chat_question_analytics
                  (question_text, had_context, answered)
                VALUES (%s, %s, %s)
                """,
                (redact_question(question), had_context, answered),
            )
    except psycopg.Error as error:
        logger.warning(
            "Chat analytics write failed (database code: %s, error type: %s).",
            error.sqlstate,
            type(error).__name__,
        )
