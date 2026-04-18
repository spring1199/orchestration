// ============================================================
// Live Output Stream — real-time agent output display
// ============================================================

'use client';

import { useEffect, useRef } from 'react';
import type { StreamEvent } from '@conductor/shared';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

interface LiveOutputProps {
  events: StreamEvent[];
  activeTaskId?: string;
}

const EVENT_CONFIG: Record<string, { icon: string; color: string; bgColor: string }> = {
  agent_output: { icon: '💬', color: 'text-zinc-200', bgColor: '' },
  agent_tool_call: { icon: '🔧', color: 'text-amber-400', bgColor: 'bg-amber-500/5' },
  agent_error: { icon: '❌', color: 'text-red-400', bgColor: 'bg-red-500/5' },
  agent_started: { icon: '▶️', color: 'text-emerald-400', bgColor: 'bg-emerald-500/5' },
  agent_stopped: { icon: '⏹️', color: 'text-zinc-400', bgColor: 'bg-zinc-500/5' },
  handover_started: { icon: '🔄', color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
  handover_complete: { icon: '✅', color: 'text-blue-400', bgColor: 'bg-blue-500/10' },
  task_created: { icon: '📋', color: 'text-indigo-400', bgColor: 'bg-indigo-500/5' },
  task_completed: { icon: '🎉', color: 'text-emerald-400', bgColor: 'bg-emerald-500/10' },
  task_failed: { icon: '💥', color: 'text-red-400', bgColor: 'bg-red-500/10' },
  task_paused: { icon: '⏸️', color: 'text-amber-400', bgColor: 'bg-amber-500/5' },
  limit_warning: { icon: '⚠️', color: 'text-amber-400', bgColor: 'bg-amber-500/10' },
  git_checkpoint: { icon: '📌', color: 'text-violet-400', bgColor: 'bg-violet-500/5' },
  system_message: { icon: 'ℹ️', color: 'text-zinc-400', bgColor: 'bg-zinc-500/5' },
};

export function LiveOutput({ events, activeTaskId }: LiveOutputProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Filter events for active task
  const filteredEvents = activeTaskId
    ? events.filter((e) => e.taskId === activeTaskId)
    : events;

  // Auto-scroll to bottom
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [filteredEvents.length]);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800/60">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-sm font-medium text-zinc-300">Live Output</span>
        </div>
        <Badge variant="outline" className="text-[10px] border-zinc-700/50 text-zinc-500">
          {filteredEvents.length} events
        </Badge>
      </div>

      {/* Output stream */}
      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-1 font-mono text-[13px]">
          {filteredEvents.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-zinc-600">
              <div className="text-4xl mb-3">🎵</div>
              <p className="text-sm">Waiting for a task...</p>
              <p className="text-xs mt-1 text-zinc-700">Press Cmd+K to create a new task</p>
            </div>
          ) : (
            filteredEvents.map((event) => {
              const config = EVENT_CONFIG[event.type] || EVENT_CONFIG.system_message;
              const content = (event.payload as Record<string, string>).content ||
                              (event.payload as Record<string, string>).message ||
                              JSON.stringify(event.payload);

              return (
                <div
                  key={event.id}
                  className={`group flex items-start gap-2.5 px-2.5 py-1.5 rounded-lg transition-colors ${config.bgColor} hover:bg-zinc-800/30`}
                >
                  {/* Timestamp */}
                  <span className="text-[10px] text-zinc-600 mt-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity w-16">
                    {new Date(event.timestamp).toLocaleTimeString('en-US', { hour12: false })}
                  </span>

                  {/* Agent badge */}
                  {event.agentId && (
                    <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-zinc-800/80 text-zinc-400 border border-zinc-700/50 shrink-0 mt-0.5">
                      {event.agentId}
                    </span>
                  )}

                  {/* Icon */}
                  <span className="text-xs shrink-0 mt-0.5">{config.icon}</span>

                  {/* Content */}
                  <span className={`${config.color} break-all leading-relaxed`}>
                    {content}
                  </span>
                </div>
              );
            })
          )}
          <div ref={endRef} />
        </div>
      </ScrollArea>
    </div>
  );
}
