// ============================================================
// Handover Protocol Types
// ============================================================

export interface HandoverPayload {
  task: {
    originalPrompt: string;
    currentGoal: string;
    acceptanceCriteria: string[];
  };
  plan: {
    completedSteps: string[];
    inProgress: string | null;
    pendingSteps: string[];
  };
  workspace: {
    gitCommit: string;
    modifiedFiles: string[];
    recentDiffSummary: string;
  };
  agentNotes: {
    decisionsMade: string[];
    avoidedApproaches: string[];
    openQuestions: string[];
  };
  conversationDigest: string;
}

export interface HandoverRecord {
  id: string;
  taskId: string;
  fromSessionId: string;
  toSessionId: string;
  fromAgentId: string;
  toAgentId: string;
  payload: HandoverPayload;
  trigger: 'limit_reached' | 'user_switch' | 'error' | 'proactive';
  success: boolean;
  createdAt: string;
}

export type HandoverApprovalMode = 'automatic' | 'ask_before_switch';
