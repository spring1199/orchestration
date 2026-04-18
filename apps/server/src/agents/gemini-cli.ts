// ============================================================
// Gemini CLI Agent Adapter — with model/effort config
// Supports: -m model, -o output-format, --approval-mode
// ============================================================

import { EventEmitter } from 'events';
import { spawn, type ChildProcess } from 'child_process';
import type { AgentAdapter, AgentContext, AgentEvent } from './adapter.js';
import type { AgentId, Capability, AgentHealth, AgentRuntimeConfig } from '@conductor/shared';

export class GeminiCliAdapter extends EventEmitter implements AgentAdapter {
  readonly id: AgentId = 'gemini-cli';
  readonly name = 'Gemini CLI';
  readonly capabilities: Capability[] = ['code_edit', 'bash', 'file_read', 'file_write', 'git', 'web_search', 'reasoning'];

  private config: AgentRuntimeConfig = {
    model: 'gemini-2.5-pro',
    outputFormat: 'stream-json',
    effort: 'high',
    approvalMode: 'yolo',
    enabled: true,
  };

  private process: ChildProcess | null = null;
  private running = false;
  private limitReached = false;
  private startTime: Date | null = null;
  private outputBuffer = '';

  private readonly limitPatterns = [
    /rate limit/i, /quota exceeded/i, /too many requests/i, /429/, /resource exhausted/i, /capacity/i,
  ];

  setConfig(config: AgentRuntimeConfig): void {
    this.config = { ...this.config, ...config };
    console.log(`[Gemini CLI] Config updated:`, this.config);
  }

  getConfig(): AgentRuntimeConfig { return { ...this.config }; }

  async start(context: AgentContext): Promise<string> {
    let fullPrompt = context.prompt;
    if (context.handoverPayload) {
      fullPrompt = `${context.handoverPayload}\n\n---\nContinue the task above.`;
    }

    const args: string[] = [];

    // Model selection
    if (this.config.model) {
      args.push('-m', this.config.model);
    }

    // Output format
    if (this.config.outputFormat) {
      args.push('-o', this.config.outputFormat);
    }

    // Approval mode (yolo = auto-approve all)
    if (this.config.approvalMode) {
      args.push('--approval-mode', this.config.approvalMode);
    }

    // Custom args
    if (this.config.customArgs) {
      args.push(...this.config.customArgs);
    }

    // Non-interactive prompt mode
    args.push('-p', fullPrompt);

    this.process = spawn('gemini', args, {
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
        this.emit('event', { type: 'output', content: `[gemini stderr] ${text}`, timestamp: new Date() } as AgentEvent);
      }
    });
    this.process.on('exit', (code) => { this.running = false; this.emit('event', { type: 'done', content: `Gemini CLI exited (code ${code})`, timestamp: new Date() } as AgentEvent); });
    this.process.on('error', (err) => { this.running = false; this.emit('event', { type: 'error', content: `Failed: ${err.message}`, timestamp: new Date() } as AgentEvent); });

    return String(this.process.pid || 'gemini');
  }

  private handleOutput(rawData: string): void {
    this.outputBuffer += rawData;
    const lines = this.outputBuffer.split('\n');
    this.outputBuffer = lines.pop() || '';
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (this.checkForLimit(trimmed)) { this.limitReached = true; this.emit('event', { type: 'limit_reached', content: trimmed, timestamp: new Date() } as AgentEvent); continue; }

      // Try parse stream-json
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.type === 'tool_call' || parsed.tool) {
          this.emit('event', { type: 'tool_call', content: JSON.stringify(parsed).substring(0, 300), raw: parsed, timestamp: new Date() } as AgentEvent);
        } else {
          const text = parsed.text || parsed.content || parsed.result || trimmed;
          this.emit('event', { type: 'output', content: typeof text === 'string' ? text : JSON.stringify(text), raw: parsed, timestamp: new Date() } as AgentEvent);
        }
      } catch {
        this.emit('event', { type: 'output', content: trimmed, timestamp: new Date() } as AgentEvent);
      }
    }
  }

  private checkForLimit(text: string): boolean { return this.limitPatterns.some(p => p.test(text)); }
  async send(message: string): Promise<void> { if (this.process?.stdin?.writable) this.process.stdin.write(message + '\n'); }
  async health(): Promise<AgentHealth> {
    const minutesActive = this.startTime ? (Date.now() - this.startTime.getTime()) / 60000 : 0;
    return {
      agentId: this.id, status: this.limitReached ? 'limit_reached' : this.running ? 'running' : 'idle',
      usagePercent: Math.min(100, Math.round((minutesActive / 240) * 100)),
      estimatedMinutesLeft: this.limitReached ? 0 : Math.max(0, 240 - minutesActive),
      lastActiveAt: this.startTime?.toISOString() || null, currentSessionId: null,
    };
  }
  async requestStateDump(): Promise<string> { return '{}'; }
  async stop(): Promise<void> { if (this.process) { this.process.kill('SIGTERM'); await new Promise(r => setTimeout(r, 2000)); if (this.running) this.process.kill('SIGKILL'); } this.running = false; }
  kill(): void { if (this.process) { this.process.kill('SIGKILL'); this.running = false; } }
  isRunning(): boolean { return this.running; }
}
