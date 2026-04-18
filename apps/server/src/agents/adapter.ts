// ============================================================
// Agent Adapter Interface
// ============================================================

import type { AgentId, Capability, AgentHealth, AgentRuntimeConfig } from '@conductor/shared';
import type { EventEmitter } from 'events';

export interface AgentContext {
  taskId: string;
  prompt: string;
  workspacePath: string;
  handoverPayload?: string; // JSON stringified handover context
  systemPrompt?: string;
}

export interface AgentEvent {
  type: 'output' | 'tool_call' | 'error' | 'limit_warning' | 'limit_reached' | 'done';
  content: string;
  raw?: unknown;
  timestamp: Date;
}

export interface AgentAdapter extends EventEmitter {
  readonly id: AgentId;
  readonly name: string;
  readonly capabilities: Capability[];

  /** Update runtime config (model, effort, etc.) */
  setConfig(config: AgentRuntimeConfig): void;

  /** Get current config */
  getConfig(): AgentRuntimeConfig;

  /** Start a session with the given context */
  start(context: AgentContext): Promise<string>;

  /** Send a follow-up prompt to a running session */
  send(message: string): Promise<void>;

  /** Check agent health / limit status */
  health(): Promise<AgentHealth>;

  /** Request the agent to dump its current state as handover payload */
  requestStateDump(): Promise<string>;

  /** Graceful shutdown */
  stop(): Promise<void>;

  /** Force kill */
  kill(): void;

  /** Whether the agent process is currently running */
  isRunning(): boolean;
}
