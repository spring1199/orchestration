// ============================================================
// Workspace Types
// ============================================================

export interface WorkspaceConfig {
  path: string;
  name: string;
  gitEnabled: boolean;
  autoCheckpoint: boolean;
}

export interface WorkspaceSnapshot {
  id: string;
  taskId: string;
  gitCommit: string;
  branch: string;
  message: string;
  filesChanged: number;
  createdAt: string;
}

export interface WorkspaceStatus {
  path: string;
  gitBranch: string;
  gitStatus: 'clean' | 'dirty';
  uncommittedFiles: string[];
  lastCheckpoint: WorkspaceSnapshot | null;
}
