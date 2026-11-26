# OPERANT AI — Autonomous Agent Command Center

Give complex objectives to autonomous AI agents. Each agent turns an objective into a
structured plan, executes the steps with real tools (parallel where independent, dependency
aware), retries failures, tracks state, and delivers files plus a final summary — all visible
in a live console.

This is a real, working full‑stack app (no mocked execution, no hardcoded AI responses).

## Stack

- **Next.js 14 (App Router) + TypeScript** — frontend and API routes
- **Tailwind CSS** — premium dark UI (Linear / OpenAI / dev‑tool aesthetic)
- **SQLite** via `better-sqlite3` — agents, tasks, logs, memory, settings
- **Any OpenAI‑compatible API** — OpenAI, Groq, Together, OpenRouter, Ollama, LM Studio, vLLM
- **Tools**: web search (Tavily or DuckDuckGo fallback), website browsing, file create/read/edit,
  sandboxed code execution (python/node/bash), spreadsheet generation (xlsx/csv), data analysis,
  HTTP requests, task scheduling

## Quick start

```bash
npm install
cp .env.example .env      # then edit .env (or configure in the UI under Settings)
npm run dev               # http://localhost:3000
```

Production:

```bash
npm run build && npm start
```

> `better-sqlite3` is a native module; `npm install` compiles it (needs a C++ toolchain +
> Python on the host). Prebuilt binaries are used when available.

## Configure the AI (two options)

1. **UI** — open **Settings**, enter Base URL + API key + model, click **Test connection**.
2. **.env** — set `LLM_BASE_URL`, `LLM_API_KEY`, `LLM_MODEL`.

The API key is stored server‑side (SQLite) and never returned to the browser in full.
Local endpoints (Ollama/LM Studio/vLLM on localhost) work without a key.

Optional: add `TAVILY_API_KEY` for higher‑quality search; otherwise DuckDuckGo is used.

## The example objective

Paste this into an agent and press Run:

> Research the top 10 AI coding tools, compare their pricing and capabilities, create a
> spreadsheet, generate a detailed report and save everything in a project folder.

The agent will: plan → research in parallel → collect/validate → build the spreadsheet →
write the report → save files → summarize. Deliverables appear under **Files** (in `./workspace`).

## Architecture

```
src/
  app/api/            REST + SSE routes
    agents/           CRUD + run + tasks
    tasks/control     pause / resume / cancel
    logs/stream       live SSE log feed
    settings/         config + connection test
    dashboard/        metrics
    files/ memory/ schedule/
  lib/
    db.ts             SQLite schema + handle
    llm.ts            OpenAI-compatible client + JSON repair
    workflow.ts       planner + parallel/dependency executor + retries
    tools/            search, browse, file, code, spreadsheet, http, schedule
    memory.ts         persistent project/agent memory
    logger.ts         structured logs
  components/         dashboard, agent workspace, console, workflow, settings…
```

### Workflow engine

1. `generatePlan` asks the model for 3–8 steps, each bound to one tool, with `dependsOn`.
2. Steps whose dependencies are satisfied run **in parallel** (bounded by the agent's
   `maxParallel`).
3. Each step asks the model for tool arguments (using prior results as context), dispatches
   the tool, and **retries up to 3×** with backoff on failure.
4. Steps depending on a failed step are marked **blocked**; task ends `completed` or `failed`.
5. A final model call writes the summary. Everything persists to SQLite + memory.

### Cancellation / pause

`cancel` sets a cooperative flag checked between steps. `pause`/`resume` toggle agent status
(the in‑flight step finishes first). State is always read from the DB, so the UI stays in sync.

## Tests

```bash
npm test                                   # pure-logic unit tests (no server needed)
BASE_URL=http://localhost:3000 node tests/integration.test.mjs   # API integration
```

## Deployment (Vercel)

- Set env vars in the Vercel project settings (or use the in‑app Settings page once).
- **Note:** long‑running objectives use background execution, which is reliable on a
  persistent Node host (`npm start`, a VM, or a container). On Vercel's serverless model,
  work kicked off after the HTTP response may be cut short — use a persistent host for
  production agent runs, or move `runObjective` to a queue/worker.

## Security notes

- API keys stay server‑side; only a masked preview is sent to the client.
- File tools are sandboxed to `./workspace` with path‑traversal protection.
- Code execution runs in an isolated temp dir with a 20s timeout. It is **not** a hard
  security sandbox — run untrusted code only on a host you control.
- All user input is validated with zod at the API boundary.