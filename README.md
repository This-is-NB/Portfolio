# Naman Portfolio

A single-page portfolio built with React, TypeScript, Vite, Sass CSS Modules, GSAP, Tailwind CSS, and React Three Fiber.

## License

This project is proprietary and all rights are reserved. You may view the public repository, but that does not grant permission to copy, modify, or redistribute its original code or content. See [`LICENSE`](./LICENSE). Third-party materials remain subject to their own licenses.

## Structure

```text
src/
  components/          Shared interactive components, including the 3D portrait
  features/            Navigation and page sections with colocated module styles
  pages/home/          Home page composition and page-level motion
  styles/global.css    Global tokens, resets, and shared design-system rules
  App.tsx              Application root
```

Each feature owns its TSX components and `.module.scss` files. Import module styles as `Styles` and use the generated class names (for example, `className={Styles.header}`). `src/styles/global.css` preserves the shared site-wide visual system while component-specific interactions and animations live with their features.

## Development

```sh
npm install
npm run dev
npm run build
```

The hero portrait model lives under `public/models/` and plays its embedded salute animation on arrival and when the portrait is approached.

## Career assistant

The floating career assistant uses a FastAPI API deployed separately from GitHub Pages. It retrieves from the reviewed public knowledge source at `backend/data/portfolio_knowledge.md`, uses Supabase PostgreSQL with `pgvector`, and supports Gemini or OpenRouter through the backend. The raw career master document is not used by the ingestion pipeline.

The assistant stores redacted question text, timestamp, whether retrieved context was available, and whether a response completed in `public.chat_question_analytics`. It does not store visitor identities, IP addresses, or assistant replies. Email and phone patterns are redacted before storage; the widget discloses logging and asks visitors not to enter sensitive information. Rows older than 90 days are removed daily. Review records in the Supabase Table Editor. This logs questions only after a response or a handled provider/retrieval failure; requests rejected before processing (for example, rate limits) are not recorded.

### Configuration checklist

The message **“The assistant API URL is not configured”** means the frontend was built without `VITE_CHAT_API_URL`. It is a public API base URL, not a secret. Provider keys and the database URL are private and belong only on the backend.

| Variable | Required? | Configure it here | Example / default |
| --- | --- | --- | --- |
| `VITE_CHAT_API_URL` | Yes for the live chat | Local `.env.local`; GitHub repository **Actions variable** for the Pages build | Local: `http://localhost:8000`; deployed: `https://portfolio-career-assistant-api.vercel.app` |
| `AI_PROVIDER` | No | Backend `.env` locally; Vercel project environment variable | Select `gemini` or `openrouter`; defaults to `openrouter` for existing deployments |
| `GEMINI_API_KEY` | When `AI_PROVIDER=gemini` | Backend `.env` locally; Vercel project environment variable | Gemini API key; never prefix it with `VITE_` |
| `GEMINI_CHAT_MODEL` | No | Backend only | Defaults to `gemini-3.5-flash-lite` |
| `GEMINI_EMBEDDING_MODEL` | No | Backend only | Defaults to `gemini-embedding-001`; outputs 1536 dimensions to match Supabase |
| `OPENROUTER_API_KEY` | When `AI_PROVIDER=openrouter` | Backend `.env` locally; Vercel project environment variable | OpenRouter key; never prefix it with `VITE_` |
| `DATABASE_URL` | Yes | Backend `.env` locally; Vercel project environment variable | Supabase Postgres connection URI with SSL enabled |
| `RATE_LIMIT_HASH_SECRET` | Yes | Backend `.env` locally; Vercel project environment variable | A unique random secret for this API |
| `ALLOWED_ORIGINS` | Yes | Backend `.env` locally; Vercel project environment variable | Production: `https://this-is-nb.github.io`; local development: `http://localhost:5173,http://127.0.0.1:5173` |
| `OPENROUTER_CHAT_MODEL` | No | Backend only | Defaults to `google/gemma-4-31b-it:free`; OpenRouter free-tier availability and rate limits apply |
| `OPENROUTER_CHAT_FALLBACK_MODELS` | No | Backend only | Ordered free fallback IDs: `google/gemma-4-26b-a4b-it:free,particle-ai/particle-1:free`; used only when the primary model returns a provider error |
| `OPENROUTER_EMBEDDING_MODEL` | No | Backend only | Defaults to `openai/text-embedding-3-small`; must produce 1536 dimensions |
| `SITE_URL` | No | Backend only | Defaults to `https://this-is-nb.github.io/Portfolio/` |
| `SIMILARITY_THRESHOLD` | No | Backend only | Defaults to `0.28` |
| `RETRIEVAL_LIMIT` | No | Backend only | Defaults to `5` relevant knowledge chunks per question |
| `CHAT_RATE_LIMIT_REQUESTS` | No | Backend only | Defaults to `8` |
| `CHAT_RATE_LIMIT_WINDOW_SECONDS` | No | Backend only | Defaults to `600` |

