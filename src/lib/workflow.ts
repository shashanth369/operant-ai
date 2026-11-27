import { sql, initDb, now } from "./db";
import { chatJSON } from "./llm";
import { dispatchTool, TOOL_CATALOG } from "./tools";
import { log } from "./logger";
import { remember } from "./memory";
import type { PlanStep, Agent } from "./types";

// In-memory fast-path cancellation (works within a single live instance).
const cancelled = new Set<string>();
export function cancelTask(taskId: string) {
  cancelled.add(taskId);
}
export function clearCancel(taskId: string) {
  cancelled.delete(taskId);
}

async function savePlan(taskId: string, plan: PlanStep[], status?: string, summary?: string) {
  await initDb();
  await sql`UPDATE tasks SET plan = ${JSON.stringify(plan)},
            status = COALESCE(${status ?? null}, status),
            summary = COALESCE(${summary ?? null}, summary),
            updated_at = ${now()}
            WHERE id = ${taskId}`;
}

async function getAgent(id: string): Promise<Agent> {
  await initDb();
  const r = await sql`SELECT * FROM agents WHERE id = ${id}`;
  return r.rows[0] as Agent;
}

async function taskStatus(taskId: string): Promise<string> {
  const r = await sql`SELECT status FROM tasks WHERE id = ${taskId}`;
  return (r.rows[0]?.status as string) || "pending";
}
async function agentStatus(agentId: string): Promise<string> {
  const r = await sql`SELECT status FROM agents WHERE id = ${agentId}`;
  return (r.rows[0]?.status as string) || "idle";
}

/** Ask the LLM to turn an objective into a structured plan. */
export async function generatePlan(agent: Agent, objective: string): Promise<PlanStep[]> {
  const res = await chatJSON<{ steps: any[] }>(
    [
      {
        role: "system",
        content:
          "You are a planning module. Break the objective into 3-8 concrete, independently-verifiable steps. " +
          "Each step must name ONE tool to accomplish it. Use dependsOn to order steps (ids of earlier steps). " +
          "Independent research steps should NOT depend on each other so they run in parallel. " +
          "Return JSON: {steps:[{id,title,detail,tool,dependsOn:[ids]}]}. Available tools:\n" +
          TOOL_CATALOG.map((t) => `- ${t.name}: ${t.desc}`).join("\n"),
      },
      { role: "user", content: `Agent role: ${agent.role}\nObjective: ${objective}` },
    ],
    { temperature: 0.2 }
  );
  const steps: PlanStep[] = (res.steps || []).slice(0, 12).map((s, i) => ({
    id: String(s.id || `s${i + 1}`),
    title: String(s.title || `Step ${i + 1}`),
    detail: String(s.detail || ""),
    tool: String(s.tool || "web_search"),
    dependsOn: Array.isArray(s.dependsOn) ? s.dependsOn.map(String) : [],
    status: "pending",
    attempts: 0,
    result: null,
    error: null,
    startedAt: null,
    finishedAt: null,
  }));
  if (!steps.length) throw new Error("Planner returned no steps");
  return steps;
}

async function toolArgsForStep(
  agent: Agent,
  objective: string,
  step: PlanStep,
  priorResults: string
): Promise<Record<string, any>> {
  const res = await chatJSON<{ args: Record<string, any> }>(
    [
      {
        role: "system",
        content:
          `You produce the arguments for a single tool call. Tool: ${step.tool}. ` +
          (TOOL_CATALOG.find((t) => t.name === step.tool)?.desc || "") +
          "\nReturn JSON {args:{...}}. Use prior results (facts, data) when relevant. " +
          "For create_spreadsheet, rows is an array of arrays (first row headers). " +
          "Keep content concise but complete.",
      },
      {
        role: "user",
        content: `Objective: ${objective}\nStep: ${step.title} — ${step.detail}\nPrior results:\n${priorResults.slice(-6000)}`,
      },
    ],
    { temperature: 0.2 }
  );
  return res.args || {};
}

async function runStep(
  agent: Agent,
  taskId: string,
  objective: string,
  plan: PlanStep[],
  step: PlanStep,
  priorResults: string
): Promise<void> {
  step.status = "running";
  step.startedAt = now();
  step.attempts += 1;
  await savePlan(taskId, plan);
  await log(agent.id, "info", `▶ ${step.title}`, { taskId, stepId: step.id });

  const maxAttempts = 3;
  while (step.attempts <= maxAttempts) {
    try {
      const args = await toolArgsForStep(agent, objective, step, priorResults);
      await log(agent.id, "tool", `⚙ ${step.tool}(${JSON.stringify(args).slice(0, 300)})`, {
        taskId,
        stepId: step.id,
      });
      const r = await dispatchTool(step.tool, args, { agentId: agent.id, taskId });
      if (!r.ok) throw new Error(r.output);
      step.result = r.output;
      step.error = null;
      step.status = "completed";
      step.finishedAt = now();
      await savePlan(taskId, plan);
      await remember(agent.id, taskId, "result", `${step.title}: ${r.output.slice(0, 800)}`);
      await log(agent.id, "success", `✓ ${step.title}`, {
        taskId,
        stepId: step.id,
        data: { output: r.output.slice(0, 1000) },
      });
      return;
    } catch (e: any) {
      step.error = e?.message || String(e);
      await log(agent.id, "warn", `Attempt ${step.attempts} failed: ${step.error}`, {
        taskId,
        stepId: step.id,
      });
      if (step.attempts >= maxAttempts) break;
      await new Promise((r) => setTimeout(r, 500 * step.attempts));
    }
  }
  step.status = "failed";
  step.finishedAt = now();
  await savePlan(taskId, plan);
  await log(agent.id, "error", `✗ ${step.title} failed after ${step.attempts} attempts`, {
    taskId,
    stepId: step.id,
  });
}

