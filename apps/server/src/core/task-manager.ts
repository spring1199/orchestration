// ============================================================
// Task Manager — In-memory version (Postgres шаардахгүй)
// ============================================================

import { EventEmitter } from 'events';
import { memStore } from '../db/memory-store.js';
import type { Task, TaskStatus, CreateTaskInput } from '@conductor/shared';

export class TaskManager extends EventEmitter {
  async createTask(input: CreateTaskInput): Promise<Task> {
    const row = memStore.tasks.insert({
      prompt: input.prompt,
      workspacePath: input.workspacePath,
      status: 'pending',
      currentSessionId: null,
      metadata: input.metadata || {},
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: null,
    });

    const result = this.mapTask(row);
    this.emit('task:created', result);
    console.log(`[TaskManager] Created task: ${result.id.substring(0, 8)}`);
    return result;
  }

  async getTask(taskId: string): Promise<Task | null> {
    const row = memStore.tasks.findById(taskId);
    return row ? this.mapTask(row) : null;
  }

  async getAllTasks(): Promise<Task[]> {
    return memStore.tasks.findAll().map((r) => this.mapTask(r));
  }

  async updateStatus(taskId: string, status: TaskStatus): Promise<Task | null> {
    const updates: Record<string, unknown> = {
      status,
      updatedAt: new Date(),
    };
    if (status === 'completed' || status === 'failed' || status === 'cancelled') {
      updates.completedAt = new Date();
    }

    const row = memStore.tasks.update(taskId, updates as any);
    if (row) {
      const result = this.mapTask(row);
      this.emit(`task:${status}`, result);
      return result;
    }
    return null;
  }

  async setCurrentSession(taskId: string, sessionId: string): Promise<void> {
    memStore.tasks.update(taskId, { currentSessionId: sessionId, updatedAt: new Date() } as any);
  }

  async createSession(taskId: string, agentId: string): Promise<string> {
    const row = memStore.sessions.insert({
      taskId,
      agentId,
      startedAt: new Date(),
      endedAt: null,
      endReason: null,
      tokenCount: 0,
      eventCount: 0,
    });
    return row.id;
  }

  async endSession(sessionId: string, reason: string): Promise<void> {
    memStore.sessions.update(sessionId, { endedAt: new Date(), endReason: reason } as any);
  }

  async recordEvent(taskId: string, sessionId: string | null, agentId: string | null, type: string, payload: Record<string, unknown>): Promise<void> {
    memStore.events.insert({
      taskId,
      sessionId,
      agentId,
      type,
      payload,
      timestamp: new Date(),
    });
  }

  private mapTask(row: any): Task {
    return {
      id: row.id,
      prompt: row.prompt,
      status: row.status as TaskStatus,
      workspacePath: row.workspacePath,
      currentSessionId: row.currentSessionId || undefined,
      createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
      updatedAt: row.updatedAt instanceof Date ? row.updatedAt.toISOString() : row.updatedAt,
      completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt || undefined,
      metadata: row.metadata,
    };
  }
}
