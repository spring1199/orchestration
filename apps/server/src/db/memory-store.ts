// ============================================================
// In-Memory Data Store — No Postgres needed
// ============================================================

import { randomUUID } from 'crypto';

// Simple generic table
class Table<T> {
  private data: (T & { id: string })[] = [];

  insert(row: Omit<T, 'id'>): T & { id: string } {
    const newRow = { id: randomUUID(), ...row } as T & { id: string };
    this.data.push(newRow);
    return newRow;
  }

  findById(id: string): (T & { id: string }) | undefined {
    return this.data.find((r) => r.id === id);
  }

  findAll(): (T & { id: string })[] {
    return [...this.data];
  }

  findWhere(predicate: (row: T & { id: string }) => boolean): (T & { id: string })[] {
    return this.data.filter(predicate);
  }

  update(id: string, updates: Partial<T>): (T & { id: string }) | undefined {
    const index = this.data.findIndex((r) => r.id === id);
    if (index === -1) return undefined;
    this.data[index] = { ...this.data[index], ...updates };
    return this.data[index];
  }

  delete(id: string): boolean {
    const index = this.data.findIndex((r) => r.id === id);
    if (index === -1) return false;
    this.data.splice(index, 1);
    return true;
  }
}

export interface TaskRow {
  prompt: string;
  status: string;
  workspacePath: string;
  currentSessionId: string | null;
  metadata: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;
}

export interface SessionRow {
  taskId: string;
  agentId: string;
  startedAt: Date;
  endedAt: Date | null;
  endReason: string | null;
  tokenCount: number;
  eventCount: number;
}

export interface EventRow {
  sessionId: string | null;
  taskId: string;
  agentId: string | null;
  type: string;
  payload: Record<string, unknown>;
  timestamp: Date;
}

export interface HandoverRow {
  taskId: string;
  fromSessionId: string;
  toSessionId: string | null;
  fromAgentId: string;
  toAgentId: string;
  payload: Record<string, unknown>;
  trigger: string;
  success: boolean;
  createdAt: Date;
}

export interface SnapshotRow {
  taskId: string;
  gitCommit: string;
  branch: string;
  message: string;
  filesChanged: number;
  createdAt: Date;
}

class InMemoryStore {
  tasks = new Table<TaskRow>();
  sessions = new Table<SessionRow>();
  events = new Table<EventRow>();
  handovers = new Table<HandoverRow>();
  snapshots = new Table<SnapshotRow>();
}

export const memStore = new InMemoryStore();
