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
