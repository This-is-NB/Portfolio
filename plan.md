# Portfolio Career Assistant — Project Plan

## Project goal

Build a public AI career assistant that answers questions about Naman's experience, projects, technical decisions, and impact using approved portfolio information. It should retrieve supporting passages, cite them, and say when the available evidence is insufficient rather than inventing experience.

The project should demonstrate senior-level engineering through sound architecture, security, evaluation, observability, and deployment—not just a chat interface.

## Current portfolio context

- The site is a single-page **React 18 + TypeScript + Vite** application using Sass CSS Modules, GSAP, and React Three Fiber.
- GitHub Actions deploys the static `dist/` output to **GitHub Pages**. Pages can host the portfolio UI, but cannot run a private API or safely store an LLM key.
- Current portfolio projects include DART-SEZ, backend performance optimization, ML Made Easy, Nebula, recommendation and resume-parsing work, media automation, computer-vision projects, and an in-progress AI Video Generator. Use the approved details in [`src/features/work/data/projects.ts`](./src/features/work/data/projects.ts) as the initial source of truth.
- The GymWaleBhaiya service shows a direct OpenRouter chat-completions integration pattern. Its current code reads an `EXPO_PUBLIC_OPENROUTER_API_KEY`; that client-exposed configuration must **not** be copied into this public website. The service and its README also name different models, so settle on the intended model before integration.

## Recommended architecture

```text
React + TypeScript portfolio (GitHub Pages)
                 │ HTTPS, restricted CORS
                 ▼
Chat API (FastAPI, deployed separately)
        │                         │
        ▼                         ▼
Supabase PostgreSQL + pgvector   OpenRouter
approved chunks + embeddings    server-side API key
```

### Frontend

- Keep the existing portfolio and GitHub Pages deployment.
- Add a floating chat entry point and responsive chat panel, following the existing feature/component and Sass CSS Module conventions.
- Add suggested questions about projects and experience already present in the portfolio.
- Show source references returned by the API, with project/section labels and links where practical.
- Keep the UI accessible by keyboard and screen readers, responsive, and compatible with reduced-motion preferences.
- Do not put provider keys, privileged database credentials, or private source documents in frontend code or Vite environment variables.

### Chat and retrieval API

- Start with a small **FastAPI** service, deployed independently from GitHub Pages. This adds a useful production API and keeps the Python document-ingestion ecosystem available. Deploy it as a Vercel Python function from the `backend/` project root.
- Adapt the OpenRouter request approach from the existing AI coach service, but read a dedicated `OPENROUTER_API_KEY` from the backend's secret manager/environment.
- Use a dedicated Supabase project or isolated database/schema for the portfolio assistant; do not mix it with workout application data.
- Restrict browser access with CORS to the portfolio origin. Add request-size limits, rate limiting, timeouts, explicit error responses, and a health endpoint.
- Keep chat history short and avoid retaining visitor content unless there is a clear product need and an explicit retention policy.

### Public-safe knowledge and ingestion

- Create a separate, reviewed portfolio knowledge document from the expanded raw DOCX. Never ingest the raw master document directly.
- Exclude private compensation and job-search details, personal information not intended for publication, and internal or unapproved project information.
- Begin with published portfolio facts. Add further project detail only after checking it against the source and approving it for public disclosure.
- Extract headings, paragraphs, and lists with `python-docx`. Chunk along project and section boundaries rather than splitting blindly by character count.
- Store each chunk's text, embedding, stable chunk ID, source document version, project, section, and review status.
- Make ingestion repeatable and idempotent so a document update replaces or versions the relevant chunks rather than silently duplicating them.

### Answer generation and citations

- Retrieve a small set of relevant chunks for each question and include those passages and metadata in the model context.
- Instruct the model to answer only from supplied evidence, distinguish facts from inference, and return an insufficient-evidence response when needed.
- Have the API return a structured response such as:

  ```json
  {
    "answer": "Grounded response text.",
    "sources": [
      {
        "project": "DART-SEZ",
        "section": "Platform delivery",
        "chunk_id": "dart-sez-platform-01"
      }
    ],
    "insufficient_evidence": false
  }
  ```

- Treat citations as API data derived from retrieved chunks; do not rely on the model to invent or format source metadata.
- Choose and document one OpenRouter model. The portfolio defaults to `openrouter/free`, which routes to an available free model; verify model IDs and availability against OpenRouter when deploying.

