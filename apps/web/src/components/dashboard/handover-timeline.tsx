// ============================================================
// Handover Timeline — visual timeline of handovers
// ============================================================

'use client';

import type { StreamEvent } from '@conductor/shared';

interface HandoverTimelineProps {
  events: StreamEvent[];
}

export function HandoverTimeline({ events }: HandoverTimelineProps) {
  const handoverEvents = events.filter(
    (e) =>
      e.type === 'agent_started' ||
      e.type === 'agent_stopped' ||
      e.type === 'handover_started' ||
      e.type === 'handover_complete' ||
      e.type === 'git_checkpoint' ||
      e.type === 'limit_warning'
  );

  if (handoverEvents.length === 0) {
    return (
      <div className="text-center py-8 text-zinc-600 text-sm">
        No handover events yet
      </div>
    );
  }

  return (
    <div className="relative pl-6">
      {/* Timeline line */}
      <div className="absolute left-2.5 top-0 bottom-0 w-px bg-gradient-to-b from-zinc-700/50 via-zinc-800/30 to-transparent" />

      {handoverEvents.map((event, index) => {
        const config = TIMELINE_CONFIG[event.type] || TIMELINE_CONFIG.system_message;
        const payload = event.payload as Record<string, string>;

        return (
          <div key={event.id} className="relative mb-4 last:mb-0">
            {/* Dot */}
            <div
              className={`absolute -left-3.5 w-3 h-3 rounded-full border-2 ${config.dotBorder} ${config.dotBg}`}
              style={{ top: '4px' }}
            />

            {/* Content */}
            <div className={`rounded-lg border ${config.borderColor} ${config.bgColor} p-3 ml-2 transition-all hover:scale-[1.01]`}>
              <div className="flex items-center justify-between mb-1">
                <span className={`text-xs font-medium ${config.textColor}`}>
                  {config.icon} {config.label}
                </span>
                <span className="text-[10px] text-zinc-600">
                  {new Date(event.timestamp).toLocaleTimeString('en-US', { hour12: false })}
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                {payload.content || payload.message || formatPayload(event)}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const TIMELINE_CONFIG: Record<string, {
  icon: string;
  label: string;
  dotBg: string;
  dotBorder: string;
  borderColor: string;
  bgColor: string;
  textColor: string;
}> = {
  agent_started: {
    icon: '▶',
    label: 'Agent Started',
    dotBg: 'bg-emerald-500',
    dotBorder: 'border-emerald-600',
    borderColor: 'border-emerald-500/20',
    bgColor: 'bg-emerald-500/5',
    textColor: 'text-emerald-400',
  },
  agent_stopped: {
    icon: '⏹',
    label: 'Agent Stopped',
    dotBg: 'bg-zinc-500',
    dotBorder: 'border-zinc-600',
    borderColor: 'border-zinc-700/50',
    bgColor: 'bg-zinc-800/30',
    textColor: 'text-zinc-400',
  },
  handover_started: {
    icon: '🔄',
    label: 'Handover Started',
    dotBg: 'bg-blue-500',
    dotBorder: 'border-blue-600',
    borderColor: 'border-blue-500/20',
    bgColor: 'bg-blue-500/5',
    textColor: 'text-blue-400',
  },
  handover_complete: {
    icon: '✅',
    label: 'Handover Complete',
    dotBg: 'bg-blue-400',
    dotBorder: 'border-blue-500',
    borderColor: 'border-blue-500/20',
    bgColor: 'bg-blue-500/5',
    textColor: 'text-blue-400',
  },
  git_checkpoint: {
    icon: '📌',
    label: 'Git Checkpoint',
    dotBg: 'bg-violet-500',
    dotBorder: 'border-violet-600',
    borderColor: 'border-violet-500/20',
    bgColor: 'bg-violet-500/5',
    textColor: 'text-violet-400',
  },
  limit_warning: {
    icon: '⚠',
    label: 'Limit Warning',
    dotBg: 'bg-amber-500',
    dotBorder: 'border-amber-600',
    borderColor: 'border-amber-500/20',
    bgColor: 'bg-amber-500/5',
    textColor: 'text-amber-400',
  },
  system_message: {
    icon: 'ℹ',
    label: 'System',
    dotBg: 'bg-zinc-500',
    dotBorder: 'border-zinc-600',
    borderColor: 'border-zinc-700/50',
    bgColor: 'bg-zinc-800/30',
    textColor: 'text-zinc-400',
  },
};

function formatPayload(event: StreamEvent): string {
  const payload = event.payload as Record<string, string>;
  if (payload.from && payload.to) {
    return `${payload.from} → ${payload.to}`;
  }
  if (payload.agentId) {
    return `Agent: ${payload.agentId}`;
  }
  return JSON.stringify(payload);
}
