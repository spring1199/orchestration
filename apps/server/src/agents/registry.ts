// ============================================================
// Agent Registry — manages all agent adapters with config
// ============================================================

import type { AgentAdapter } from './adapter.js';
import type { AgentId, AgentHealth, AgentRuntimeConfig, DEFAULT_AGENT_CONFIGS } from '@conductor/shared';
import { ClaudeCodeAdapter } from './claude-code.js';
import { CodexCliAdapter } from './codex-cli.js';
import { GeminiCliAdapter } from './gemini-cli.js';

export class AgentRegistry {
  private adapters = new Map<AgentId, AgentAdapter>();

  constructor() {
    this.register(new ClaudeCodeAdapter());
    this.register(new CodexCliAdapter());
    this.register(new GeminiCliAdapter());
  }

  register(adapter: AgentAdapter): void {
    this.adapters.set(adapter.id, adapter);
    console.log(`[AgentRegistry] Registered: ${adapter.name} (${adapter.id})`);
  }

  get(id: AgentId): AgentAdapter | undefined {
    return this.adapters.get(id);
  }

  getAll(): AgentAdapter[] {
    return Array.from(this.adapters.values());
  }

  getAllIds(): AgentId[] {
    return Array.from(this.adapters.keys());
  }

  async getAllHealth(): Promise<AgentHealth[]> {
    return Promise.all(this.getAll().map(a => a.health()));
  }

  /** Get all configs */
  getAllConfigs(): Record<string, AgentRuntimeConfig> {
    const configs: Record<string, AgentRuntimeConfig> = {};
    for (const adapter of this.getAll()) {
      configs[adapter.id] = adapter.getConfig();
    }
    return configs;
  }

  /** Update config for a specific agent */
  updateConfig(agentId: AgentId, config: Partial<AgentRuntimeConfig>): AgentRuntimeConfig | null {
    const adapter = this.adapters.get(agentId);
    if (!adapter) return null;
    adapter.setConfig({ ...adapter.getConfig(), ...config });
    return adapter.getConfig();
  }

  /** Round-robin with limit awareness */
  async getNextAvailable(excludeIds: AgentId[] = []): Promise<AgentAdapter | null> {
    const agents = this.getAll().filter(a => {
      if (excludeIds.includes(a.id)) return false;
      if (!a.getConfig().enabled) return false;
      return true;
    });
    for (const agent of agents) {
      const health = await agent.health();
      if (health.status !== 'limit_reached' && health.status !== 'error' && health.status !== 'offline') {
        return agent;
      }
    }
    return null;
  }
}
