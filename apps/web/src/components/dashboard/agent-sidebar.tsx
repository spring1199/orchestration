// ============================================================
// Agent Sidebar — agent status panel
// ============================================================

'use client';

import type { AgentHealth } from '@conductor/shared';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface AgentSidebarProps {
  agents: AgentHealth[];
  connected: boolean;
  onSwitchAgent?: (agentId: string) => void;
}

const AGENT_META: Record<string, { icon: string; color: string; gradient: string }> = {
  'claude-code': {
    icon: '🟠',
    color: 'text-orange-400',
    gradient: 'from-orange-500/20 to-orange-600/5',
  },
  'codex-cli': {
    icon: '🟢',
    color: 'text-green-400',
    gradient: 'from-green-500/20 to-green-600/5',
  },
  'gemini-cli': {
    icon: '🔵',
    color: 'text-blue-400',
    gradient: 'from-blue-500/20 to-blue-600/5',
  },
  'antigravity': {
    icon: '🟣',
    color: 'text-purple-400',
    gradient: 'from-purple-500/20 to-purple-600/5',
  },
};

const STATUS_COLORS: Record<string, string> = {
  idle: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  running: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  limit_reached: 'bg-red-500/20 text-red-400 border-red-500/30',
  error: 'bg-red-500/20 text-red-400 border-red-500/30',
  offline: 'bg-zinc-800/50 text-zinc-600 border-zinc-700/30',
};

export function AgentSidebar({ agents, connected, onSwitchAgent }: AgentSidebarProps) {
  return (
    <div className="flex flex-col gap-3">
      {/* Connection Status */}
      <div className="flex items-center gap-2 px-1 mb-1">
        <div className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400 shadow-emerald-400/50 shadow-sm animate-pulse' : 'bg-red-400'}`} />
        <span className="text-xs text-zinc-400">
          {connected ? 'Connected' : 'Disconnected'}
        </span>
      </div>

      {/* Agent Cards */}
      {agents.map((agent) => {
        const meta = AGENT_META[agent.agentId] || { icon: '⚪', color: 'text-zinc-400', gradient: 'from-zinc-500/20 to-zinc-600/5' };
        const statusColor = STATUS_COLORS[agent.status] || STATUS_COLORS.offline;

        return (
          <button
            key={agent.agentId}
            onClick={() => onSwitchAgent?.(agent.agentId)}
            className={`relative group rounded-xl border border-zinc-800/80 bg-gradient-to-br ${meta.gradient} p-3.5 text-left transition-all duration-200 hover:border-zinc-700/80 hover:scale-[1.02] hover:shadow-lg hover:shadow-black/20`}
          >
            {/* Running indicator */}
            {agent.status === 'running' && (
              <div className="absolute top-2 right-2 w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-emerald-400/50 shadow-sm" />
            )}

            <div className="flex items-center gap-2.5 mb-2.5">
              <span className="text-lg">{meta.icon}</span>
              <div className="flex-1 min-w-0">
                <div className={`text-sm font-semibold ${meta.color}`}>
                  {formatAgentName(agent.agentId)}
                </div>
              </div>
              <Badge variant="outline" className={`text-[10px] px-1.5 py-0 h-5 ${statusColor}`}>
                {agent.status.replace('_', ' ')}
              </Badge>
            </div>

            {/* Usage bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] text-zinc-500">
                <span>Usage</span>
                <span className={meta.color}>{agent.usagePercent}%</span>
              </div>
              <Progress
                value={agent.usagePercent}
                className="h-1.5 bg-zinc-800/60"
              />
            </div>

            {/* Time remaining */}
            {agent.estimatedMinutesLeft !== null && agent.status === 'running' && (
              <div className="mt-2 text-[10px] text-zinc-500">
                ~{Math.round(agent.estimatedMinutesLeft)}m remaining
              </div>
            )}
          </button>
        );
      })}

      {/* If no agents connected, show defaults */}
      {agents.length === 0 && (
        <>
          {Object.entries(AGENT_META).map(([id, meta]) => (
            <div
              key={id}
              className={`rounded-xl border border-zinc-800/50 bg-gradient-to-br ${meta.gradient} p-3.5 opacity-50`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-lg">{meta.icon}</span>
                <span className={`text-sm font-medium ${meta.color}`}>
                  {formatAgentName(id)}
                </span>
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-5 bg-zinc-800/50 text-zinc-600 border-zinc-700/30 ml-auto">
                  offline
                </Badge>
              </div>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

function formatAgentName(id: string): string {
  const names: Record<string, string> = {
    'claude-code': 'Claude Code',
    'codex-cli': 'Codex CLI',
    'gemini-cli': 'Gemini CLI',
    'antigravity': 'Antigravity',
  };
  return names[id] || id;
}
