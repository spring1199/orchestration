// ============================================================
// Orchestration Flow Types — visual diagram data model
// ============================================================

export type FlowNodeType = 'task' | 'master' | 'agent' | 'skill' | 'tool';

export interface FlowNode {
  id: string;
  type: FlowNodeType;
  label: string;
  description?: string;
  x: number;                   // position
  y: number;
  config?: Record<string, unknown>;  // agent config, skill settings, etc.
  agentId?: string;            // link to agent
  skillId?: string;            // link to skill
  status?: 'idle' | 'active' | 'completed' | 'error';
}

export interface FlowEdge {
  id: string;
  from: string;                // node id
  to: string;                  // node id
  label?: string;
  type?: 'default' | 'handover' | 'fallback';
  animated?: boolean;
}

export interface OrchestrationFlow {
  id: string;
  name: string;
  description: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
  createdAt: string;
  updatedAt: string;
}

/** Default orchestration flow matching the centralized pattern */
export const DEFAULT_ORCHESTRATION_FLOW: Omit<OrchestrationFlow, 'id' | 'createdAt' | 'updatedAt'> = {
  name: 'Default Orchestration',
  description: 'Centralized orchestration: Task → Conductor → Agent Workers',
  nodes: [
    { id: 'task', type: 'task', label: 'Task Input', description: 'User prompt / task definition', x: 400, y: 50 },
    { id: 'master', type: 'master', label: 'Conductor', description: 'Orchestrate, route, handover', x: 400, y: 200 },
    { id: 'agent-claude', type: 'agent', label: 'Claude Code', agentId: 'claude-code', x: 150, y: 380 },
    { id: 'agent-codex', type: 'agent', label: 'Codex CLI', agentId: 'codex-cli', x: 400, y: 380 },
    { id: 'agent-gemini', type: 'agent', label: 'Gemini CLI', agentId: 'gemini-cli', x: 650, y: 380 },
    { id: 'skill-frontend', type: 'skill', label: 'Frontend Dev', skillId: 'frontend-developer', x: 50, y: 550 },
    { id: 'skill-backend', type: 'skill', label: 'Backend Arch', skillId: 'backend-architect', x: 250, y: 550 },
    { id: 'skill-review', type: 'skill', label: 'Code Review', skillId: 'code-reviewer', x: 450, y: 550 },
    { id: 'skill-debug', type: 'skill', label: 'Debugger', skillId: 'debugger', x: 650, y: 550 },
    { id: 'skill-test', type: 'skill', label: 'Test Engineer', skillId: 'test-engineer', x: 850, y: 550 },
  ],
  edges: [
    { id: 'e1', from: 'task', to: 'master', type: 'default' },
    { id: 'e2', from: 'master', to: 'agent-claude', type: 'default', animated: true },
    { id: 'e3', from: 'master', to: 'agent-codex', type: 'handover', label: 'handover' },
    { id: 'e4', from: 'master', to: 'agent-gemini', type: 'handover', label: 'handover' },
    { id: 'e5', from: 'agent-claude', to: 'agent-codex', type: 'fallback', label: 'limit' },
    { id: 'e6', from: 'agent-codex', to: 'agent-gemini', type: 'fallback', label: 'limit' },
    { id: 'e7', from: 'agent-claude', to: 'skill-frontend', type: 'default' },
    { id: 'e8', from: 'agent-claude', to: 'skill-backend', type: 'default' },
    { id: 'e9', from: 'agent-codex', to: 'skill-review', type: 'default' },
    { id: 'e10', from: 'agent-codex', to: 'skill-debug', type: 'default' },
    { id: 'e11', from: 'agent-gemini', to: 'skill-test', type: 'default' },
  ],
};
