export type AgentStatus = "idle" | "running" | "paused" | "error";
export type TaskStatus =
  | "pending"
  | "running"
  | "paused"
  | "completed"
  | "failed"
  | "cancelled"
  | "blocked";

export interface Agent {
  id: string;
  name: string;
  role: string;
  objective: string | null;
  status: AgentStatus;
  model: string | null;
  max_parallel: number;
  created_at: number;
  updated_at: number;
}

export interface PlanStep {
  id: string;
  title: string;
  detail: string;
  tool: string;
  dependsOn: string[];
  status: TaskStatus;
  attempts: number;
  result: string | null;
  error: string | null;
  startedAt: number | null;
  finishedAt: number | null;
}

export interface TaskRow {
  id: string;
  agent_id: string;
  objective: string;
  status: TaskStatus;
  plan: PlanStep[];
  summary: string | null;
  created_at: number;
  updated_at: number;
}

export interface LogRow {
  id: number;
  agentId: string;
  taskId: string | null;
  stepId: string | null;
  level: "info" | "tool" | "success" | "warn" | "error" | "llm";
  message: string;
  data: string | null;
  createdAt: number;
}

export interface MemoryRow {
  id: number;
  agentId: string | null;
  taskId: string | null;
  kind: string;
  content: string;
  createdAt: number;
}

export interface Settings {
  baseUrl: string;
  apiKey: string; // never sent to client in full
  model: string;
  hasKey: boolean;
  tavily: boolean;
}