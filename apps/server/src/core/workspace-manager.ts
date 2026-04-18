// ============================================================
// Workspace Manager — Git checkpoint and rollback
// In-memory version (no Postgres needed)
// ============================================================

import { memStore } from '../db/memory-store.js';
import type { WorkspaceSnapshot, WorkspaceStatus } from '@conductor/shared';
import { execSync, exec } from 'child_process';

export class WorkspaceManager {
  private runGit(cwd: string, args: string): string {
    try {
      return execSync(`git ${args}`, { cwd, encoding: 'utf8', timeout: 10000 }).trim();
    } catch {
      return '';
    }
  }

  async createCheckpoint(taskId: string, workspacePath: string, message: string): Promise<WorkspaceSnapshot> {
    // Stage & commit
    this.runGit(workspacePath, 'add -A');
    const status = this.runGit(workspacePath, 'status --porcelain');
    let commitHash = '';

    if (status) {
      this.runGit(workspacePath, `commit -m "conductor: ${message}" --allow-empty`);
      commitHash = this.runGit(workspacePath, 'rev-parse HEAD');
    } else {
      commitHash = this.runGit(workspacePath, 'rev-parse HEAD') || 'none';
    }

    const branch = this.runGit(workspacePath, 'branch --show-current') || 'main';
    const filesChanged = status ? status.split('\n').filter(Boolean).length : 0;

    const row = memStore.snapshots.insert({
      taskId,
      gitCommit: commitHash,
      branch,
      message: `conductor: ${message}`,
      filesChanged,
      createdAt: new Date(),
    });

    console.log(`[Workspace] Checkpoint: ${commitHash.substring(0, 7)} — ${message} (${filesChanged} files)`);

    return {
      id: row.id,
      taskId: row.taskId,
      gitCommit: row.gitCommit,
      branch: row.branch,
      message: row.message,
      filesChanged: row.filesChanged,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async rollback(workspacePath: string, gitCommit: string): Promise<void> {
    this.runGit(workspacePath, `reset --hard ${gitCommit}`);
    console.log(`[Workspace] Rolled back to: ${gitCommit.substring(0, 7)}`);
  }

  async getStatus(workspacePath: string): Promise<WorkspaceStatus> {
    const branch = this.runGit(workspacePath, 'branch --show-current') || 'unknown';
    const status = this.runGit(workspacePath, 'status --porcelain');
    const files = status ? status.split('\n').filter(Boolean).map(l => l.trim().split(/\s+/).slice(1).join(' ')) : [];

    return {
      path: workspacePath,
      gitBranch: branch,
      gitStatus: files.length === 0 ? 'clean' : 'dirty',
      uncommittedFiles: files,
      lastCheckpoint: null,
    };
  }

  async getModifiedFiles(workspacePath: string): Promise<string[]> {
    const status = this.runGit(workspacePath, 'status --porcelain');
    return status ? status.split('\n').filter(Boolean).map(l => l.trim().split(/\s+/).slice(1).join(' ')) : [];
  }

  async getDiffSummary(workspacePath: string): Promise<string> {
    return this.runGit(workspacePath, 'diff --stat') || 'No changes';
  }

  async getSnapshots(taskId: string): Promise<WorkspaceSnapshot[]> {
    return memStore.snapshots.findWhere(r => r.taskId === taskId).map(r => ({
      id: r.id,
      taskId: r.taskId,
      gitCommit: r.gitCommit,
      branch: r.branch,
      message: r.message,
      filesChanged: r.filesChanged,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
