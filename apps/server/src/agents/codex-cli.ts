// ============================================================
// Codex CLI Agent Adapter — with model/effort config
// ============================================================

import { EventEmitter } from 'events';
import { spawn, type ChildProcess } from 'child_process';
import type { AgentAdapter, AgentContext, AgentEvent } from './adapter.js';
import type { AgentId, Capability, AgentHealth, AgentRuntimeConfig } from '@conductor/shared';

export class CodexCliAdapter extends EventEmitter implements AgentAdapter {
  readonly id: AgentId = 'codex-cli';
  readonly name = 'Codex CLI';
  readonly capabilities: Capability[] = ['code_edit', 'bash', 'file_read', 'file_write', 'git'];

  private config: AgentRuntimeConfig = {
    effort: 'high',
    approvalMode: 'full-auto',
    enabled: true,
  };

  private process: ChildProcess | null = null;
  private running = false;
  private limitReached = false;
  private startTime: Date | null = null;
  private outputBuffer = '';

  private readonly limitPatterns = [
    /quota exceeded/i, /rate limit/i, /too many requests/i, /429/, /insufficient_quota/i, /billing/i,
  ];

  setConfig(config: AgentRuntimeConfig): void {
    this.config = { ...this.config, ...config };
    console.log(`[Codex CLI] Config updated:`, this.config);
  }

  getConfig(): AgentRuntimeConfig { return { ...this.config }; }

  async start(context: AgentContext): Promise<string> {
    let fullPrompt = context.prompt;
    if (context.handoverPayload) {
      fullPrompt = `${context.handoverPayload}\n\n---\nContinue the task above.`;
    }

    const args: string[] = [];

    // Approval mode
    const approval = this.config.approvalMode || 'full-auto';
    args.push('--approval-mode', approval);

    // Model
    if (this.config.model) {
      args.push('--model', this.config.model);
    }

    args.push('--quiet');

    // Custom args
    if (this.config.customArgs) {
      args.push(...this.config.customArgs);
    }

    args.push(fullPrompt);

    this.process = spawn('codex', args, {
      cwd: context.workspacePath,
      env: { ...process.env, PATH: `/opt/homebrew/bin:${process.env.HOME}/.local/bin:${process.env.PATH}` },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    this.running = true;
    this.startTime = new Date();
    this.limitReached = false;

    this.process.stdout?.on('data', (data: Buffer) => this.handleOutput(data.toString()));
    this.process.stderr?.on('data', (data: Buffer) => {
      const text = data.toString().trim();
      if (this.checkForLimit(text)) {
        this.limitReached = true;
        this.emit('event', { type: 'limit_reached', content: text, timestamp: new Date() } as AgentEvent);
      } else if (text) {
        this.emit('event', { type: 'output', content: `[codex stderr] ${text}`, timestamp: new Date() } as AgentEvent);
      }
    });
    this.process.on('exit', (code) => { this.running = false; this.emit('event', { type: 'done', content: `Codex exited (code ${code})`, timestamp: new Date() } as AgentEvent); });
    this.process.on('error', (err) => { this.running = false; this.emit('event', { type: 'error', content: `Failed: ${err.message}`, timestamp: new Date() } as AgentEvent); });

    return String(this.process.pid || 'codex');
  }

  private handleOutput(rawData: string): void {
    this.outputBuffer += rawData;
    const lines = this.outputBuffer.split('\n');
    this.outputBuffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (this.checkForLimit(trimmed)) { this.limitReached = true; this.emit('event', { type: 'limit_reached', content: trimmed, timestamp: new Date() } as AgentEvent); continue; }
      this.emit('event', { type: 'output', content: trimmed, timestamp: new Date() } as AgentEvent);
    }
  }

  private checkForLimit(text: string): boolean { return this.limitPatterns.some(p => p.test(text)); }
  async send(message: string): Promise<void> { if (this.process?.stdin?.writable) this.process.stdin.write(message + '\n'); }
  async health(): Promise<AgentHealth> {
    const minutesActive = this.startTime ? (Date.now() - this.startTime.getTime()) / 60000 : 0;
    return {
      agentId: this.id, status: this.limitReached ? 'limit_reached' : this.running ? 'running' : 'idle',
      usagePercent: Math.min(100, Math.round((minutesActive / 180) * 100)),
      estimatedMinutesLeft: this.limitReached ? 0 : Math.max(0, 180 - minutesActive),
      lastActiveAt: this.startTime?.toISOString() || null, currentSessionId: null,
    };
  }
  async requestStateDump(): Promise<string> { return '{}'; }
  async stop(): Promise<void> { if (this.process) { this.process.kill('SIGTERM'); await new Promise(r => setTimeout(r, 2000)); if (this.running) this.process.kill('SIGKILL'); } this.running = false; }
  kill(): void { if (this.process) { this.process.kill('SIGKILL'); this.running = false; } }
  isRunning(): boolean { return this.running; }
}
