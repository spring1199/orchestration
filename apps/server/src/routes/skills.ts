// ============================================================
// Skills & Orchestration Routes
// ============================================================

import type { FastifyInstance } from 'fastify';
import { randomUUID } from 'crypto';
import type { Skill, OrchestrationFlow, BUILT_IN_SKILLS, DEFAULT_ORCHESTRATION_FLOW } from '@conductor/shared';

// In-memory store
const skills: Skill[] = [];
let orchestrationFlow: OrchestrationFlow | null = null;

// Initialize built-in skills
function initBuiltInSkills() {
  if (skills.length > 0) return;

  const builtIns: Omit<Skill, 'id' | 'createdAt'>[] = [
    { name: 'Frontend Developer', description: 'Use when building complete frontend applications across React, Next.js, and modern web frameworks.', category: 'development', tags: ['development-team', 'react', 'nextjs'], systemPrompt: 'You are a senior frontend developer...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 26590, enabled: true, builtIn: true },
    { name: 'Code Reviewer', description: 'Conduct comprehensive code reviews with security and performance analysis.', category: 'development-tools', tags: ['development-tools', 'code-quality'], systemPrompt: 'You are a senior code reviewer...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 20547, enabled: true, builtIn: true },
    { name: 'Backend Architect', description: 'Backend system architecture and API design specialist.', category: 'development', tags: ['development-team', 'architecture'], systemPrompt: 'You are a senior backend architect...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 16516, enabled: true, builtIn: true },
    { name: 'Fullstack Developer', description: 'Build complete features spanning frontend and backend.', category: 'development', tags: ['development-team', 'fullstack'], systemPrompt: 'You are a senior fullstack developer...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 11681, enabled: true, builtIn: true },
    { name: 'UI UX Designer', description: 'Use proactively when reviewing UI/UX design, evaluating visual elements.', category: 'creative-design', tags: ['ai-specialists', 'design'], systemPrompt: 'You are a senior UI/UX designer...', compatibleAgents: ['claude-code', 'gemini-cli'], downloads: 17361, enabled: true, builtIn: true },
    { name: 'Debugger', description: 'Diagnose and fix bugs with systematic root cause analysis.', category: 'development-tools', tags: ['development-tools', 'debugging'], systemPrompt: 'You are an expert debugger...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 8777, enabled: true, builtIn: true },
    { name: 'Database Architect', description: 'Database architecture and design specialist.', category: 'database', tags: ['database', 'sql'], systemPrompt: 'You are a database architect...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 17703, enabled: true, builtIn: true },
    { name: 'Test Engineer', description: 'Test automation and quality assurance specialist.', category: 'testing', tags: ['development-tools', 'testing'], systemPrompt: 'You are a senior test engineer...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 5445, enabled: true, builtIn: true },
    { name: 'Prompt Engineer', description: 'Design, optimize, test, or evaluate prompts for LLMs.', category: 'ai-specialists', tags: ['ai-specialists', 'prompts'], systemPrompt: 'You are a prompt engineering specialist...', compatibleAgents: ['claude-code', 'gemini-cli'], downloads: 11827, enabled: true, builtIn: true },
    { name: 'DevOps Engineer', description: 'CI/CD, deployment, and infrastructure automation.', category: 'devops', tags: ['devops', 'ci-cd'], systemPrompt: 'You are a DevOps engineer...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 7200, enabled: true, builtIn: true },
    { name: 'Senior Frontend', description: 'Comprehensive frontend development skill for building production apps.', category: 'development', tags: ['development', 'frontend'], systemPrompt: 'You are a comprehensive frontend developer...', compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'], downloads: 11899, enabled: true, builtIn: true },
    { name: 'Skill Creator', description: 'Create new skills, modify and improve existing skills.', category: 'development-tools', tags: ['development-tools', 'meta'], systemPrompt: 'You are a skill creator...', compatibleAgents: ['claude-code', 'gemini-cli'], downloads: 10502, enabled: true, builtIn: true },
  ];

  for (const skill of builtIns) {
    skills.push({ id: randomUUID(), createdAt: new Date().toISOString(), ...skill });
  }
}

function initDefaultFlow() {
  if (orchestrationFlow) return;
  orchestrationFlow = {
    id: randomUUID(),
    name: 'Default Orchestration',
    description: 'Centralized orchestration: Task → Conductor → Agent Workers → Skills',
    nodes: [
      { id: 'task', type: 'task', label: 'Task Input', description: 'User prompt / task definition', x: 400, y: 40 },
      { id: 'master', type: 'master', label: 'Conductor', description: 'Orchestrate, route, handover', x: 400, y: 180 },
      { id: 'agent-claude', type: 'agent', label: 'Claude Code', agentId: 'claude-code', x: 130, y: 350, status: 'idle' },
      { id: 'agent-codex', type: 'agent', label: 'Codex CLI', agentId: 'codex-cli', x: 400, y: 350, status: 'idle' },
      { id: 'agent-gemini', type: 'agent', label: 'Gemini CLI', agentId: 'gemini-cli', x: 670, y: 350, status: 'idle' },
      { id: 'skill-frontend', type: 'skill', label: 'Frontend Dev', skillId: 'frontend-developer', x: 30, y: 520 },
      { id: 'skill-backend', type: 'skill', label: 'Backend Arch', skillId: 'backend-architect', x: 210, y: 520 },
      { id: 'skill-review', type: 'skill', label: 'Code Review', skillId: 'code-reviewer', x: 390, y: 520 },
      { id: 'skill-debug', type: 'skill', label: 'Debugger', skillId: 'debugger', x: 570, y: 520 },
      { id: 'skill-test', type: 'skill', label: 'Test Eng', skillId: 'test-engineer', x: 750, y: 520 },
    ],
    edges: [
      { id: 'e1', from: 'task', to: 'master', type: 'default' },
      { id: 'e2', from: 'master', to: 'agent-claude', type: 'default', animated: true },
      { id: 'e3', from: 'master', to: 'agent-codex', type: 'handover', label: 'handover' },
      { id: 'e4', from: 'master', to: 'agent-gemini', type: 'handover', label: 'handover' },
      { id: 'e5', from: 'agent-claude', to: 'agent-codex', type: 'fallback', label: 'limit→' },
      { id: 'e6', from: 'agent-codex', to: 'agent-gemini', type: 'fallback', label: 'limit→' },
      { id: 'e7', from: 'agent-claude', to: 'skill-frontend' },
      { id: 'e8', from: 'agent-claude', to: 'skill-backend' },
      { id: 'e9', from: 'agent-codex', to: 'skill-review' },
      { id: 'e10', from: 'agent-codex', to: 'skill-debug' },
      { id: 'e11', from: 'agent-gemini', to: 'skill-test' },
    ],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export function registerSkillsRoutes(app: FastifyInstance): void {
  initBuiltInSkills();
  initDefaultFlow();

  // === Skills ===

  app.get<{ Querystring: { category?: string; search?: string } }>('/api/skills', async (request, reply) => {
    let result = [...skills];
    const { category, search } = request.query;
    if (category && category !== 'all') {
      result = result.filter(s => s.category === category);
    }
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(s => s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q) || s.tags.some(t => t.includes(q)));
    }
    return reply.send(result);
  });

  app.post<{ Body: Partial<Skill> }>('/api/skills', async (request, reply) => {
    const skill: Skill = {
      id: randomUUID(),
      name: request.body.name || 'Untitled Skill',
      description: request.body.description || '',
      category: (request.body.category as any) || 'other',
      tags: request.body.tags || [],
      systemPrompt: request.body.systemPrompt || '',
      compatibleAgents: request.body.compatibleAgents || ['claude-code', 'codex-cli', 'gemini-cli'],
      downloads: 0,
      enabled: true,
      builtIn: false,
      createdAt: new Date().toISOString(),
    };
    skills.push(skill);
    return reply.status(201).send(skill);
  });

  app.put<{ Params: { id: string }; Body: Partial<Skill> }>('/api/skills/:id', async (request, reply) => {
    const idx = skills.findIndex(s => s.id === request.params.id);
    if (idx === -1) return reply.status(404).send({ error: 'Skill not found' });
    skills[idx] = { ...skills[idx], ...request.body };
    return reply.send(skills[idx]);
  });

  app.delete<{ Params: { id: string } }>('/api/skills/:id', async (request, reply) => {
    const idx = skills.findIndex(s => s.id === request.params.id);
    if (idx === -1) return reply.status(404).send({ error: 'Skill not found' });
    skills.splice(idx, 1);
    return reply.send({ ok: true });
  });

  // === Orchestration ===

  app.get('/api/orchestration', async (_request, reply) => {
    return reply.send(orchestrationFlow);
  });

  app.put<{ Body: Partial<OrchestrationFlow> }>('/api/orchestration', async (request, reply) => {
    if (orchestrationFlow) {
      orchestrationFlow = { ...orchestrationFlow, ...request.body, updatedAt: new Date().toISOString() };
    }
    return reply.send(orchestrationFlow);
  });
}
