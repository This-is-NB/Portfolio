import { rewardAction } from "../explorer/rewardAction";
import {
  ArrowUpRight,
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Plus,
  Send,
  X,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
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
  "Tell me about DART-SEZ.",
  "How did I improve backend performance?",
  "What experience supports a backend or AI engineering role?",
];
const PROJECT_ANCHORS: [RegExp, string][] = [
  [/DART-SEZ/i, "project-workflow"],
  [/From hours to minutes/i, "project-performance"],
  [/AIReady/i, "project-repository-intelligence"],
  [/ScrumWithAI/i, "project-sprint-assistant"],
  [/career assistant/i, "project-career-assistant"],
];
const WELCOME_MESSAGE: Message = {
  id: "welcome",
  role: "assistant",
  content:
    "Ask about my work, or ask me anything else. I’ll cite public portfolio facts and tell you when I don’t have enough evidence.",
};

export default function CareerAssistant({ request }: { request?: { question: string } | null }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [requestStatus, setRequestStatus] = useState<LatticeStatus | null>(null);
  const [messages, setMessages] = useState<Message[]>([WELCOME_MESSAGE]);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [copyErrorId, setCopyErrorId] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const isInitialConversation =
    messages.length === 1 && messages[0].id === WELCOME_MESSAGE.id;

  useEffect(() => {
    if (!request) return;
    returnFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setInput(request.question);
    setIsOpen(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }, [request]);

  useEffect(() => {
    if (isOpen && !isExpanded) inputRef.current?.focus();
  }, [isOpen, isExpanded]);

  useEffect(() => {
    if (!isOpen) return;

    rewardAction("chat");
    document.body.classList.add("career-assistant-open");
    return () => document.body.classList.remove("career-assistant-open");
  }, [isOpen]);

  useEffect(() => {
    if (isExpanded) {
      inputRef.current?.focus();
    }
  }, [isExpanded]);

  useEffect(() => {
    if (!isExpanded) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        returnFocusRef.current = expandButtonRef.current;
        setIsExpanded(false);
        return;
      }

      if (event.key !== "Tab" || !panelRef.current) return;

      const focusableElements = panelRef.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])',
      );
      const firstElement = focusableElements.item(0);
      const lastElement = focusableElements.item(focusableElements.length - 1);

      if (!firstElement || !lastElement) return;
      if (event.shiftKey && document.activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && document.activeElement === lastElement) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.requestAnimationFrame(() => {
        const target = returnFocusRef.current;
        if (target?.isConnected && !target.hasAttribute("hidden")) {
          target.focus();
        } else if (isOpenRef.current) {
          expandButtonRef.current?.focus();
        } else {
          launcherRef.current?.focus();
        }
      });
    };
  }, [isExpanded, isOpen]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isSending]);

  useEffect(() => {
    if (!requestStatus || requestStatus === "working") return;
    const timeoutId = window.setTimeout(() => setRequestStatus(null), 1200);
    return () => window.clearTimeout(timeoutId);
  }, [requestStatus]);

  useEffect(() => {
    const textarea = inputRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, 144)}px`;
  }, [input]);

  async function submitQuestion(question: string) {
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || isSending) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: trimmedQuestion,
    };
    const nextMessages = [...messages, userMessage];
    rewardAction("question");
    if (messages.some(message => message.role === "user")) rewardAction("followup");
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

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void submitQuestion(input);
    }
  }

  function openAssistant() {
    setIsOpen(true);
  }

  function closeAssistant() {
    returnFocusRef.current = launcherRef.current;
    setIsExpanded(false);
    setIsOpen(false);
  }

  function expandAssistant() {
    returnFocusRef.current = expandButtonRef.current;
    setIsExpanded(true);
  }

  function minimizeAssistant() {
    returnFocusRef.current = expandButtonRef.current;
    setIsExpanded(false);
  }

  function startNewConversation() {
    if (isSending) return;
    setMessages([WELCOME_MESSAGE]);
    setRequestStatus(null);
    setCopiedMessageId(null);
    setCopyErrorId(null);
    setInput("");
    inputRef.current?.focus();
  }

  async function copyResponse(message: Message) {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopiedMessageId(message.id);
      setCopyErrorId(null);
      window.setTimeout(() => setCopiedMessageId(null), 1600);
    } catch {
      setCopyErrorId(message.id);
      setCopiedMessageId(null);
    }
  }

  return (
    <div
      className={`${Styles.widget}${isExpanded ? ` ${Styles.widgetExpanded}` : ""}`}
    >
      {isOpen && (
        <section
          ref={panelRef}
          id="career-assistant-panel"
          className={`${Styles.panel}${isExpanded ? ` ${Styles.panelExpanded}` : ""}`}
          role={isExpanded ? "dialog" : "region"}
          aria-modal={isExpanded || undefined}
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
              <div className={Styles.identityCopy}>
                <p className={Styles.kicker}>PORTFOLIO INTELLIGENCE</p>
                <h2 id="career-assistant-title">Ask my portfolio</h2>
                <div className={Styles.headerMeta}>
                  <span className={Styles.online}>
                    <span className={Styles.statusDot} aria-hidden="true" />
                    SYSTEM ONLINE
                  </span>
                  <span className={Styles.metaDivider} aria-hidden="true" />
                  <span className={Styles.contextLabel}>CAREER KNOWLEDGE · RAG</span>
                </div>
              </div>
            </div>
            <p className="sr-only" id="career-assistant-description">
              Ask about Naman’s career or chat about general topics.
            </p>
            <div className={Styles.headerActions}>
              {isExpanded && (
                <button
                  className={`${Styles.iconButton} ${Styles.newConversationButton}`}
                  type="button"
                  disabled={isSending}
                  onClick={startNewConversation}
                  aria-label="Start a new conversation"
                  title="New conversation"
                >
                  <Plus size={16} aria-hidden="true" />
                  <span>NEW CHAT</span>
                </button>
              )}
              {isExpanded ? (
                <button
                  className={Styles.iconButton}
                  type="button"
                  onClick={minimizeAssistant}
                  aria-label="Minimize assistant"
                  title="Minimize"
                >
                  <Minimize2 size={17} aria-hidden="true" />
                </button>
              ) : (
                <button
                  ref={expandButtonRef}
                  className={Styles.iconButton}
                  type="button"
                  onClick={expandAssistant}
                  aria-label="Expand assistant to full screen"
                  title="Expand to full screen"
                >
                  <Maximize2 size={17} aria-hidden="true" />
                </button>
              )}
              <button
                className={Styles.iconButton}
                type="button"
                onClick={closeAssistant}
                aria-label="Close career assistant"
                title="Close assistant"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div
            className={Styles.transcript}
            aria-live="polite"
            aria-relevant="additions"
          >
            <div className={Styles.conversation}>
              {isInitialConversation ? (
                <section className={Styles.welcome} aria-label="Welcome">
                  <p className={Styles.welcomeEyebrow}>
                    A FIELD GUIDE TO THE WORK
                  </p>
                  <h1>Explore the engineering behind the work.</h1>
                  <p className={Styles.welcomeCopy}>
                    Ask about my projects, technical decisions, engineering
                    experience and AI initiatives.
                  </p>
                  <div
                    className={Styles.suggestions}
                    role="group"
                    aria-label="Suggested questions"
                  >
                    <p className={Styles.suggestionsLabel}>
                      EXPLORE MY EXPERIENCE
                    </p>
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        className={Styles.suggestion}
                        key={suggestion}
                        type="button"
                        disabled={isSending}
                        onClick={() => void submitQuestion(suggestion)}
                      >
                        <span>{suggestion}</span>
                        <ArrowUpRight size={14} aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </section>
              ) : (
                messages.map((message) => (
                  <article
                    className={`${Styles.message} ${
                      message.role === "user"
                        ? Styles.userMessage
                        : Styles.assistantMessage
                    }`}
                    key={message.id}
                  >
                    {message.role === "assistant" ? (
                      <>
                        <div className={Styles.messageHeader}>
                          <span className={Styles.assistantMark} aria-hidden="true">
                            NB
                          </span>
                          <span className={Styles.messageIdentity}>
                            PORTFOLIO INTELLIGENCE
                          </span>
                          <button
                            className={Styles.copyButton}
                            type="button"
                            onClick={() => void copyResponse(message)}
                            aria-label={
                              copiedMessageId === message.id
                                ? "Response copied"
                                : "Copy response"
                            }
                            title={
                              copiedMessageId === message.id
                                ? "Copied"
                                : "Copy response"
                            }
                          >
                            {copiedMessageId === message.id ? (
                              <Check size={14} aria-hidden="true" />
                            ) : (
                              <Copy size={14} aria-hidden="true" />
                            )}
                          </button>
                        </div>
                        <div className={Styles.markdown}>
                          <ReactMarkdown>{message.content}</ReactMarkdown>
                        </div>
                        {copyErrorId === message.id && (
                          <p className={Styles.copyError} role="status">
                            Copy is unavailable in this browser.
                          </p>
                        )}
                        {message.sources && message.sources.length > 0 && (
                          <details className={Styles.sources}>
                            <summary className={Styles.sourcesSummary}>
                              <span className={Styles.sourcesLabel}>
                                SOURCES
                              </span>
                              <span className={Styles.sourceCount}>
                                {message.sources.length}
                              </span>
                              <span className={Styles.sourcesChevron} aria-hidden="true" />
                            </summary>
                            <div className={Styles.sourceList}>
                              {message.sources.map((source) => {
                                const projectId = PROJECT_ANCHORS.find(([pattern]) => pattern.test(source.project))?.[1];
                                const sectionId = CONTACT_SECTIONS.has(
                                  source.section,
                                )
                                  ? "contact"
                                  : projectId ?? (EXPERIENCE_SECTIONS.has(source.section)
                                    ? "experience"
                                    : "work");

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
                          </details>
                        )}
                      </>
                    ) : (
                      <p>{message.content}</p>
                    )}
                  </article>
                ))
              )}

              {isSending && (
                <div className={Styles.loading} role="status" aria-label="Thinking">
                  <LatticeLoader
                    status="working"
                    label="Thinking"
                    doneLabel="Answered"
                    errorLabel="Request failed"
                    pattern="orbit"
                    grid={3}
                    shape="round"
                    color="#c3adff"
                    doneColor="#c3adff"
                    errorColor="#eeeeee"
                    cellSize={5}
                    gap={2}
                    fontSize={11}
                    step={70}
                    idleOpacity={0.2}
                    glow
                    glowColor="#c3adff"
                    showTimer
                  />
                </div>
              )}
              {requestStatus && requestStatus !== "working" && (
                <p
                  className={`${Styles.requestStatus} ${
                    requestStatus === "error" ? Styles.requestError : ""
                  }`}
                  role="status"
                >
                  {requestStatus === "done"
                    ? "RESPONSE RECEIVED"
                    : "REQUEST FAILED"}
                </p>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>

          <div className={Styles.composerDock}>
            <form className={Styles.composer} onSubmit={handleSubmit}>
              <label
                className="sr-only"
                htmlFor="career-assistant-question"
              >
                Ask about my experience
              </label>
              <textarea
                ref={inputRef}
                id="career-assistant-question"
                value={input}
                maxLength={MAX_QUESTION_LENGTH}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Ask about my work, projects or anything else..."
                autoComplete="off"
                rows={1}
                disabled={isSending}
              />
              <button
                className={Styles.sendButton}
                type="submit"
                aria-label="Send question"
                disabled={isSending || !input.trim()}
              >
                <Send size={16} aria-hidden="true" />
              </button>
            </form>
            <p className={Styles.disclaimer}>
              Questions are logged for 90 days after email and phone redaction.
              Please don’t share sensitive information. AI can make mistakes.
            </p>
          </div>
        </section>
      )}

      {!isOpen && (
        <button
          id="open-chat"
          ref={launcherRef}
          className={Styles.launcher}
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? "career-assistant-panel" : undefined}
          aria-label="Ask my AI career assistant"
          onClick={openAssistant}
        >
          <span className={Styles.launcherDot} aria-hidden="true" />
          <span>Ask my AI</span>
          <ArrowUpRight size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
