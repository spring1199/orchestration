// ============================================================
// Context Store — In-memory version
// ============================================================

import { memStore } from '../db/memory-store.js';
import type { HandoverPayload, HandoverRecord } from '@conductor/shared';

export class ContextStore {
  async createHandover(data: {
    taskId: string;
    fromSessionId: string;
    toSessionId?: string;
    fromAgentId: string;
    toAgentId: string;
    payload: HandoverPayload;
    trigger: 'limit_reached' | 'user_switch' | 'error' | 'proactive';
  }): Promise<HandoverRecord> {
    const row = memStore.handovers.insert({
      taskId: data.taskId,
      fromSessionId: data.fromSessionId,
      toSessionId: data.toSessionId || null,
      fromAgentId: data.fromAgentId,
      toAgentId: data.toAgentId,
      payload: data.payload as unknown as Record<string, unknown>,
      trigger: data.trigger,
      success: false,
      createdAt: new Date(),
    });
    return this.mapHandover(row);
  }

  async markSuccess(handoverId: string, toSessionId: string): Promise<void> {
    memStore.handovers.update(handoverId, { success: true, toSessionId } as any);
  }

  async getHandoversForTask(taskId: string): Promise<HandoverRecord[]> {
    return memStore.handovers.findWhere((r) => r.taskId === taskId).map((r) => this.mapHandover(r));
  }

  buildPayload(
    originalPrompt: string,
    agentStateDump: string,
    gitCommit: string,
    modifiedFiles: string[],
    diffSummary: string
  ): HandoverPayload {
    let agentState: Record<string, unknown> = {};
    try {
      agentState = JSON.parse(agentStateDump);
    } catch { /* ignore */ }

    return {
      task: {
        originalPrompt,
        currentGoal: (agentState.currentGoal as string) || originalPrompt,
        acceptanceCriteria: (agentState.acceptanceCriteria as string[]) || [],
      },
      plan: {
        completedSteps: (agentState.completedSteps as string[]) || [],
        inProgress: (agentState.inProgress as string) || null,
        pendingSteps: (agentState.pendingSteps as string[]) || [],
      },
      workspace: {
        gitCommit,
        modifiedFiles,
        recentDiffSummary: diffSummary,
      },
      agentNotes: {
        decisionsMade: (agentState.decisionsMade as string[]) || [],
        avoidedApproaches: (agentState.avoidedApproaches as string[]) || [],
        openQuestions: (agentState.openQuestions as string[]) || [],
      },
      conversationDigest: typeof agentStateDump === 'string' ? agentStateDump.substring(0, 5000) : '',
    };
  }

  formatForAgent(payload: HandoverPayload): string {
    return `You are continuing a task handed over from another AI agent. Here is the context:

## Original Task
${payload.task.originalPrompt}

## Current Goal
${payload.task.currentGoal}

## Progress
### Completed: ${payload.plan.completedSteps.map(s => `\n- ✅ ${s}`).join('') || '\n- None yet'}
### In Progress: ${payload.plan.inProgress || 'Nothing'}
### Pending: ${payload.plan.pendingSteps.map(s => `\n- ⬜ ${s}`).join('') || '\n- None'}

## Workspace
- Git: ${payload.workspace.gitCommit}
- Files: ${payload.workspace.modifiedFiles.join(', ') || 'None'}
- Changes: ${payload.workspace.recentDiffSummary || 'None'}

## Notes
- Decisions: ${payload.agentNotes.decisionsMade.join('; ') || 'None'}
- Avoided: ${payload.agentNotes.avoidedApproaches.join('; ') || 'None'}
- Questions: ${payload.agentNotes.openQuestions.join('; ') || 'None'}

Continue from where the previous agent left off.`;
  }

  private mapHandover(row: any): HandoverRecord {
    return {
      id: row.id,
      taskId: row.taskId,
      fromSessionId: row.fromSessionId,
      toSessionId: row.toSessionId || '',
      fromAgentId: row.fromAgentId,
      toAgentId: row.toAgentId,
      payload: row.payload as unknown as HandoverPayload,
      trigger: row.trigger,
      success: row.success || false,
      createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    };
  }
}
