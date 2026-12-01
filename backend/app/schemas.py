from typing import Literal

from pydantic import BaseModel, Field


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=1000)


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=2000)
    history: list[HistoryMessage] = Field(default_factory=list, max_length=8)


class SourceCitation(BaseModel):
    chunk_id: str
    project: str
    section: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceCitation]
    insufficient_evidence: bool
