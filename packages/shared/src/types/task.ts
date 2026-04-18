// ============================================================
// Task Types
// ============================================================

export type TaskStatus =
  | 'pending'
  | 'running'
  | 'handover'
  | 'paused'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface Task {
  id: string;
  prompt: string;
  status: TaskStatus;
  workspacePath: string;
  currentSessionId?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
  metadata?: Record<string, unknown>;
}

export interface CreateTaskInput {
  prompt: string;
  workspacePath: string;
  preferredAgent?: string;
  metadata?: Record<string, unknown>;
}

export interface TaskProgress {
  taskId: string;
  completedSteps: string[];
  inProgress: string | null;
  pendingSteps: string[];
  overallPercent: number;
}