## Deployment plan

### Recommended: GitHub Pages plus a Vercel API

1. Keep the existing GitHub Actions workflow for building and deploying the portfolio to GitHub Pages.
2. Deploy the FastAPI service to Vercel from the `backend/` directory, with its own environment variables and health check.
3. Provision Supabase PostgreSQL with `pgvector` for the reviewed chunks and embeddings.
4. Configure the API's OpenRouter key as a backend deployment secret. Use a separate key for this project; never commit it or expose it through `VITE_*` or `EXPO_PUBLIC_*` variables.
5. Configure the API's database credentials as backend secrets and grant only the permissions it needs.
6. Restrict CORS to the deployed portfolio origin, configure HTTPS, and set modest rate and token limits for anonymous use.
7. Add a separate GitHub Actions workflow for backend tests/deployment if deployment is automated. Keep frontend and backend build/deploy failures visible independently.
8. Add a documented local setup using environment-variable examples with placeholders only.

GitHub Pages alone can host a static demo with prewritten example answers, but it cannot securely host a live LLM integration. Calling OpenRouter directly from the browser would expose the API key. A live assistant therefore needs a separately hosted API, even if the UI remains exclusively on GitHub Pages.

## Delivery phases

1. **Approve knowledge scope:** Review and sanitize the source document; produce the public-safe knowledge content and define what is explicitly excluded.
2. **Build ingestion:** Extract, chunk, version, embed, and load approved content locally; verify chunk text and metadata.
3. **Implement retrieval API:** Add retrieval, structured citations, insufficient-evidence behavior, validation, limits, and clear provider/database error handling.
4. **Evaluate grounding:** Create a small set of representative questions and expected source sections; test citations, unsupported questions, ambiguous questions, and prompt-injection attempts.
5. **Build chat UI:** Add the widget, suggestions, loading/error states, citations, keyboard behavior, and mobile layout to the existing portfolio.
6. **Deploy:** Publish the UI through existing GitHub Pages automation; deploy the API and database separately; configure secrets and origin restrictions.
7. **Measure and iterate:** Record latency, retrieval outcomes, and token/cost estimates without retaining unnecessary visitor data. Tune chunking and prompts based on evaluation results.

## Senior-level engineering evidence

Make the implementation easy to inspect and discuss:

- Architecture diagram and concise records of key design choices, including why GitHub Pages is only the frontend host.
- Versioned ingestion pipeline, typed API contract, database schema/migrations, and reproducible local setup.
- Automated unit and integration tests for retrieval, API validation, error paths, and citation behavior.
- A small, versioned evaluation dataset with measurable retrieval/citation results and known limitations.
- Security notes covering secret handling, public knowledge review, prompt injection, rate limiting, CORS, and data retention.
- Basic operational visibility for request latency, provider failures, and token usage, while avoiding sensitive prompt logging.
- Separate, repeatable CI/CD for the frontend and backend.

## Initial suggested questions

- “What did you build for DART-SEZ?”
- “How did you reduce a data-processing job from 15–16 hours to 2–3 minutes?”
- “Which projects demonstrate my NLP and machine-learning experience?”
- “What examples show enterprise full-stack delivery?”
- “What experience supports a move into AI engineering?”

Only answer about projects and claims present in the approved knowledge base. Names such as AIReady or ScrumWithAI should be included only if their public-safe details are reviewed and added to that knowledge base.

## Acceptance criteria

- No OpenRouter key or privileged database secret is present in the repository or browser bundle.
- The raw master DOCX is not part of the public retrieval corpus.
- Answers include sources from retrieved chunks and decline unsupported questions.
- Automated tests cover normal retrieval, missing evidence, malformed input, provider failure, and citation structure.
- The frontend deploys to GitHub Pages; the live API is deployed separately and only accepts browser requests from the intended origin.
- The project documents its evaluation results, security decisions, limitations, and operating costs.

## Existing project references

- Portfolio stack and deployment instructions: [`README.md`](./README.md)
- Current project descriptions: [`src/features/work/data/projects.ts`](./src/features/work/data/projects.ts)
- Existing portfolio page composition: [`src/pages/home/HomePage.tsx`](./src/pages/home/HomePage.tsx)
- GitHub Pages workflow: [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml)
- Existing OpenRouter service pattern (reference only; do not copy its public key configuration): `C:\Projects\GymWaleBhaiya\services\aiCoachService.ts`