The example templates are [`/.env.example`](./.env.example) for the frontend and [`backend/.env.example`](./backend/.env.example) for the API. Replace placeholders in local files; never commit real credentials. `VITE_CHAT_API_URL` is embedded during the frontend build, so changing the GitHub variable requires a new Pages build/deployment.

### Run locally

1. Create a Supabase project, enable the `vector` extension, and run [`backend/supabase/migrations/001_portfolio_chunks.sql`](./backend/supabase/migrations/001_portfolio_chunks.sql) in its SQL editor.
2. Set up the Python API:

   ```powershell
   cd backend
   py -m venv .venv
   .\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
   Copy-Item .env.example .env
   ```

3. Edit `backend/.env`; choose `AI_PROVIDER=gemini` or `AI_PROVIDER=openrouter`, set only the selected provider key, the Supabase Postgres connection string, and a unique random `RATE_LIMIT_HASH_SECRET`. Never put these credentials in frontend environment variables or commit them.
4. Ingest the reviewed knowledge:

   ```powershell
   .\.venv\Scripts\python.exe -m scripts.ingest_knowledge
   ```

   Ingestion uses the selected provider's embedding model. Re-run it whenever you switch providers so stored document vectors match the query vectors; the operation replaces the reviewed portfolio chunks in one database transaction.

5. Start the API:

   ```powershell
   .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
   ```

6. In a second terminal at the repository root, configure and run the portfolio:

   ```powershell
   Copy-Item .env.example .env.local -Force
   npm run dev
   ```

The API listens at `http://localhost:8000`; its health check is `/health`. Run backend tests from `backend/` with `.\.venv\Scripts\python.exe -m pytest`. GitHub Actions runs the same backend test suite when backend files change.

### Deploy

1. Create a Supabase project. In **Project Settings → Database**, copy its Postgres connection string and ensure SSL is enabled.
2. In the Supabase SQL Editor, run `backend/supabase/migrations/001_portfolio_chunks.sql` to enable pgvector and create the chunk and rate-limit tables.
3. Run `backend/supabase/migrations/002_supabase_keepalive.sql` to schedule a lightweight database query every four days using Supabase Cron. This may help keep a Free project active, but Supabase may still pause projects for low activity; upgrading to Pro is the supported way to guarantee a project will not be paused for inactivity. Check **Integrations → Cron** in Supabase to confirm the job and its run history.
4. Run `backend/supabase/migrations/003_chat_question_analytics.sql` to create the private analytics table and schedule 90-day data cleanup.
5. Configure the local backend variables in `backend/.env` using `backend/.env.example`, then ingest the approved knowledge using the command in **Run locally**. This inserts the chunks and their embeddings into Supabase.
6. The API is deployed as the Vercel project `portfolio-career-assistant-api`, linked to this repository with **Root Directory** set to `backend`. The project redeploys on pushes to `main`. In Vercel **Project → Settings → Environment Variables**, set `AI_PROVIDER`, the matching provider key (`GEMINI_API_KEY` or `OPENROUTER_API_KEY`), `DATABASE_URL`, `RATE_LIMIT_HASH_SECRET`, and `ALLOWED_ORIGINS`. Use `https://this-is-nb.github.io` for the production origin; add `http://localhost:5173` and/or `http://127.0.0.1:5173` only if local browser testing should also use the deployed API.
7. The production API is `https://portfolio-career-assistant-api.vercel.app`; its `/health` endpoint should return `{"status":"ok"}`. On a new machine, link the backend once with `vercel link --cwd backend --yes --project portfolio-career-assistant-api`; after changing backend code or environment variables, deploy from the repository root with `vercel --cwd backend deploy --prod`.
8. The GitHub Actions variable `VITE_CHAT_API_URL` is set to the API origin above. If you change it, update it under **Settings → Secrets and variables → Actions → Variables** and rebuild the Pages site. This value is not a secret.
9. Push to `main` or manually run **Deploy to GitHub Pages**. The Vite build embeds the configured API URL; wait for Pages deployment to finish, then reload the portfolio.

