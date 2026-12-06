import { ArrowUpRight, MessageCircle, Send, X } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import LatticeLoader from "../../components/LatticeLoader";
import type { LatticeStatus } from "../../components/LatticeLoader";
import Styles from "./CareerAssistant.module.scss";

type Citation = {
  chunk_id: string;
  project: string;
  section: string;
};

type ApiResponse = {
  answer: string;
  sources: Citation[];
  insufficient_evidence: boolean;
};

function isApiResponse(value: unknown): value is ApiResponse {
  if (
    typeof value !== "object" ||
    value === null ||
    !("answer" in value) ||
    typeof value.answer !== "string" ||
    !("insufficient_evidence" in value) ||
    typeof value.insufficient_evidence !== "boolean" ||
    !("sources" in value) ||
    !Array.isArray(value.sources)
  ) {
    return false;
  }

  return value.sources.every(
    (source) =>
      typeof source === "object" &&
      source !== null &&
      "chunk_id" in source &&
      typeof source.chunk_id === "string" &&
      "project" in source &&
      typeof source.project === "string" &&
      "section" in source &&
      typeof source.section === "string",
  );
}

type Message = {
  id: string;
  role: "assistant" | "user";
  content: string;
  sources?: Citation[];
};

const API_URL = import.meta.env.VITE_CHAT_API_URL?.replace(/\/+$/, "");
const MAX_QUESTION_LENGTH = 2000;
const EXPERIENCE_SECTIONS = new Set([
  "Career overview",
  "Operational automation",
  "Role-fit evidence",
]);
const CONTACT_SECTIONS = new Set(["Contact and public profiles"]);
const SUGGESTIONS = [
  "Tell me about DART-SEZ",
  "How did I improve backend performance?",
  "Which projects show my AI experience?",
];

