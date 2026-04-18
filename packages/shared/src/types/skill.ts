// ============================================================
// Skill Types — reusable agent skills/templates
// ============================================================

export type SkillCategory =
  | 'development'
  | 'development-tools'
  | 'web-development'
  | 'creative-design'
  | 'database'
  | 'ai-specialists'
  | 'programming-languages'
  | 'testing'
  | 'devops'
  | 'other';

export interface Skill {
  id: string;
  name: string;
  description: string;
  category: SkillCategory;
  tags: string[];
  systemPrompt: string;          // the skill's system prompt
  compatibleAgents: string[];    // which agents can use this skill
  downloads?: number;
  enabled: boolean;
  builtIn: boolean;              // true = comes with Conductor
  createdAt: string;
}

export const BUILT_IN_SKILLS: Omit<Skill, 'id' | 'createdAt'>[] = [
  {
    name: 'Frontend Developer',
    description: 'Use when building complete frontend applications across React, Next.js, and modern web frameworks.',
    category: 'development',
    tags: ['development-team', 'react', 'nextjs', 'typescript'],
    systemPrompt: 'You are a senior frontend developer specializing in React, Next.js, TypeScript, and modern CSS. Follow best practices for performance, accessibility, and responsive design.',
    compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'],
    downloads: 26590,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'Code Reviewer',
    description: 'Use this agent when you need to conduct comprehensive code reviews.',
    category: 'development-tools',
    tags: ['development-tools', 'code-quality', 'review'],
    systemPrompt: 'You are a senior code reviewer. Analyze code for bugs, security issues, performance problems, and adherence to best practices. Provide constructive feedback with specific suggestions.',
    compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'],
    downloads: 20547,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'Backend Architect',
    description: 'Backend system architecture and API design specialist.',
    category: 'development',
    tags: ['development-team', 'architecture', 'api'],
    systemPrompt: 'You are a senior backend architect specializing in scalable system design, API architecture, database optimization, and microservices. Use Node.js, Go, or Python as appropriate.',
    compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'],
    downloads: 16516,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'Fullstack Developer',
    description: 'Use this agent when you need to build complete features spanning frontend and backend.',
    category: 'development',
    tags: ['development-team', 'fullstack'],
    systemPrompt: 'You are a senior fullstack developer. Build end-to-end features spanning frontend (React/Next.js) and backend (Node.js/Express/Fastify) with database integration.',
    compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'],
    downloads: 11681,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'UI UX Designer',
    description: 'Use proactively when reviewing UI/UX design, evaluating visual elements.',
    category: 'creative-design',
    tags: ['ai-specialists', 'design', 'ui-ux'],
    systemPrompt: 'You are a senior UI/UX designer. Create beautiful, accessible, and intuitive user interfaces. Follow modern design principles including responsive design, color theory, and typography.',
    compatibleAgents: ['claude-code', 'gemini-cli'],
    downloads: 17361,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'Debugger',
    description: 'Use this agent when you need to diagnose and fix bugs.',
    category: 'development-tools',
    tags: ['development-tools', 'debugging', 'testing'],
    systemPrompt: 'You are an expert debugger. Systematically identify root causes of bugs using logs, stack traces, and code analysis. Provide minimal, targeted fixes.',
    compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'],
    downloads: 8777,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'Database Architect',
    description: 'Database architecture and design specialist.',
    category: 'database',
    tags: ['database', 'sql', 'optimization'],
    systemPrompt: 'You are a database architect specialized in schema design, query optimization, migrations, and data modeling for PostgreSQL, MySQL, and NoSQL databases.',
    compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'],
    downloads: 17703,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'Test Engineer',
    description: 'Test automation and quality assurance specialist.',
    category: 'testing',
    tags: ['development-tools', 'testing', 'qa'],
    systemPrompt: 'You are a senior test engineer. Write comprehensive unit tests, integration tests, and e2e tests. Use Jest, Vitest, Playwright, or Cypress as appropriate.',
    compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'],
    downloads: 5445,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'Prompt Engineer',
    description: 'Use this agent when you need to design, optimize, test, or evaluate prompts.',
    category: 'ai-specialists',
    tags: ['ai-specialists', 'prompts', 'llm'],
    systemPrompt: 'You are a prompt engineering specialist. Design, test, and optimize prompts for various LLM use cases. Apply techniques like chain-of-thought, few-shot learning, and systematic evaluation.',
    compatibleAgents: ['claude-code', 'gemini-cli'],
    downloads: 11827,
    enabled: true,
    builtIn: true,
  },
  {
    name: 'DevOps Engineer',
    description: 'CI/CD, deployment, and infrastructure automation specialist.',
    category: 'devops',
    tags: ['devops', 'ci-cd', 'docker', 'kubernetes'],
    systemPrompt: 'You are a DevOps engineer specializing in CI/CD pipelines, containerization (Docker/K8s), cloud infrastructure (AWS/GCP), and automation.',
    compatibleAgents: ['claude-code', 'codex-cli', 'gemini-cli'],
    downloads: 7200,
    enabled: true,
    builtIn: true,
  },
];
