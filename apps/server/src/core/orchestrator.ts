// ============================================================
// Orchestrator — the brain of Conductor
// Ties together Task Manager, Agent Registry, Context Store,
// Workspace Manager, and handles handover logic
// ============================================================

import { EventEmitter } from 'events';
import { AgentRegistry } from '../agents/registry.js';
import { TaskManager } from './task-manager.js';
import { ContextStore } from './context-store.js';
import { WorkspaceManager } from './workspace-manager.js';
import type { AgentAdapter, AgentEvent } from '../agents/adapter.js';
import type { AgentId, Task, StreamEvent, CreateTaskInput } from '@conductor/shared';
import { nanoid } from 'nanoid';

export class Orchestrator extends EventEmitter {
  private agentRegistry: AgentRegistry;
  private taskManager: TaskManager;
  private contextStore: ContextStore;
  private workspaceManager: WorkspaceManager;

  // Track active task → agent mapping
  private activeAgents = new Map<string, AgentAdapter>();
  private activeSessions = new Map<string, string>(); // taskId → sessionId

  constructor() {
    super();
    this.agentRegistry = new AgentRegistry();
    this.taskManager = new TaskManager();
    this.contextStore = new ContextStore();
    this.workspaceManager = new WorkspaceManager();
  }

  // === Public API ===

  async createAndRunTask(input: CreateTaskInput): Promise<Task> {
    const task = await this.taskManager.createTask(input);
    this.emitStreamEvent(task.id, 'task_created', { prompt: input.prompt });

    // Start with preferred agent or pick the best available
    const agentId = input.preferredAgent as AgentId | undefined;
    await this.runTaskOnAgent(task.id, agentId);

    return task;
  }

  async pauseTask(taskId: string): Promise<void> {
    const agent = this.activeAgents.get(taskId);
    if (agent) {
      await agent.stop();
      this.activeAgents.delete(taskId);
    }

    const sessionId = this.activeSessions.get(taskId);
    if (sessionId) {
      await this.taskManager.endSession(sessionId, 'user_pause');
      this.activeSessions.delete(taskId);
    }

    await this.taskManager.updateStatus(taskId, 'paused');
    this.emitStreamEvent(taskId, 'task_paused', {});
  }

  async resumeTask(taskId: string): Promise<void> {
    const task = await this.taskManager.getTask(taskId);
    if (!task) return;

    await this.runTaskOnAgent(taskId);
  }

  async switchAgent(taskId: string, targetAgentId: AgentId): Promise<void> {
    const task = await this.taskManager.getTask(taskId);
    if (!task) return;

    const currentAgent = this.activeAgents.get(taskId);
    const currentSessionId = this.activeSessions.get(taskId);

    if (currentAgent && currentSessionId) {
      await this.performHandover(taskId, task, currentAgent, currentSessionId, targetAgentId, 'user_switch');
    } else {
      // No current agent, just start the target
      await this.runTaskOnAgent(taskId, targetAgentId);
    }
  }

  async rollbackTask(taskId: string, toHandoverId?: string): Promise<void> {
    const task = await this.taskManager.getTask(taskId);
    if (!task) return;

    // Stop current agent
    const agent = this.activeAgents.get(taskId);
    if (agent) {
      await agent.stop();
      this.activeAgents.delete(taskId);
    }

    // Get last checkpoint or specific handover checkpoint
    const handoverHistory = await this.contextStore.getHandoversForTask(taskId);
    if (handoverHistory.length > 0) {
      const target = toHandoverId
        ? handoverHistory.find(h => h.id === toHandoverId)
        : handoverHistory[handoverHistory.length - 1];

      if (target) {
        await this.workspaceManager.rollback(task.workspacePath, target.payload.workspace.gitCommit);
        this.emitStreamEvent(taskId, 'system_message', {
          message: `Rolled back to checkpoint: ${target.payload.workspace.gitCommit.substring(0, 7)}`,
        });
      }
    }

    await this.taskManager.updateStatus(taskId, 'paused');
  }

  async abortTask(taskId: string): Promise<void> {
    const agent = this.activeAgents.get(taskId);
    if (agent) {
      agent.kill();
      this.activeAgents.delete(taskId);
    }
    await this.taskManager.updateStatus(taskId, 'cancelled');
  }

