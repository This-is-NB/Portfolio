from app.analytics import record_chat_question, redact_question
from app.settings import get_settings


def test_redact_question_removes_email_and_phone() -> None:
    question = "Email alex@example.com or call +1 (415) 555-0132 about 2024."

    assert redact_question(question) == (
        "Email [redacted email] or call [redacted phone] about 2024."
    )


def test_record_chat_question_stores_redacted_prompt_and_status(monkeypatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused")
    saved_rows = []

    class FakeConnection:
        def __enter__(self):
            return self

        def __exit__(self, exception_type, exception, traceback):
            return False

        def execute(self, query, parameters):
            saved_rows.append(parameters)

    def connect(*args, **kwargs):
        return FakeConnection()

    monkeypatch.setattr("app.analytics.psycopg.connect", connect)

    record_chat_question(
        "Email alex@example.com; is any relevant context available?",
        had_context=False,
        answered=True,
        settings=get_settings(),
    )

    assert saved_rows == [
        ("Email [redacted email]; is any relevant context available?", False, True)
    ]
