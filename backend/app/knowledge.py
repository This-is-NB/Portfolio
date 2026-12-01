import hashlib
import re
from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class KnowledgeChunk:
    chunk_id: str
    project: str
    section: str
    content: str
    source: str = "portfolio_knowledge.md"


def _chunk_id(section: str, project: str, content: str) -> str:
    identity = f"{section}\n{project}\n{content}".encode("utf-8")
    digest = hashlib.sha256(identity).hexdigest()[:12]
    slug = re.sub(r"[^a-z0-9]+", "-", project.lower()).strip("-") or "career"
    return f"{slug}-{digest}"


def load_knowledge(path: Path, max_chars: int = 1800) -> list[KnowledgeChunk]:
    if max_chars < 200:
        raise ValueError("max_chars must be at least 200.")

    section: str | None = None
    project = "Career"
    paragraphs: list[str] = []
    chunks: list[KnowledgeChunk] = []

    def flush() -> None:
        nonlocal paragraphs
        content = "\n".join(paragraphs).strip()
        if content and section:
            chunks.append(
                KnowledgeChunk(
                    chunk_id=_chunk_id(section, project, content),
                    project=project,
                    section=section,
                    content=content,
                )
            )
        paragraphs = []

    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if line.startswith("## "):
            flush()
            section = line[3:].strip()
            project = "Career"
        elif line.startswith("### "):
            flush()
            project = line[4:].removeprefix("Project:").strip()
        elif not line:
            if paragraphs and paragraphs[-1] != "":
                paragraphs.append("")
        else:
            if paragraphs and paragraphs[-1] == "":
                paragraphs.pop()
            paragraphs.append(line)
            if sum(len(part) for part in paragraphs) > max_chars:
                overflow = paragraphs.pop()
                flush()
                paragraphs.append(overflow)

    flush()
    return chunks
