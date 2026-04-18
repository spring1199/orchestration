// ============================================================
// Conductor Dashboard — Main Page (Multi-tab navigation)
// ============================================================

'use client';

import { useState, useEffect, useCallback } from 'react';
import { useWebSocket } from '@/hooks/use-websocket';
import { AgentSidebar } from '@/components/dashboard/agent-sidebar';
import { LiveOutput } from '@/components/dashboard/live-output';
import { TaskControls } from '@/components/dashboard/task-controls';
import { TaskInput } from '@/components/dashboard/task-input';
import { HandoverTimeline } from '@/components/dashboard/handover-timeline';
import { AgentSettings } from '@/components/dashboard/agent-settings';
import { SkillsMarketplace } from '@/components/dashboard/skills-marketplace';
import { OrchestrationDiagram } from '@/components/dashboard/orchestration-diagram';
import { Separator } from '@/components/ui/separator';

type PageTab = 'dashboard' | 'skills' | 'orchestration';

export default function Dashboard() {
  const { connected, tasks, agents, events, sendCommand } = useWebSocket();
  const [taskInputOpen, setTaskInputOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'output' | 'timeline'>('output');
  const [activePage, setActivePage] = useState<PageTab>('dashboard');

  // Get active task
  const activeTask = tasks.find(
    (t) => t.status === 'running' || t.status === 'handover'
  ) || tasks[tasks.length - 1] || null;

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setTaskInputOpen(true);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '.') {
        e.preventDefault();
        if (activeTask) sendCommand({ type: 'pause', taskId: activeTask.id });
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTask, sendCommand]);

  const handlePause = useCallback(() => {
    if (activeTask) sendCommand({ type: 'pause', taskId: activeTask.id });
  }, [activeTask, sendCommand]);
  const handleResume = useCallback(() => {
    if (activeTask) sendCommand({ type: 'resume', taskId: activeTask.id });
  }, [activeTask, sendCommand]);
  const handleSwitch = useCallback((agentId: string) => {
    if (activeTask) sendCommand({ type: 'switch_agent', taskId: activeTask.id, agentId });
  }, [activeTask, sendCommand]);
  const handleRollback = useCallback(() => {
    if (activeTask) sendCommand({ type: 'rollback', taskId: activeTask.id });
  }, [activeTask, sendCommand]);
  const handleAbort = useCallback(() => {
    if (activeTask) sendCommand({ type: 'abort', taskId: activeTask.id });
  }, [activeTask, sendCommand]);

  const NAV_TABS: { id: PageTab; label: string; icon: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'skills', label: 'Skills & Agents', icon: '⚡' },
    { id: 'orchestration', label: 'Orchestration', icon: '🔄' },
  ];

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-zinc-950">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-5 py-3 border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎵</span>
            <h1 className="text-base font-semibold bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Conductor
            </h1>
            <span className="text-[10px] text-zinc-600 ml-1">v0.1</span>
          </div>

          <Separator orientation="vertical" className="h-5 bg-zinc-800" />

          {/* Nav tabs — now functional! */}
          <nav className="flex items-center gap-1">
            {NAV_TABS.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActivePage(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  activePage === tab.id
                    ? 'bg-zinc-800/60 text-zinc-200'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/30'
                }`}
              >
                <span className="mr-1.5">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setTaskInputOpen(true)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 text-white text-xs font-medium transition-all shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 hover:scale-[1.02]"
          >
            <span>+</span> New Task
          </button>
          <button
            onClick={() => setSettingsOpen(true)}
            className="p-2 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/40 transition-all"
          >
            ⚙️
          </button>
        </div>
      </header>

      {/* Page content */}
      {activePage === 'dashboard' && (
        <DashboardContent
          connected={connected}
          tasks={tasks}
          agents={agents}
          events={events}
          activeTask={activeTask}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          onPause={handlePause}
          onResume={handleResume}
          onSwitch={handleSwitch}
          onRollback={handleRollback}
          onAbort={handleAbort}
        />
      )}

      {activePage === 'skills' && <SkillsMarketplace />}
      {activePage === 'orchestration' && <OrchestrationDiagram />}

      {/* Modals */}
      <TaskInput open={taskInputOpen} onOpenChange={setTaskInputOpen} />
      <AgentSettings open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  );
}

/* ===== Dashboard content (extracted) ===== */
function DashboardContent({
  connected, tasks, agents, events, activeTask, activeTab, setActiveTab,
  onPause, onResume, onSwitch, onRollback, onAbort,
}: {
  connected: boolean;
  tasks: any[];
  agents: any[];
  events: any[];
  activeTask: any;
  activeTab: 'output' | 'timeline';
  setActiveTab: (t: 'output' | 'timeline') => void;
  onPause: () => void;
  onResume: () => void;
  onSwitch: (id: string) => void;
  onRollback: () => void;
  onAbort: () => void;
}) {
  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left Sidebar — Agents */}
      <aside className="w-56 border-r border-zinc-800/60 p-3 overflow-y-auto bg-zinc-950/50 shrink-0">
        <div className="mb-3">
          <h2 className="text-[10px] uppercase tracking-wider text-zinc-600 font-medium px-1 mb-2">Agents</h2>
          <AgentSidebar agents={agents} connected={connected} onSwitchAgent={onSwitch} />
        </div>
        <Separator className="my-4 bg-zinc-800/50" />
        <div>
          <h2 className="text-[10px] uppercase tracking-wider text-zinc-600 font-medium px-1 mb-2">Controls</h2>
          <TaskControls
            task={activeTask} agents={agents}
            onPause={onPause} onResume={onResume} onSwitch={onSwitch}
            onRollback={onRollback} onAbort={onAbort}
          />
        </div>
        <Separator className="my-4 bg-zinc-800/50" />
        <div>
          <h2 className="text-[10px] uppercase tracking-wider text-zinc-600 font-medium px-1 mb-2">Shortcuts</h2>
          <div className="space-y-1.5 px-1">
            {[
              { keys: '⌘K', action: 'New Task' },
              { keys: '⌘.', action: 'Pause' },
              { keys: '⇧⌘S', action: 'Switch' },
              { keys: '⌘Z', action: 'Rollback' },
            ].map(({ keys, action }) => (
              <div key={keys} className="flex items-center justify-between text-[10px]">
                <kbd className="px-1.5 py-0.5 rounded bg-zinc-800/60 border border-zinc-700/50 text-zinc-500 font-mono">{keys}</kbd>
                <span className="text-zinc-600">{action}</span>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="flex items-center gap-1 px-4 pt-2.5 pb-0">
          {([
            { id: 'output' as const, label: 'Live Output', icon: '💬' },
            { id: 'timeline' as const, label: 'Handover Timeline', icon: '🔄' },
          ]).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-2 rounded-t-lg text-xs font-medium transition-all border-b-2 ${
                activeTab === tab.id
                  ? 'border-indigo-500 text-zinc-200 bg-zinc-900/50'
                  : 'border-transparent text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <span className="mr-1.5">{tab.icon}</span>{tab.label}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-hidden border-t border-zinc-800/60">
          {activeTab === 'output' ? (
            <LiveOutput events={events} activeTaskId={activeTask?.id} />
          ) : (
            <div className="p-4 overflow-y-auto h-full">
              <HandoverTimeline events={events} />
            </div>
          )}
        </div>
      </main>

      {/* Right Sidebar — Tasks */}
      <aside className="w-64 border-l border-zinc-800/60 p-3 overflow-y-auto bg-zinc-950/50 shrink-0">
        <h2 className="text-[10px] uppercase tracking-wider text-zinc-600 font-medium px-1 mb-3">Task History</h2>
        <div className="space-y-2">
          {tasks.length === 0 ? (
            <p className="text-xs text-zinc-600 px-1">No tasks yet</p>
          ) : (
            tasks.map((task) => (
              <div key={task.id} className={`rounded-lg border p-3 cursor-pointer transition-all hover:scale-[1.01] ${
                activeTask?.id === task.id ? 'border-indigo-500/30 bg-indigo-500/5' : 'border-zinc-800/50 bg-zinc-900/30 hover:border-zinc-700/50'
              }`}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] text-zinc-500 font-mono">{task.id.substring(0, 8)}</span>
                  <StatusDot status={task.status} />
                </div>
                <p className="text-xs text-zinc-300 line-clamp-2">{task.prompt}</p>
                <p className="text-[10px] text-zinc-600 mt-1.5">{new Date(task.createdAt).toLocaleTimeString('en-US', { hour12: false })}</p>
              </div>
            ))
          )}
        </div>
      </aside>
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    pending: 'bg-zinc-400', running: 'bg-emerald-400 animate-pulse', handover: 'bg-blue-400 animate-pulse',
    paused: 'bg-amber-400', completed: 'bg-emerald-400', failed: 'bg-red-400', cancelled: 'bg-zinc-500',
  };
  return <div className={`w-2 h-2 rounded-full ${colors[status] || 'bg-zinc-500'}`} />;
}
