# OPERANT AI — Autonomous Agent Command Center

Give complex objectives to autonomous AI agents. Each agent turns an objective into a
structured plan, executes the steps with real tools (parallel where independent, dependency
aware), retries failures, tracks state, and delivers files plus a final summary — all visible
in a live console. This is a real, working full‑stack app (no mocked execution, no hardcoded
AI responses), built to run on **Vercel**.

## Stack

- **Next.js 14.2 (App Router) + TypeScript** — frontend and API routes
- **Tailwind CSS** — premium dark UI
- **Vercel Postgres** (`@vercel/postgres`) — serverless SQL, no native build step
- **Vercel Blob** (`@vercel/blob`) — persistent file deliverables
- **Vercel `waitUntil`** (`@vercel/functions`) — keeps the function alive for background agent runs
- **Any OpenAI‑compatible API** — OpenAI, Groq, Together, OpenRouter, Ollama, LM Studio, vLLM
- **Tools**: web search (Tavily or DuckDuckGo fallback), browsing, file create/read/edit,
  sandboxed code execution (python/node/bash), spreadsheet generation (xlsx/csv), data analysis,
  HTTP requests, task scheduling

## Deploy to Vercel

1. Push this repo to GitHub and **Import** it in Vercel.
2. In the Vercel project, open **Storage** and add:
   - **Postgres** (Vercel Postgres or Neon) → sets `POSTGRES_URL` automatically.
   - **Blob** → sets `BLOB_READ_WRITE_TOKEN` automatically.
3. Add env var **`LLM_API_KEY`** (and optionally `LLM_BASE_URL`, `LLM_MODEL`, `TAVILY_API_KEY`),
   or set them later in the app's **Settings** page.
4. **Deploy.** Tables are created automatically on first request.

> **Plan note:** agent runs use `maxDuration = 300`. The **Hobby** plan caps functions at 60s,
> so long objectives need **Pro** (up to 300s). For very long jobs, move `runObjective` to a
> background queue/worker.

## Run locally

```bash
npm install
cp .env.example .env      # set POSTGRES_URL (Neon/Vercel) + LLM_API_KEY
npm run dev               # http://localhost:3000
```

Blob is optional locally — without `BLOB_READ_WRITE_TOKEN`, files are written to `./workspace`.

## Configure the AI

Use the **Settings** page (Base URL + API key + model, with a **Test connection** button), or set
`LLM_BASE_URL` / `LLM_API_KEY` / `LLM_MODEL` in `.env`. Keys are stored server‑side and never
returned to the browser in full. Local endpoints (Ollama/LM Studio/vLLM) need no key.

## The example objective

> Research the top 10 AI coding tools, compare their pricing and capabilities, create a
> spreadsheet, generate a detailed report and save everything in a project folder.

The agent plans → researches in parallel → validates → builds the spreadsheet → writes the
report → saves files (to Blob) → summarizes. Deliverables appear under **Files**.

## Architecture

```
src/
  app/api/            REST + SSE routes (nodejs runtime, force-dynamic)
    agents/           CRUD + run (waitUntil) + tasks
    tasks/control     pause / resume / cancel (DB-backed)
    logs/stream       live SSE log feed
    settings/         config + connection test
    dashboard/ files/ memory/ schedule/
  lib/
    db.ts             @vercel/postgres schema + lazy init
    storage.ts        Vercel Blob (prod) / local fs (dev) + scratch dir
    llm.ts            OpenAI-compatible client + JSON repair
    workflow.ts       planner + parallel/dependency executor + retries
    tools/            search, browse, file, code, spreadsheet, http, schedule
    memory.ts logger.ts
  components/         dashboard, agent workspace, console, workflow, settings…
```

### Workflow engine

1. `generatePlan` asks the model for 3–8 steps, each bound to one tool, with `dependsOn`.
2. Steps whose dependencies are met run **in parallel** (bounded by `maxParallel`).
3. Each step asks the model for tool arguments (using prior results), dispatches the tool, and
   **retries up to 3×** with backoff.
4. Steps depending on a failed step are **blocked**; the task ends `completed` or `failed`.
5. A final model call writes the summary. State persists to Postgres + memory.

Pause/resume/cancel are **DB-backed** so they work across serverless instances.

## Tests

```bash
npm test                                                        # pure-logic unit tests
BASE_URL=http://localhost:3000 node tests/integration.test.mjs  # API integration
```

## Security notes

- API keys stay server‑side; only a masked preview reaches the client.
- File tools are sandboxed to the workspace with path‑traversal protection; on Vercel,
  deliverables go to Blob.
- Code execution runs in an isolated temp dir with a 20s timeout — not a hard security sandbox;
  run untrusted code only on a host you control.
- All user input is validated with zod at the API boundary.
- This app has **no authentication** — anyone with the URL can create agents and spend your
  LLM credits. Add auth (e.g., Vercel's password protection or NextAuth) before public use.