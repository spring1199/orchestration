// ============================================================
// Task Controls — pause, switch, rollback, abort
// ============================================================

'use client';

import { useState } from 'react';
import type { Task, AgentHealth } from '@conductor/shared';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

interface TaskControlsProps {
  task: Task | null;
  agents: AgentHealth[];
  onPause: () => void;
  onResume: () => void;
  onSwitch: (agentId: string) => void;
  onRollback: () => void;
  onAbort: () => void;
}

const STATUS_STYLES: Record<string, { bg: string; text: string; dot: string }> = {
  pending: { bg: 'bg-zinc-800/40', text: 'text-zinc-400', dot: 'bg-zinc-400' },
  running: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400 animate-pulse' },
  handover: { bg: 'bg-blue-500/10', text: 'text-blue-400', dot: 'bg-blue-400 animate-pulse' },
  paused: { bg: 'bg-amber-500/10', text: 'text-amber-400', dot: 'bg-amber-400' },
  completed: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400' },
  failed: { bg: 'bg-red-500/10', text: 'text-red-400', dot: 'bg-red-400' },
  cancelled: { bg: 'bg-zinc-800/40', text: 'text-zinc-500', dot: 'bg-zinc-500' },
};

export function TaskControls({ task, agents, onPause, onResume, onSwitch, onRollback, onAbort }: TaskControlsProps) {
  const [showAgentPicker, setShowAgentPicker] = useState(false);

  if (!task) {
    return (
      <div className="rounded-xl border border-zinc-800/60 bg-zinc-900/40 p-5">
        <p className="text-sm text-zinc-600 text-center">No active task</p>
      </div>
    );
  }

  const statusStyle = STATUS_STYLES[task.status] || STATUS_STYLES.pending;
  const isActive = task.status === 'running' || task.status === 'handover';

  return (
    <div className="rounded-xl border border-zinc-800/60 bg-zinc-900/40 backdrop-blur-sm overflow-hidden">
      {/* Task header */}
      <div className="px-4 py-3 border-b border-zinc-800/40">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10px] uppercase tracking-wider text-zinc-600 font-medium">Active Task</span>
          <div className={`flex items-center gap-1.5 px-2 py-0.5 rounded-full ${statusStyle.bg}`}>
            <div className={`w-1.5 h-1.5 rounded-full ${statusStyle.dot}`} />
            <span className={`text-[10px] font-medium ${statusStyle.text}`}>{task.status}</span>
          </div>
        </div>
        <p className="text-sm text-zinc-300 line-clamp-2 leading-relaxed">{task.prompt}</p>
      </div>

      {/* Progress */}
      <div className="px-4 py-2.5 border-b border-zinc-800/40">
        <div className="flex items-center justify-between text-[10px] text-zinc-500 mb-1.5">
          <span>Progress</span>
          <span>{isActive ? 'In progress...' : task.status}</span>
        </div>
        <Progress
          value={task.status === 'completed' ? 100 : task.status === 'running' ? 50 : 0}
          className="h-1 bg-zinc-800/60"
        />
      </div>

      {/* Controls */}
      <div className="px-4 py-3 flex flex-wrap gap-2">
        {isActive ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onPause}
            className="h-8 text-xs bg-zinc-800/40 border-zinc-700/50 hover:bg-amber-500/10 hover:border-amber-500/30 hover:text-amber-400 transition-all"
          >
            <span className="mr-1.5">⏸</span> Pause
          </Button>
        ) : task.status === 'paused' ? (
          <Button
            variant="outline"
            size="sm"
            onClick={onResume}
            className="h-8 text-xs bg-zinc-800/40 border-zinc-700/50 hover:bg-emerald-500/10 hover:border-emerald-500/30 hover:text-emerald-400 transition-all"
          >
            <span className="mr-1.5">▶</span> Resume
          </Button>
        ) : null}

        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAgentPicker(!showAgentPicker)}
            className="h-8 text-xs bg-zinc-800/40 border-zinc-700/50 hover:bg-blue-500/10 hover:border-blue-500/30 hover:text-blue-400 transition-all"
          >
            <span className="mr-1.5">🔄</span> Switch
          </Button>

          {showAgentPicker && (
            <div className="absolute top-full left-0 mt-1 z-50 bg-zinc-900 border border-zinc-700/50 rounded-lg shadow-xl py-1 min-w-[160px]">
              {agents.map((agent) => (
                <button
                  key={agent.agentId}
                  onClick={() => {
                    onSwitch(agent.agentId);
                    setShowAgentPicker(false);
                  }}
                  className="w-full px-3 py-2 text-left text-xs text-zinc-300 hover:bg-zinc-800 flex items-center justify-between"
                >
                  <span>{agent.agentId}</span>
                  <Badge variant="outline" className="text-[9px] h-4">
                    {agent.status}
                  </Badge>
                </button>
              ))}
            </div>
          )}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={onRollback}
          className="h-8 text-xs bg-zinc-800/40 border-zinc-700/50 hover:bg-violet-500/10 hover:border-violet-500/30 hover:text-violet-400 transition-all"
        >
          <span className="mr-1.5">↩</span> Rollback
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onAbort}
          className="h-8 text-xs bg-zinc-800/40 border-zinc-700/50 hover:bg-red-500/10 hover:border-red-500/30 hover:text-red-400 transition-all"
        >
          <span className="mr-1.5">⛔</span> Abort
        </Button>
      </div>
    </div>
  );
}
