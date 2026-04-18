// ============================================================
// Agent Types
// ============================================================

export type AgentId = 'claude-code' | 'codex-cli' | 'gemini-cli' | 'antigravity';

export type Capability =
  | 'code_edit'
  | 'bash'
  | 'web_search'
  | 'file_read'
  | 'file_write'
  | 'git'
  | 'reasoning';

export type AgentStatus = 'idle' | 'running' | 'limit_reached' | 'error' | 'offline';

export interface AgentConfig {
  id: AgentId;
  name: string;
  description: string;
  capabilities: Capability[];
  executionMode: 'cli' | 'api';
  command?: string;        // CLI command path
  args?: string[];         // Default CLI args
  apiEndpoint?: string;    // For API-based agents
  limitPatterns: string[]; // Regex patterns to detect limit
  priority: number;        // Lower = higher priority
  enabled: boolean;
}

export interface AgentHealth {
  agentId: AgentId;
  status: AgentStatus;
  usagePercent: number;        // 0-100
  estimatedMinutesLeft: number | null;
  lastActiveAt: string | null;
  currentSessionId: string | null;
  errorMessage?: string;
}

export interface AgentSession {
  id: string;
  agentId: AgentId;
  taskId: string;
  startedAt: string;
  endedAt?: string;
  endReason?: 'completed' | 'limit_reached' | 'user_switch' | 'error' | 'rollback';
  tokenCount: number;
  eventCount: number;
}

/** Per-agent runtime configuration */
export interface AgentRuntimeConfig {
  model?: string;              // e.g. 'gemini-2.5-pro', 'claude-sonnet-4'
  outputFormat?: 'text' | 'json' | 'stream-json';
  effort?: 'low' | 'medium' | 'high' | 'max';   // thinking effort
  maxTokens?: number;
  temperature?: number;
  approvalMode?: 'default' | 'auto_edit' | 'yolo' | 'plan' | 'full-auto';
  customArgs?: string[];       // additional CLI args
  systemPrompt?: string;       // custom system prompt
  enabled: boolean;
}

/** All agents config map */
export type AgentsConfig = Partial<Record<AgentId, AgentRuntimeConfig>>;

/** Default configs */
export const DEFAULT_AGENT_CONFIGS: Record<AgentId, AgentRuntimeConfig> = {
  'claude-code': {
    outputFormat: 'stream-json',
    effort: 'high',
    approvalMode: 'full-auto',
    enabled: true,
  },
  'codex-cli': {
    effort: 'high',
    approvalMode: 'full-auto',
    enabled: true,
  },
  'gemini-cli': {
    model: 'gemini-2.5-pro',
    outputFormat: 'stream-json',
    effort: 'high',
    approvalMode: 'yolo',
    enabled: true,
  },
  'antigravity': {
    enabled: false,
  },
};