  async sendMessage(taskId: string, message: string): Promise<void> {
    const agent = this.activeAgents.get(taskId);
    if (agent && agent.isRunning()) {
      await agent.send(message);
    }
  }

  async getAllTasks(): Promise<Task[]> {
    return this.taskManager.getAllTasks();
  }

  async getTask(taskId: string): Promise<Task | null> {
    return this.taskManager.getTask(taskId);
  }

  getAgentRegistry(): AgentRegistry {
    return this.agentRegistry;
  }

  getWorkspaceManager(): WorkspaceManager {
    return this.workspaceManager;
  }

  getContextStore(): ContextStore {
    return this.contextStore;
  }

  // === Internal ===

  private async runTaskOnAgent(taskId: string, preferredAgentId?: AgentId): Promise<void> {
    const task = await this.taskManager.getTask(taskId);
    if (!task) return;

    // Get agent
    let agent: AgentAdapter | null = null;
    if (preferredAgentId) {
      agent = this.agentRegistry.get(preferredAgentId) || null;
    }
    if (!agent) {
      agent = await this.agentRegistry.getNextAvailable();
    }

    if (!agent) {
      await this.taskManager.updateStatus(taskId, 'failed');
      this.emitStreamEvent(taskId, 'task_failed', { reason: 'No agent available' });
      return;
    }

    // Create session
    const sessionId = await this.taskManager.createSession(taskId, agent.id);
    await this.taskManager.setCurrentSession(taskId, sessionId);
    await this.taskManager.updateStatus(taskId, 'running');

    this.activeAgents.set(taskId, agent);
    this.activeSessions.set(taskId, sessionId);

    this.emitStreamEvent(taskId, 'agent_started', { agentId: agent.id, agentName: agent.name }, agent.id);

    // Listen for agent events
    const handleEvent = (event: AgentEvent) => {
      this.handleAgentEvent(taskId, sessionId, agent!.id, event);
    };
    agent.on('event', handleEvent);

    // Start agent
    try {
      // Check if there's handover context
      let handoverPayload: string | undefined;
      const handoverHistory = await this.contextStore.getHandoversForTask(taskId);
      if (handoverHistory.length > 0) {
        const lastHandover = handoverHistory[handoverHistory.length - 1];
        handoverPayload = this.contextStore.formatForAgent(lastHandover.payload);
      }

      await agent.start({
        taskId,
        prompt: task.prompt,
        workspacePath: task.workspacePath,
        handoverPayload,
      });
    } catch (error) {
      console.error(`[Orchestrator] Failed to start agent ${agent.id}:`, error);
      await this.taskManager.updateStatus(taskId, 'failed');
      this.emitStreamEvent(taskId, 'agent_error', { error: String(error) }, agent.id);
    }
  }

  private async handleAgentEvent(taskId: string, sessionId: string, agentId: AgentId, event: AgentEvent): Promise<void> {
    // Record event in DB
    await this.taskManager.recordEvent(taskId, sessionId, agentId, event.type, {
      content: event.content,
    });

    // Emit to WebSocket clients
    switch (event.type) {
      case 'output':
        this.emitStreamEvent(taskId, 'agent_output', { content: event.content }, agentId);
        break;

      case 'tool_call':
        this.emitStreamEvent(taskId, 'agent_tool_call', { content: event.content, raw: event.raw }, agentId);
        break;

      case 'error':
        this.emitStreamEvent(taskId, 'agent_error', { content: event.content }, agentId);
        break;

      case 'limit_warning':
        this.emitStreamEvent(taskId, 'limit_warning', { content: event.content }, agentId);
        break;

      case 'limit_reached':
        console.log(`[Orchestrator] Agent ${agentId} reached limit for task ${taskId}`);
        this.emitStreamEvent(taskId, 'limit_warning', { content: `${agentId} reached limit` }, agentId);
        await this.initiateHandover(taskId, agentId, sessionId, 'limit_reached');
        break;

      case 'done':
        this.emitStreamEvent(taskId, 'agent_stopped', { content: event.content }, agentId);
        await this.taskManager.endSession(sessionId, 'completed');
        await this.taskManager.updateStatus(taskId, 'completed');
        this.emitStreamEvent(taskId, 'task_completed', {});
        this.activeAgents.delete(taskId);
        this.activeSessions.delete(taskId);
        break;
    }
  }

