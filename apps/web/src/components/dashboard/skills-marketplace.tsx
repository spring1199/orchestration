// ============================================================
// Agents & Skills Marketplace — AI Templates style card grid
// ============================================================

'use client';

import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

interface Skill {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  downloads?: number;
  enabled: boolean;
  builtIn: boolean;
  compatibleAgents: string[];
}

const CATEGORIES = [
  { id: 'all', label: 'All', icon: '📦' },
  { id: 'development', label: 'Development', icon: '💻' },
  { id: 'development-tools', label: 'Dev Tools', icon: '🔧' },
  { id: 'creative-design', label: 'Design', icon: '🎨' },
  { id: 'database', label: 'Database', icon: '🗄️' },
  { id: 'testing', label: 'Testing', icon: '🧪' },
  { id: 'ai-specialists', label: 'AI', icon: '🤖' },
  { id: 'devops', label: 'DevOps', icon: '🚀' },
];

const CATEGORY_COLORS: Record<string, string> = {
  'development': 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
  'development-tools': 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  'creative-design': 'bg-pink-500/10 text-pink-400 border-pink-500/20',
  'database': 'bg-violet-500/10 text-violet-400 border-violet-500/20',
  'testing': 'bg-amber-500/10 text-amber-400 border-amber-500/20',
  'ai-specialists': 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20',
  'devops': 'bg-orange-500/10 text-orange-400 border-orange-500/20',
  'web-development': 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
  'other': 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20',
};

const SKILL_ICONS: Record<string, string> = {
  'Frontend Developer': '⚛️', 'Code Reviewer': '🔍', 'Backend Architect': '🏗️',
  'Fullstack Developer': '🔄', 'UI UX Designer': '🎨', 'Debugger': '🐛',
  'Database Architect': '🗄️', 'Test Engineer': '🧪', 'Prompt Engineer': '✍️',
  'DevOps Engineer': '🚀', 'Senior Frontend': '⭐', 'Skill Creator': '🛠️',
};

export function SkillsMarketplace() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  useEffect(() => {
    const params = new URLSearchParams();
    if (activeCategory !== 'all') params.set('category', activeCategory);
    if (search) params.set('search', search);

    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/skills?${params}`)
      .then(r => r.json())
      .then(setSkills)
      .catch(console.error);
  }, [activeCategory, search]);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-800/60">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-200">Agents & Skills</h2>
            <p className="text-xs text-zinc-500 mt-0.5">{skills.length} components available</p>
          </div>
          <div className="flex items-center gap-2">
            {/* View toggle */}
            <div className="flex rounded-lg border border-zinc-800/60 overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 text-xs ${viewMode === 'grid' ? 'bg-zinc-800 text-zinc-200' : 'text-zinc-500'}`}
              >⊞</button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-1.5 text-xs ${viewMode === 'list' ? 'bg-zinc-800 text-zinc-200' : 'text-zinc-500'}`}
              >☰</button>
            </div>
          </div>
        </div>

        {/* Search + filter */}
        <div className="flex gap-3">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search components..."
            className="bg-zinc-900/60 border-zinc-800/60 text-zinc-200 text-xs h-9 flex-1 max-w-sm"
          />
          <div className="flex gap-1 overflow-x-auto">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  activeCategory === cat.id
                    ? 'bg-zinc-800 text-zinc-200 border border-zinc-700/50'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/30'
                }`}
              >
                <span className="mr-1">{cat.icon}</span>
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto p-6">
        <div className={viewMode === 'grid'
          ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
          : 'space-y-2'
        }>
          {skills.map(skill => (
            <div
              key={skill.id}
              className="group rounded-xl border border-zinc-800/60 bg-zinc-900/30 p-4 hover:border-zinc-700/60 hover:bg-zinc-900/50 transition-all cursor-pointer hover:shadow-lg hover:shadow-black/10 hover:scale-[1.01]"
            >
              <div className="flex items-start gap-3 mb-3">
                {/* Icon */}
                <div className="w-10 h-10 rounded-lg bg-zinc-800/60 flex items-center justify-center text-lg shrink-0">
                  {SKILL_ICONS[skill.name] || '📦'}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-zinc-200 group-hover:text-white transition-colors">
                    {skill.name}
                  </h3>
                  <p className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2 leading-relaxed">
                    {skill.description}
                  </p>
                </div>
              </div>

              {/* Tags + downloads */}
              <div className="flex items-center justify-between">
                <div className="flex gap-1.5 flex-wrap">
                  <Badge variant="outline" className={`text-[9px] px-1.5 py-0 h-5 border ${CATEGORY_COLORS[skill.category] || CATEGORY_COLORS.other}`}>
                    {skill.category.replace('-', ' ')}
                  </Badge>
                </div>
                {skill.downloads && (
                  <span className="text-[10px] text-emerald-500 flex items-center gap-1">
                    ↓ {skill.downloads.toLocaleString()}
                  </span>
                )}
              </div>

              {/* Compatible agents */}
              <div className="mt-2.5 flex gap-1">
                {skill.compatibleAgents?.map(a => (
                  <span key={a} className="text-[9px] px-1.5 py-0.5 rounded-full bg-zinc-800/60 text-zinc-500">
                    {a === 'claude-code' ? '🟠' : a === 'codex-cli' ? '🟢' : '🔵'}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {skills.length === 0 && (
          <div className="text-center py-20 text-zinc-600">
            <p className="text-2xl mb-2">📦</p>
            <p className="text-sm">No skills found</p>
          </div>
        )}
      </div>
    </div>
  );
}
