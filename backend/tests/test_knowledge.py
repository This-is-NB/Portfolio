from pathlib import Path

from app.knowledge import load_knowledge


def test_load_knowledge_preserves_project_and_section_metadata(tmp_path: Path) -> None:
    knowledge_file = tmp_path / "knowledge.md"
    knowledge_file.write_text(
        "# Career\n\n## Projects\n\n### Project: Nebula\n\n"
        "A browser project.\n\n### Project: ML Made Easy\n\nA machine-learning app.\n",
        encoding="utf-8",
    )

    chunks = load_knowledge(knowledge_file)

    assert [(chunk.project, chunk.section) for chunk in chunks] == [
        ("Nebula", "Projects"),
        ("ML Made Easy", "Projects"),
    ]
    assert len({chunk.chunk_id for chunk in chunks}) == 2


def test_load_knowledge_splits_large_content_without_losing_text(
    tmp_path: Path,
) -> None:
    knowledge_file = tmp_path / "knowledge.md"
    first = "A" * 150
    second = "B" * 150
    knowledge_file.write_text(
        f"## Work\n\n### Project: Example\n\n{first}\n\n{second}\n",
        encoding="utf-8",
    )

    chunks = load_knowledge(knowledge_file, max_chars=250)

    assert len(chunks) == 2
    assert all(chunk.project == "Example" for chunk in chunks)
    assert "".join(chunk.content for chunk in chunks) == first + second


def test_public_contact_and_resume_are_in_the_retrievable_knowledge() -> None:
    knowledge_file = (
        Path(__file__).resolve().parents[1] / "data" / "portfolio_knowledge.md"
    )

    chunks = load_knowledge(knowledge_file)
    contact_chunk = next(
        chunk
        for chunk in chunks
        if chunk.section == "Contact and public profiles"
        and chunk.project == "Contact and resume"
    )

    assert "namanbansal7274@gmail.com" in contact_chunk.content
    assert "76579 72048" not in contact_chunk.content
    assert "https://www.linkedin.com/in/namanbansa1" in contact_chunk.content
    assert "https://github.com/This-is-NB" in contact_chunk.content
    assert "https://this-is-nb.github.io/Portfolio/resume.pdf" in contact_chunk.content


def test_role_fit_includes_current_role_preferences() -> None:
    knowledge_file = (
        Path(__file__).resolve().parents[1] / "data" / "portfolio_knowledge.md"
    )

    chunks = load_knowledge(knowledge_file)
    role_fit_chunk = next(
        chunk for chunk in chunks if chunk.section == "Role-fit evidence"
    )

    assert "Full-Stack Engineer" in role_fit_chunk.content
    assert "Frontend Engineer" in role_fit_chunk.content
    assert "Forward Deployed Engineer (FDE)" in role_fit_chunk.content
