// ============================================================
// API client for Conductor server
// ============================================================

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: response.statusText }));
    throw new Error(error.error || 'API request failed');
  }

  return response.json();
}

export const api = {
  // Tasks
  createTask: (prompt: string, workspacePath: string, preferredAgent?: string) =>
    apiRequest('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({ prompt, workspacePath, preferredAgent }),
    }),

  getTasks: () => apiRequest('/api/tasks'),

  getTask: (id: string) => apiRequest(`/api/tasks/${id}`),

  pauseTask: (id: string) =>
    apiRequest(`/api/tasks/${id}/pause`, { method: 'POST' }),

  resumeTask: (id: string) =>
    apiRequest(`/api/tasks/${id}/resume`, { method: 'POST' }),

  switchAgent: (taskId: string, agentId: string) =>
    apiRequest(`/api/tasks/${taskId}/switch`, {
      method: 'POST',
      body: JSON.stringify({ agentId }),
    }),

  rollbackTask: (taskId: string) =>
    apiRequest(`/api/tasks/${taskId}/rollback`, { method: 'POST' }),

  abortTask: (taskId: string) =>
    apiRequest(`/api/tasks/${taskId}/abort`, { method: 'POST' }),

  sendMessage: (taskId: string, message: string) =>
    apiRequest(`/api/tasks/${taskId}/message`, {
      method: 'POST',
      body: JSON.stringify({ message }),
    }),

  // Agents
  getAgents: () => apiRequest('/api/agents'),

  getAgentHealth: (id: string) => apiRequest(`/api/agents/${id}/health`),

  // Handovers
  getHandovers: (taskId: string) => apiRequest(`/api/tasks/${taskId}/handovers`),

  // Health
  getHealth: () => apiRequest('/api/health'),
};