  private async initiateHandover(
    taskId: string,
    fromAgentId: AgentId,
    fromSessionId: string,
    trigger: 'limit_reached' | 'user_switch' | 'error' | 'proactive'
  ): Promise<void> {
    const task = await this.taskManager.getTask(taskId);
    if (!task) return;

    const currentAgent = this.activeAgents.get(taskId);
    if (!currentAgent) return;

    // Find next available agent
    const nextAgent = await this.agentRegistry.getNextAvailable([fromAgentId]);
    if (!nextAgent) {
      this.emitStreamEvent(taskId, 'system_message', {
        message: 'All agents have reached their limits. Task paused.',
      });
      await this.taskManager.updateStatus(taskId, 'paused');
      return;
    }

    await this.performHandover(taskId, task, currentAgent, fromSessionId, nextAgent.id, trigger);
  }

  private async performHandover(
    taskId: string,
    task: Task,
    fromAgent: AgentAdapter,
    fromSessionId: string,
    toAgentId: AgentId,
    trigger: 'limit_reached' | 'user_switch' | 'error' | 'proactive'
  ): Promise<void> {
    this.emitStreamEvent(taskId, 'handover_started', {
      from: fromAgent.id,
      to: toAgentId,
      trigger,
    });

    try {
      // 1. Request state dump from current agent
      let stateDump = '{}';
      try {
        stateDump = await fromAgent.requestStateDump();
      } catch {
        console.warn('[Orchestrator] Failed to get state dump');
      }

      // 2. Stop current agent
      await fromAgent.stop();
      await this.taskManager.endSession(fromSessionId, trigger);

      // 3. Git checkpoint
      const checkpoint = await this.workspaceManager.createCheckpoint(
        taskId,
        task.workspacePath,
        `checkpoint before handover to ${toAgentId}`
      );
      this.emitStreamEvent(taskId, 'git_checkpoint', { commit: checkpoint.gitCommit });

      // 4. Build handover payload
      const modifiedFiles = await this.workspaceManager.getModifiedFiles(task.workspacePath);
      const diffSummary = await this.workspaceManager.getDiffSummary(task.workspacePath);
      const payload = this.contextStore.buildPayload(
        task.prompt,
        stateDump,
        checkpoint.gitCommit,
        modifiedFiles,
        diffSummary
      );

      // 5. Store handover record
      const handoverRecord = await this.contextStore.createHandover({
        taskId,
        fromSessionId,
        fromAgentId: fromAgent.id,
        toAgentId,
        payload,
        trigger,
      });

      // 6. Start new agent
      await this.taskManager.updateStatus(taskId, 'handover');
      this.activeAgents.delete(taskId);
      this.activeSessions.delete(taskId);

      // Run on new agent
      await this.runTaskOnAgent(taskId, toAgentId);

      // Mark handover as successful
      const newSessionId = this.activeSessions.get(taskId);
      if (newSessionId) {
        await this.contextStore.markSuccess(handoverRecord.id, newSessionId);
      }

      this.emitStreamEvent(taskId, 'handover_complete', {
        from: fromAgent.id,
        to: toAgentId,
        handoverId: handoverRecord.id,
      });

      console.log(`[Orchestrator] Handover complete: ${fromAgent.id} → ${toAgentId}`);

    } catch (error) {
      console.error('[Orchestrator] Handover failed:', error);
      this.emitStreamEvent(taskId, 'system_message', {
        message: `Handover failed: ${error}. Task paused.`,
      });
      await this.taskManager.updateStatus(taskId, 'paused');
    }
  }

  private emitStreamEvent(
    taskId: string,
    type: StreamEvent['type'],
    payload: Record<string, unknown>,
    agentId?: string
  ): void {
    const event: StreamEvent = {
      id: nanoid(),
      type,
      taskId,
      agentId,
      payload,
      timestamp: new Date().toISOString(),
    };
    this.emit('stream', event);
  }
}
