export type ProjectKind =
  | "workflow"
  | "performance"
  | "machine-learning"
  | "repository-intelligence"
  | "sprint-assistant"
  | "career-assistant"
  | "portfolio"
  | "browser"
  | "recommendation"
  | "resume-parser"
  | "transcription"
  | "computer-vision"
  | "video-automation";

export type Project = {
  number: string;
  category: string;
  kind: ProjectKind;
  name: string;
  summary: string;
  description: string;
  tags: string[];
  status?: string;
  links: {
    demo?: string;
    source?: string;
    caseStudy?: string;
  };
};

export const projects: Project[] = [
  {
    number: "01",
    category: "ENTERPRISE PLATFORM",
    kind: "workflow",
    name: "DART-SEZ",
    summary: "Procurement & SEZ compliance workflows",
    description:
      "Led architecture and full-stack delivery of a configurable procurement and compliance platform, with 12+ modular backend areas, Camunda approvals for 6+ request types, audit trails, and enterprise-system integrations.",
    tags: ["Java 21", "Spring Boot", "React", "Camunda BPMN", "AWS"],
    links: {},
  },
  {
    number: "02",
    category: "PERFORMANCE ENGINEERING",
    kind: "performance",
    name: "From hours to minutes",
    summary: "Database and async workflow optimization",
    description:
      "Optimized a production data-processing path from 15–16 hours to 2–3 minutes using query tuning, bulk operations, and asynchronous processing.",
    tags: ["PostgreSQL", "WebClient", "Flux", "CompletableFuture"],
    links: {},
  },
  {
    number: "03",
    category: "AI · REPOSITORY INTELLIGENCE",
    kind: "repository-intelligence",
    name: "AIReady",
    summary: "Repository intelligence for coding agents",
    description:
      "Built a Python and MCP platform that profiles repositories, maps code relationships, and assembles layered, task-specific context so coding agents can navigate project structure and conventions more effectively. Evaluation runs reported 48% lower work-token usage and 43% fewer tool calls.",
    tags: ["Python", "MCP", "Code graphs", "Tree-sitter", "Agent context"],
    status: "Internal engineering initiative",
    links: {},
  },
  {
    number: "04",
    category: "AI · SPRINT PLANNING",
    kind: "sprint-assistant",
    name: "ScrumWithAI",
    summary: "Conversational Jira intelligence and sprint planning",
    description:
      "Built AskJira for natural-language sprint insights and an RCA agent for production-incident investigation. Its RAG workflow grounds story generation, refinement, estimates, and acceptance criteria in Jira epics and stories.",
    tags: ["RAG", "FastAPI", "React", "Jira", "pgvector", "Amazon Titan"],
    status: "Enterprise AI initiative",
    links: {},
  },
  {
    number: "05",
    category: "AI · PORTFOLIO PROJECT",
    kind: "career-assistant",
    name: "Conversational Career Assistant",
    summary: "A cited, retrieval-grounded portfolio chatbot",
    description:
      "Built a conversational assistant over reviewed career knowledge with semantic retrieval, source citations, follow-up history, suggested questions, and safeguards against unsupported personal claims.",
    tags: ["React", "FastAPI", "Gemini", "Supabase pgvector", "RAG"],
    status: "Live portfolio feature",
    links: {
      demo: "https://this-is-nb.github.io/Portfolio/",
      source: "https://github.com/This-is-NB/Portfolio",
    },
  },
  {
    number: "06",
    category: "INTERACTIVE SOFTWARE PORTFOLIO",
    kind: "portfolio",
    name: "Naman's Portfolio",
    summary: "An interactive 3D portfolio and engineering showcase",
    description:
      "Designed and built this responsive React and TypeScript portfolio with a 3D developer experience, motion-driven project carousel, and an integrated AI career assistant.",
    tags: ["React", "TypeScript", "Vite", "GSAP", "Three.js"],
    status: "Live",
    links: {
      demo: "https://this-is-nb.github.io/Portfolio/",
      source: "https://github.com/This-is-NB/Portfolio",
    },
  },
  {
    number: "07",
    category: "MACHINE LEARNING",
    kind: "machine-learning",
    name: "ML Made Easy",
    summary: "No-code machine-learning workbench",
    description:
      "An interactive app for preprocessing and visualizing data, training models, and tuning algorithms without requiring a statistics or ML background.",
    tags: ["Python", "PyCaret", "Streamlit", "AutoVIZ"],
    status: "Walmart Converge 2022 finalist · IIT Guwahati TechExpo feature",
    links: { demo: "https://youtu.be/_Y4ATp5O69s?t=14390" },
  },
  {
    number: "08",
    category: "OPEN-SOURCE DESKTOP BROWSER",
    kind: "browser",
    name: "Nebula",
    summary: "A customizable Python desktop browser",
    description:
      "Rebranded and expanded a Qt desktop browser with tab and session management, private browsing, tracker blocking, theme and motion controls, and an animated search start page.",
    tags: ["Python", "PySide6", "Qt WebEngine", "Chromium"],
    links: { source: "https://github.com/This-is-NB/Nebula" },
  },
  {
    number: "09",
    category: "RECOMMENDATION SYSTEM",
    kind: "recommendation",
    name: "Product Preference Engine",
    summary: "Ingredient-based product discovery",
    description:
      "Applied cosine similarity to a catalog of 10,000+ products to recommend items based on their ingredients.",
    tags: ["Python", "Cosine Similarity", "NLP"],
    links: {},
  },
  {
    number: "10",
    category: "NLP / RECRUITMENT",
    kind: "resume-parser",
    name: "ATS & Resume Parser",
    summary: "Resume matching at scale",
    description:
      "Parsed, categorized, and summarized resumes, matching more than 1,000 candidate profiles to job descriptions.",
    tags: ["Python", "NLTK", "spaCy", "NLP"],
    links: {},
  },
  {
    number: "11",
    category: "MEDIA AUTOMATION",
    kind: "transcription",
    name: "Video transcription & speaker classification",
    summary: "An asynchronous media-processing pipeline",
    description:
      "Combined transcription and speaker classification with queued processing and containerized services for scalable media workflows.",
    tags: ["AWS Transcribe", "S3", "Redis-queue", "Celery", "Docker"],
    links: {},
  },
  {
    number: "12",
    category: "COMPUTER VISION",
    kind: "computer-vision",
    name: "Vision & socket-programming projects",
    summary: "Recognition, detection, and real-time communication",
    description:
      "Prototyped YOLO/CNN object detection, ANPR with Tesseract OCR, sign-language recognition, and a socket-programming video-calling server.",
    tags: ["OpenCV", "YOLO", "CNN", "Tesseract OCR", "Sockets"],
    links: {},
  },
  {
    number: "13",
    category: "PERSONAL PROJECT · IN PROGRESS",
    kind: "video-automation",
    name: "AI Video Generator",
    summary: "Structured scripts into finished videos",
    description:
      "An in-progress automation concept that turns structured JSON scripts into animated, narrated videos with researched imagery, overlays, transitions, and a DaVinci Resolve editing workflow.",
    tags: ["JSON", "Video automation", "DaVinci Resolve"],
    status: "In progress",
    links: {},
  },
];
