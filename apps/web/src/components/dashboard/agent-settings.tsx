// ============================================================
// Agent Settings Panel — model, effort, output format config
// ============================================================

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { api } from '@/lib/api';

interface AgentConfig {
  model?: string;
  outputFormat?: string;
  effort?: string;
  maxTokens?: number;
  approvalMode?: string;
  customArgs?: string[];
  systemPrompt?: string;
  enabled: boolean;
}

interface AgentSettingsProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const AGENT_META: Record<string, { name: string; icon: string; color: string }> = {
  'claude-code': { name: 'Claude Code', icon: '🟠', color: 'text-orange-400' },
  'codex-cli': { name: 'Codex CLI', icon: '🟢', color: 'text-green-400' },
  'gemini-cli': { name: 'Gemini CLI', icon: '🔵', color: 'text-blue-400' },
};

const MODEL_OPTIONS: Record<string, string[]> = {
  'claude-code': ['claude-sonnet-4-20250514', 'claude-opus-4-20250514', 'claude-3.5-sonnet-20241022'],
  'codex-cli': ['o4-mini', 'o3', 'gpt-4.1'],
  'gemini-cli': ['gemini-2.5-pro', 'gemini-2.5-flash', 'gemini-3.1-pro-preview', 'gemini-3-flash', 'gemini-2.5-flash-lite'],
};

const EFFORT_OPTIONS = ['low', 'medium', 'high', 'max'];
const APPROVAL_OPTIONS: Record<string, string[]> = {
  'claude-code': ['full-auto'],
  'codex-cli': ['full-auto', 'auto-edit', 'suggest'],
  'gemini-cli': ['default', 'auto_edit', 'yolo', 'plan'],
};
const OUTPUT_FORMAT_OPTIONS = ['text', 'json', 'stream-json'];

export function AgentSettings({ open, onOpenChange }: AgentSettingsProps) {
  const [configs, setConfigs] = useState<Record<string, AgentConfig>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [activeAgent, setActiveAgent] = useState<string>('claude-code');

  useEffect(() => {
    if (open) {
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/agents/config`)
        .then(r => r.json())
        .then(setConfigs)
        .catch(console.error);
    }
  }, [open]);

  const updateConfig = useCallback(async (agentId: string, updates: Partial<AgentConfig>) => {
    setConfigs(prev => ({
      ...prev,
      [agentId]: { ...prev[agentId], ...updates },
    }));
  }, []);

  const saveConfig = useCallback(async (agentId: string) => {
    setSaving(agentId);
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/agents/${agentId}/config`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(configs[agentId]),
        }
      );
      const result = await response.json();
      setConfigs(prev => ({ ...prev, [agentId]: result }));
    } catch (err) {
      console.error('Failed to save config:', err);
    } finally {
      setSaving(null);
    }
  }, [configs]);

  const config = configs[activeAgent] || {};

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[640px] bg-zinc-950 border-zinc-800/60 shadow-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-zinc-200 flex items-center gap-2">
            <span>⚙️</span>
            Agent Settings
          </DialogTitle>
        </DialogHeader>

        {/* Agent tabs */}
        <div className="flex gap-1 mb-4">
          {Object.entries(AGENT_META).map(([id, meta]) => (
            <button
              key={id}
              onClick={() => setActiveAgent(id)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                activeAgent === id
                  ? 'bg-zinc-800/80 text-zinc-200 border border-zinc-700/50'
                  : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/30'
              }`}
            >
              <span>{meta.icon}</span>
              {meta.name}
            </button>
          ))}
        </div>

        {/* Config form */}
        <div className="space-y-5">
          {/* Enabled toggle */}
          <div className="flex items-center justify-between">
            <label className="text-sm text-zinc-300">Идэвхтэй</label>
            <button
              onClick={() => updateConfig(activeAgent, { enabled: !config.enabled })}
              className={`w-10 h-5 rounded-full transition-colors relative ${
                config.enabled ? 'bg-emerald-500' : 'bg-zinc-700'
              }`}
            >
              <div className={`absolute w-4 h-4 rounded-full bg-white top-0.5 transition-transform ${
                config.enabled ? 'translate-x-5' : 'translate-x-0.5'
              }`} />
            </button>
          </div>

          {/* Model */}
          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Model
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(MODEL_OPTIONS[activeAgent] || []).map(model => (
                <button
                  key={model}
                  onClick={() => updateConfig(activeAgent, { model })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs transition-all border ${
                    config.model === model
                      ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-300'
                      : 'border-zinc-800/60 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {model}
                </button>
              ))}
            </div>
            <Input
              value={config.model || ''}
              onChange={(e) => updateConfig(activeAgent, { model: e.target.value })}
              placeholder="Custom model name..."
              className="bg-zinc-900/60 border-zinc-800/60 text-zinc-200 text-xs h-8"
            />
          </div>

          {/* Effort */}
          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Thinking Effort
            </label>
            <div className="flex gap-1.5">
              {EFFORT_OPTIONS.map(effort => (
                <button
                  key={effort}
                  onClick={() => updateConfig(activeAgent, { effort })}
                  className={`flex-1 px-3 py-2 rounded-lg text-xs font-medium transition-all border ${
                    config.effort === effort
                      ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                      : 'border-zinc-800/60 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {effort === 'low' && '🐢 '}
                  {effort === 'medium' && '⚡ '}
                  {effort === 'high' && '🔥 '}
                  {effort === 'max' && '💥 '}
                  {effort}
                </button>
              ))}
            </div>
          </div>

          {/* Output Format */}
          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Output Format
            </label>
            <div className="flex gap-1.5">
              {OUTPUT_FORMAT_OPTIONS.map(fmt => (
                <button
                  key={fmt}
                  onClick={() => updateConfig(activeAgent, { outputFormat: fmt })}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-all border ${
                    config.outputFormat === fmt
                      ? 'bg-violet-500/15 border-violet-500/40 text-violet-300'
                      : 'border-zinc-800/60 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          {/* Approval Mode */}
          <div className="space-y-2">
            <label className="text-[11px] uppercase tracking-wider text-zinc-500 font-medium">
              Approval Mode
            </label>
            <div className="flex flex-wrap gap-1.5">
              {(APPROVAL_OPTIONS[activeAgent] || ['default']).map(mode => (
                <button
                  key={mode}
                  onClick={() => updateConfig(activeAgent, { approvalMode: mode })}
                  className={`px-3 py-1.5 rounded-lg text-xs transition-all border ${
                    config.approvalMode === mode
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'border-zinc-800/60 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  {mode === 'yolo' && '🤖 '}
                  {mode === 'full-auto' && '🤖 '}
                  {mode === 'plan' && '📋 '}
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Save button */}
        <div className="flex justify-end gap-2 pt-4 border-t border-zinc-800/40 mt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="bg-zinc-800/40 border-zinc-700/50 text-zinc-400"
          >
            Cancel
          </Button>
          <Button
            onClick={() => saveConfig(activeAgent)}
            disabled={saving !== null}
            className="bg-indigo-600 hover:bg-indigo-500 text-white border-0 shadow-lg shadow-indigo-500/20"
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </span>
            ) : (
              `Save ${AGENT_META[activeAgent]?.name || activeAgent}`
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