export default function CareerAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [requestStatus, setRequestStatus] = useState<LatticeStatus | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Ask about my work, or ask me anything else. I’ll cite public portfolio facts and tell you when I don’t have enough evidence.",
    },
  ]);
  const inputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) inputRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending]);

  useEffect(() => {
    if (!requestStatus || requestStatus === "working") return;
    const timeoutId = window.setTimeout(() => setRequestStatus(null), 1200);
    return () => window.clearTimeout(timeoutId);
  }, [requestStatus]);

  async function submitQuestion(question: string) {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isSending) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedQuestion,
    };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput("");
    setIsSending(true);
    setRequestStatus("working");

    if (!API_URL) {
      setMessages([
        ...nextMessages,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content:
            "The assistant API URL is not configured. Set VITE_CHAT_API_URL and rebuild the portfolio.",
        },
      ]);
      setIsSending(false);
      setRequestStatus("error");
      return;
    }

    const history = nextMessages
      .slice(1, -1)
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.content }));
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 90_000);

    try {
      const response = await fetch(`${API_URL}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmedQuestion, history }),
        signal: controller.signal,
      });

      const responseText = await response.text();
      let body: unknown;
      try {
        body = JSON.parse(responseText);
      } catch {
        body = undefined;
      }
      if (!response.ok) {
        const detail =
          typeof body === "object" &&
          body !== null &&
          "detail" in body &&
          typeof body.detail === "string"
            ? body.detail
            : "The assistant request failed.";
        throw new Error(detail);
      }

      if (!isApiResponse(body)) {
        throw new Error("The assistant returned an invalid response.");
      }

      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: body.answer,
          sources: body.sources,
        },
      ]);
      setRequestStatus("done");
    } catch (error) {
      const message =
        error instanceof DOMException && error.name === "AbortError"
          ? "The request timed out. Please try again."
          : error instanceof Error
            ? error.message
            : "The assistant could not be reached. Please try again.";
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", content: message },
      ]);
      setRequestStatus("error");
    } finally {
      window.clearTimeout(timeoutId);
      setIsSending(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitQuestion(input);
  }

  return (
    <div className={Styles.widget}>
      {isOpen && (
        <section
          id="career-assistant-panel"
          className={Styles.panel}
          aria-labelledby="career-assistant-title"
          aria-describedby="career-assistant-description"
        >
          <header className={Styles.header}>
            <div className={Styles.headerIdentity}>
              <span className={Styles.avatar} aria-hidden="true">
                <img
                  src={`${import.meta.env.BASE_URL}naman-avatar.png`}
                  alt=""
                />
              </span>
              <div>
                <p className={Styles.kicker}>CAREER KNOWLEDGE · RAG</p>
                <h2 id="career-assistant-title">Ask my portfolio</h2>
              </div>
            </div>
            <button
              className={Styles.closeButton}
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close career assistant"
            >
              <X size={18} />
            </button>
            <p className={Styles.description} id="career-assistant-description">
              Ask about Naman’s career or chat about general topics.
            </p>
          </header>

          <div className={Styles.transcript} aria-live="polite" aria-relevant="additions">
            {messages.map((message) => (
              <article
                className={`${Styles.message} ${
                  message.role === "user" ? Styles.userMessage : Styles.assistantMessage
                }`}
                key={message.id}
              >
                {message.role === "assistant" ? (
                  <div className={Styles.markdown}>
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  </div>
                ) : (
                  <p>{message.content}</p>
                )}
                {message.sources && message.sources.length > 0 && (
                  <div className={Styles.sources}>
                    <span className={Styles.sourcesLabel}>SOURCES</span>
                    {message.sources.map((source) => {
                      const sectionId = CONTACT_SECTIONS.has(source.section)
                        ? "contact"
                        : EXPERIENCE_SECTIONS.has(source.section)
                          ? "experience"
                          : "work";

                      return (
                        <a
                          className={Styles.source}
                          href={`${import.meta.env.BASE_URL}#${sectionId}`}
                          key={source.chunk_id}
                        >
                          <span>{source.project}</span>
                          <small>{source.section}</small>
                        </a>
                      );
                    })}
                  </div>
                )}
              </article>
            ))}

            {messages.length === 1 && (
              <div
                className={Styles.suggestions}
                role="group"
                aria-label="Suggested questions"
              >
                {SUGGESTIONS.map((suggestion) => (
                  <button
                    className={Styles.suggestion}
                    key={suggestion}
                    type="button"
                    disabled={isSending}
                    onClick={() => void submitQuestion(suggestion)}
                  >
                    {suggestion}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            {(isSending || requestStatus) && (
              <div className={Styles.loading}>
                <LatticeLoader
                  status={isSending ? "working" : (requestStatus ?? "working")}
                  label="Thinking"
                  doneLabel="Answered"
                  errorLabel="Request failed"
                  pattern="orbit"
                  grid={3}
                  shape="round"
                  color="#d3ef70"
                  doneColor="#d3ef70"
                  errorColor="#e8794f"
                  cellSize={5}
                  gap={2}
                  fontSize={11}
                  step={70}
                  idleOpacity={0.2}
                  glow
                  glowColor="#d3ef70"
                  showTimer
                />
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className={Styles.composer} onSubmit={handleSubmit}>
            <label className="sr-only" htmlFor="career-assistant-question">
              Ask about my experience
            </label>
            <input
              ref={inputRef}
              id="career-assistant-question"
              value={input}
              maxLength={MAX_QUESTION_LENGTH}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about my work or anything else…"
              autoComplete="off"
              disabled={isSending}
            />
            <button
              className={Styles.sendButton}
              type="submit"
              aria-label="Send question"
              disabled={isSending || !input.trim()}
            >
              <Send size={16} />
            </button>
          </form>
          <p className={Styles.disclaimer}>
            Questions are logged for 90 days after email and phone redaction.
            Please don’t share sensitive information. AI can make mistakes.
          </p>
        </section>
      )}

      <button
        className={Styles.launcher}
        type="button"
        aria-expanded={isOpen}
        aria-controls={isOpen ? "career-assistant-panel" : undefined}
        aria-label={isOpen ? "Close career assistant" : "Ask my AI career assistant"}
        onClick={() => setIsOpen((open) => !open)}
      >
        {isOpen ? <X size={20} /> : <MessageCircle size={20} />}
        {!isOpen && <span>Ask my AI</span>}
      </button>
    </div>
  );
}
