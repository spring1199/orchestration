// ============================================================
// Task Input Dialog — Cmd+K to create a new task
// ============================================================

'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

interface TaskInputProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: () => void;
}

export function TaskInput({ open, onOpenChange, onCreated }: TaskInputProps) {
  const [prompt, setPrompt] = useState('');
  const [workspace, setWorkspace] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (!prompt.trim()) return;

    setLoading(true);
    try {
      await api.createTask(prompt, workspace || '/tmp/conductor-workspace');
      setPrompt('');
      onOpenChange(false);
      onCreated?.();
    } catch (error) {
      console.error('Failed to create task:', error);
    } finally {
      setLoading(false);
    }
  }, [prompt, workspace, onOpenChange, onCreated]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[540px] bg-zinc-950 border-zinc-800/60 shadow-2xl">
        <DialogHeader>
          <DialogTitle className="text-zinc-200 flex items-center gap-2">
            <span className="text-lg">🎵</span>
            New Task
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Task prompt */}
          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              What should the agents do?
            </label>
            <Input
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder="e.g., Migrate the auth module from JWT to session cookies..."
              className="bg-zinc-900/60 border-zinc-800/60 text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-indigo-500/30 focus-visible:border-indigo-500/50 h-12"
              autoFocus
            />
          </div>

          {/* Workspace path */}
          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Workspace Path
            </label>
            <Input
              value={workspace}
              onChange={(e) => setWorkspace(e.target.value)}
              placeholder="/path/to/your/project"
              className="bg-zinc-900/60 border-zinc-800/60 text-zinc-200 placeholder:text-zinc-600 focus-visible:ring-indigo-500/30 focus-visible:border-indigo-500/50"
            />
          </div>

          {/* Hint */}
          <div className="flex items-center gap-2 text-[10px] text-zinc-600">
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-800/60 border border-zinc-700/50 text-zinc-500">
              Enter
            </kbd>
            <span>to submit</span>
            <span className="mx-1">·</span>
            <kbd className="px-1.5 py-0.5 rounded bg-zinc-800/60 border border-zinc-700/50 text-zinc-500">
              Esc
            </kbd>
            <span>to cancel</span>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="bg-zinc-800/40 border-zinc-700/50 text-zinc-400 hover:text-zinc-300"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!prompt.trim() || loading}
            className="bg-indigo-600 hover:bg-indigo-500 text-white border-0 shadow-lg shadow-indigo-500/20"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Creating...
              </span>
            ) : (
              'Create Task'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
