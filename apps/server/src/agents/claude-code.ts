// ============================================================
// Claude Code Agent Adapter — with model/effort config
// ============================================================

import { EventEmitter } from 'events';
import { spawn, type ChildProcess } from 'child_process';
import type { AgentAdapter, AgentContext, AgentEvent } from './adapter.js';
import type { AgentId, Capability, AgentHealth, AgentRuntimeConfig } from '@conductor/shared';

export class ClaudeCodeAdapter extends EventEmitter implements AgentAdapter {
  readonly id: AgentId = 'claude-code';
  readonly name = 'Claude Code';
  readonly capabilities: Capability[] = ['code_edit', 'bash', 'file_read', 'file_write', 'git', 'reasoning'];

  private config: AgentRuntimeConfig = {
    outputFormat: 'stream-json',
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
    /usage limit reached/i, /rate limit/i, /quota exceeded/i,
    /too many requests/i, /429/, /capacity/i, /try again later/i, /you've reached/i,
  ];

  setConfig(config: AgentRuntimeConfig): void {
    this.config = { ...this.config, ...config };
    console.log(`[Claude Code] Config updated:`, this.config);
  }

  getConfig(): AgentRuntimeConfig { return { ...this.config }; }

  async start(context: AgentContext): Promise<string> {
    let fullPrompt = context.prompt;
    if (context.handoverPayload) {
      fullPrompt = `${context.handoverPayload}\n\n---\nContinue the task above.`;
    }

    // Build CLI args from config
    const args: string[] = ['--print'];

    if (this.config.outputFormat) {
      args.push('--output-format', this.config.outputFormat);
    }
    if (this.config.model) {
      args.push('--model', this.config.model);
    }
    // Claude Code doesn't have --effort but we can pass via system prompt approach
    args.push('--dangerously-skip-permissions');

    // Custom args
    if (this.config.customArgs) {
      args.push(...this.config.customArgs);
    }

    args.push(fullPrompt);

    this.process = spawn('claude', args, {
      cwd: context.workspacePath,
      env: { ...process.env, PATH: `${process.env.HOME}/.local/bin:/opt/homebrew/bin:${process.env.PATH}` },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    this.running = true;
    this.startTime = new Date();
    this.limitReached = false;
    this.outputBuffer = '';

    this.process.stdout?.on('data', (data: Buffer) => this.handleOutput(data.toString()));
    this.process.stderr?.on('data', (data: Buffer) => {
      const text = data.toString();
      if (this.checkForLimit(text)) {
        this.limitReached = true;
        this.emit('event', { type: 'limit_reached', content: text.trim(), timestamp: new Date() } as AgentEvent);
      } else if (text.trim()) {
        this.emit('event', { type: 'output', content: `[stderr] ${text.trim()}`, timestamp: new Date() } as AgentEvent);
      }
    });

    this.process.on('exit', (code) => {
      this.running = false;
      this.emit('event', { type: 'done', content: `Claude Code exited (code ${code})`, timestamp: new Date() } as AgentEvent);
    });

    this.process.on('error', (err) => {
      this.running = false;
      this.emit('event', { type: 'error', content: `Failed: ${err.message}`, timestamp: new Date() } as AgentEvent);
    });

    return String(this.process.pid || 'claude');
  }

  private handleOutput(rawData: string): void {
    this.outputBuffer += rawData;
    const lines = this.outputBuffer.split('\n');
    this.outputBuffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      if (this.checkForLimit(trimmed)) {
        this.limitReached = true;
        this.emit('event', { type: 'limit_reached', content: trimmed, timestamp: new Date() } as AgentEvent);
        continue;
      }
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed.type === 'assistant' && parsed.message) {
          for (const block of (parsed.message.content || [])) {
            if (block.type === 'text') {
              this.emit('event', { type: 'output', content: block.text, raw: parsed, timestamp: new Date() } as AgentEvent);
            } else if (block.type === 'tool_use') {
              this.emit('event', { type: 'tool_call', content: `[${block.name}] ${JSON.stringify(block.input).substring(0, 200)}`, raw: block, timestamp: new Date() } as AgentEvent);
            }
          }
        } else if (parsed.type === 'result') {
          const text = typeof parsed.result === 'string' ? parsed.result :
            (parsed.result?.content || []).filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n');
          if (text) this.emit('event', { type: 'output', content: text, raw: parsed, timestamp: new Date() } as AgentEvent);
        } else {
          this.emit('event', { type: 'output', content: trimmed, raw: parsed, timestamp: new Date() } as AgentEvent);
        }
      } catch {
        this.emit('event', { type: 'output', content: trimmed, timestamp: new Date() } as AgentEvent);
      }
    }
  }

  private checkForLimit(text: string): boolean {
    return this.limitPatterns.some(p => p.test(text));
  }

  async send(message: string): Promise<void> {
    if (this.process?.stdin?.writable) this.process.stdin.write(message + '\n');
  }

  async health(): Promise<AgentHealth> {
    const minutesActive = this.startTime ? (Date.now() - this.startTime.getTime()) / 60000 : 0;
    const estimatedLimit = 300;
    return {
      agentId: this.id, status: this.limitReached ? 'limit_reached' : this.running ? 'running' : 'idle',
      usagePercent: Math.min(100, Math.round((minutesActive / estimatedLimit) * 100)),
      estimatedMinutesLeft: this.limitReached ? 0 : Math.max(0, estimatedLimit - minutesActive),
      lastActiveAt: this.startTime?.toISOString() || null, currentSessionId: null,
    };
  }

  async requestStateDump(): Promise<string> { return '{}'; }
  async stop(): Promise<void> {
    if (this.process) { this.process.kill('SIGTERM'); await new Promise(r => setTimeout(r, 2000)); if (this.running) this.process.kill('SIGKILL'); }
    this.running = false;
  }
  kill(): void { if (this.process) { this.process.kill('SIGKILL'); this.running = false; } }
  isRunning(): boolean { return this.running; }
}