Provider keys are not Vite variables and must never be exposed in the browser bundle. The API rate-limits each client to eight questions per ten minutes and stores only an HMAC hash of the client address for abuse prevention; expired hashes are pruned on incoming chat requests. CORS is not authentication; provider quotas and usage limits should also be configured. Both providers use a 700-token output cap; only the latest four history messages and five retrieved chunks are sent to the model by default. OpenRouter mode uses the configured primary and fallback models; Gemini mode uses the configured Gemini models directly.

The raw career DOCX should remain in the ignored `local-private/` folder. Only the reviewed public facts in `backend/data/portfolio_knowledge.md` are ingested.

The assistant supports ordinary conversation and general questions as well as portfolio questions. For claims about Naman, it uses retrieved public evidence and citations; when the reviewed knowledge does not support a personal fact, it should say so rather than guess. Follow-up turns retain recent user and assistant messages to resolve context. Calculations such as career duration are derived from dated facts in the knowledge source.

## Portfolio content

- Update project descriptions, technology tags, status, and demo/source/case-study URLs in `src/features/work/data/projects.ts`. Cards without a URL show a labeled placeholder.
- Replace `public/resume.pdf` when you update your resume; it is linked from the navigation, hero, and About section.
- Career timeline entries and recognition are maintained in `src/features/experience/ExperienceSection.tsx` and `src/features/recognition/RecognitionSection.tsx`.

## GitHub Pages

The site is configured for the `This-is-NB/Portfolio` project repository.

1. In the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**.
2. Push to `main` or run the **Deploy to GitHub Pages** workflow from the Actions tab.
3. After the workflow succeeds, visit <https://this-is-nb.github.io/Portfolio/>.

The workflow builds the app and deploys the `dist/` output. Vite's `/Portfolio/` base path ensures assets, including the 3D model and favicon, load from the project-site URL.

The root site at <https://this-is-nb.github.io/> is built by a workflow in `This-is-NB/This-is-NB.github.io`. It checks out the public `Portfolio` source, builds with `/` asset paths, and deploys through GitHub Pages once an hour. Run that workflow manually for an immediate update. Its `VITE_CHAT_API_URL` Actions variable should match the one configured in `This-is-NB/Portfolio`.

Both URLs use the root address as their canonical URL; `/Portfolio/` remains available as an alternate URL.

### Keep the root and project Pages sites in sync

The project Pages deployment can rebuild the root site after it finishes. This requires one repository secret:

1. Create a fine-grained GitHub PAT with access to `This-is-NB/This-is-NB.github.io`.
2. Grant the token **Actions: Read and write** permission for that repository.
3. In `This-is-NB/Portfolio`, open **Settings → Secrets and variables → Actions → Secrets**.
4. Add `ROOT_PAGES_DISPATCH_TOKEN` with the PAT value.

After the `Deploy to GitHub Pages` workflow successfully deploys `/Portfolio/`, it sends a `workflow_dispatch` request to the root site's `.github/workflows/deploy.yml`. The root workflow then rebuilds the same source from `main` and deploys it at `https://this-is-nb.github.io/`.