/** Main entry: run a full objective to completion. */
export async function runObjective(agentId: string, taskId: string, objective: string) {
  await initDb();
  const agent = await getAgent(agentId);
  await sql`UPDATE agents SET status='running', objective=${objective}, updated_at=${now()} WHERE id=${agentId}`;
  clearCancel(taskId);
  await log(agentId, "llm", `New objective: ${objective}`, { taskId });

  try {
    await log(agentId, "info", "Generating execution plan…", { taskId });
    const plan = await generatePlan(agent, objective);
    await savePlan(taskId, plan, "running");
    await remember(agentId, taskId, "objective", objective);

    const completed = new Set<string>();
    const priorResults = () =>
      plan
        .filter((s) => s.status === "completed" && s.result)
        .map((s) => `# ${s.title}\n${s.result}`)
        .join("\n\n");

    let guard = 0;
    while (completed.size < plan.length && guard++ < 100) {
      // Cooperative cancel (DB-backed so it works across serverless instances).
      if (cancelled.has(taskId) || (await taskStatus(taskId)) === "cancelled") {
        plan.forEach((s) => {
          if (s.status === "pending" || s.status === "running") s.status = "cancelled";
        });
        await savePlan(taskId, plan, "cancelled");
        await log(agentId, "warn", "Objective cancelled by user", { taskId });
        await sql`UPDATE agents SET status='idle', updated_at=${now()} WHERE id=${agentId}`;
        return;
      }

      // Cooperative pause: wait while agent is paused.
      let waited = 0;
      while ((await agentStatus(agentId)) === "paused" && waited < 120) {
        await new Promise((r) => setTimeout(r, 1000));
        waited++;
      }

      const ready = plan.filter(
        (s) => s.status === "pending" && s.dependsOn.every((d) => completed.has(d))
      );
      const failedBlocked = plan.filter(
        (s) =>
          s.status === "pending" &&
          s.dependsOn.some((d) => plan.find((x) => x.id === d)?.status === "failed")
      );

      if (!ready.length) {
        if (failedBlocked.length) {
          failedBlocked.forEach((s) => (s.status = "blocked"));
          await savePlan(taskId, plan);
          await log(agentId, "error", "Some steps blocked by failed dependencies", { taskId });
        }
        break;
      }

      const maxParallel = Math.max(1, agent.max_parallel || 3);
      const batch = ready.slice(0, maxParallel);
      const ctx = priorResults();
      await Promise.all(batch.map((s) => runStep(agent, taskId, objective, plan, s, ctx)));
      batch.forEach((s) => completed.add(s.id));
    }

    const anyFailed = plan.some((s) => s.status === "failed" || s.status === "blocked");
    const finalStatus = anyFailed ? "failed" : "completed";

    let summary = "";
    try {
      const s = await chatJSON<{ summary: string }>(
        [
          {
            role: "system",
            content:
              "Summarize the completed work for the user in 3-6 sentences. Mention deliverables (files created). Return JSON {summary}.",
          },
          {
            role: "user",
            content: `Objective: ${objective}\nStep results:\n${priorResults().slice(-6000)}`,
          },
        ],
        { temperature: 0.4 }
      );
      summary = s.summary;
    } catch {
      summary = `Completed ${plan.filter((s) => s.status === "completed").length}/${plan.length} steps.`;
    }

    await savePlan(taskId, plan, finalStatus, summary);
    await remember(agentId, taskId, "summary", summary);
    await log(agentId, finalStatus === "completed" ? "success" : "error", `Objective ${finalStatus}`, {
      taskId,
      data: { summary },
    });
    await sql`UPDATE agents SET status='idle', updated_at=${now()} WHERE id=${agentId}`;
  } catch (e: any) {
    await log(agentId, "error", `Fatal: ${e?.message || e}`, { taskId });
    await sql`UPDATE tasks SET status='failed', updated_at=${now()} WHERE id=${taskId}`;
    await sql`UPDATE agents SET status='error', updated_at=${now()} WHERE id=${agentId}`;
  }
}