// ============================================================
// REST API Routes
// ============================================================

import type { FastifyInstance } from 'fastify';
import type { Orchestrator } from '../core/orchestrator.js';
import type { AgentId, CreateTaskInput } from '@conductor/shared';

export function registerRoutes(app: FastifyInstance, orchestrator: Orchestrator): void {

  // === Tasks ===

  app.post<{ Body: CreateTaskInput }>('/api/tasks', async (request, reply) => {
    const { prompt, workspacePath, preferredAgent, metadata } = request.body;

    if (!prompt || !workspacePath) {
      return reply.status(400).send({ error: 'prompt and workspacePath are required' });
    }

    const task = await orchestrator.createAndRunTask({
      prompt,
      workspacePath,
      preferredAgent,
      metadata,
    });

    return reply.status(201).send(task);
  });

  app.get('/api/tasks', async (_request, reply) => {
    const tasks = await orchestrator.getAllTasks();
    return reply.send(tasks);
  });

  app.get<{ Params: { id: string } }>('/api/tasks/:id', async (request, reply) => {
    const task = await orchestrator.getTask(request.params.id);
    if (!task) return reply.status(404).send({ error: 'Task not found' });
    return reply.send(task);
  });

  app.post<{ Params: { id: string } }>('/api/tasks/:id/pause', async (request, reply) => {
    await orchestrator.pauseTask(request.params.id);
    return reply.send({ ok: true });
  });

  app.post<{ Params: { id: string } }>('/api/tasks/:id/resume', async (request, reply) => {
    await orchestrator.resumeTask(request.params.id);
    return reply.send({ ok: true });
  });

  app.post<{ Params: { id: string }; Body: { agentId: AgentId } }>('/api/tasks/:id/switch', async (request, reply) => {
    const { agentId } = request.body;
    if (!agentId) return reply.status(400).send({ error: 'agentId is required' });
    await orchestrator.switchAgent(request.params.id, agentId);
    return reply.send({ ok: true });
  });

  app.post<{ Params: { id: string }; Body: { handoverId?: string } }>('/api/tasks/:id/rollback', async (request, reply) => {
    await orchestrator.rollbackTask(request.params.id, request.body?.handoverId);
    return reply.send({ ok: true });
  });

  app.post<{ Params: { id: string } }>('/api/tasks/:id/abort', async (request, reply) => {
    await orchestrator.abortTask(request.params.id);
    return reply.send({ ok: true });
  });

  app.post<{ Params: { id: string }; Body: { message: string } }>('/api/tasks/:id/message', async (request, reply) => {
    const { message } = request.body;
    if (!message) return reply.status(400).send({ error: 'message is required' });
    await orchestrator.sendMessage(request.params.id, message);
    return reply.send({ ok: true });
  });

  // === Agents ===

  app.get('/api/agents', async (_request, reply) => {
    const registry = orchestrator.getAgentRegistry();
    const health = await registry.getAllHealth();
    return reply.send(health);
  });

  app.get<{ Params: { id: string } }>('/api/agents/:id/health', async (request, reply) => {
    const registry = orchestrator.getAgentRegistry();
    const agent = registry.get(request.params.id as AgentId);
    if (!agent) return reply.status(404).send({ error: 'Agent not found' });
    const health = await agent.health();
    return reply.send(health);
  });

  // === Agent Config ===

  app.get('/api/agents/config', async (_request, reply) => {
    const registry = orchestrator.getAgentRegistry();
    return reply.send(registry.getAllConfigs());
  });

  app.put<{ Params: { id: string }; Body: Record<string, unknown> }>('/api/agents/:id/config', async (request, reply) => {
    const registry = orchestrator.getAgentRegistry();
    const result = registry.updateConfig(request.params.id as AgentId, request.body as any);
    if (!result) return reply.status(404).send({ error: 'Agent not found' });
    return reply.send(result);
  });

  // === Workspace ===

  app.get<{ Querystring: { path: string } }>('/api/workspace/status', async (request, reply) => {
    const { path } = request.query;
    if (!path) return reply.status(400).send({ error: 'path query param required' });
    const status = await orchestrator.getWorkspaceManager().getStatus(path);
    return reply.send(status);
  });

  // === Handovers ===

  app.get<{ Params: { taskId: string } }>('/api/tasks/:taskId/handovers', async (request, reply) => {
    const handovers = await orchestrator.getContextStore().getHandoversForTask(request.params.taskId);
    return reply.send(handovers);
  });

  // === Health ===

  app.get('/api/health', async (_request, reply) => {
    return reply.send({ status: 'ok', version: '0.1.0', uptime: process.uptime() });
  });
}
