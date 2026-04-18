// ============================================================
// Event Types — WebSocket + Agent streaming events
// ============================================================

export type EventType =
  | 'agent_output'      // Text output from agent
  | 'agent_tool_call'   // Agent called a tool (file edit, bash, etc)
  | 'agent_error'       // Agent error
  | 'agent_started'     // Agent session began
  | 'agent_stopped'     // Agent session ended
  | 'handover_started'  // Handover process initiated
  | 'handover_complete' // Handover finished
  | 'task_created'      // New task
  | 'task_completed'    // Task done
  | 'task_failed'       // Task failed
  | 'task_paused'       // User paused
  | 'limit_warning'     // Agent approaching limit
  | 'git_checkpoint'    // Auto-commit created
  | 'system_message';   // System notification

export interface StreamEvent {
  id: string;
  type: EventType;
  sessionId?: string;
  taskId: string;
  agentId?: string;
  payload: Record<string, unknown>;
  timestamp: string;
}

// WebSocket message types (client → server)
export type ClientCommand =
  | { type: 'pause'; taskId: string }
  | { type: 'resume'; taskId: string }
  | { type: 'switch_agent'; taskId: string; agentId: string }
  | { type: 'rollback'; taskId: string; toHandoverId?: string }
  | { type: 'abort'; taskId: string }
  | { type: 'send_message'; taskId: string; message: string }
  | { type: 'subscribe'; taskId: string }
  | { type: 'unsubscribe'; taskId: string };

// WebSocket message types (server → client)
export type ServerMessage =
  | { type: 'event'; event: StreamEvent }
  | { type: 'state_sync'; tasks: import('./task').Task[]; agents: import('./agent').AgentHealth[] }
  | { type: 'error'; message: string; code?: string };
