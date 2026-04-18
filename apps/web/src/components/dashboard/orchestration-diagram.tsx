// ============================================================
// Orchestration Diagram — Visual flow editor
// Centralized: Task → Master → Agents → Skills
// SVG-based node diagram with animated connections
// ============================================================

'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';

interface FlowNode {
  id: string;
  type: 'task' | 'master' | 'agent' | 'skill' | 'tool';
  label: string;
  description?: string;
  x: number;
  y: number;
  agentId?: string;
  skillId?: string;
  status?: string;
}

interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  type?: string;
  animated?: boolean;
}

interface Flow {
  id: string;
  name: string;
  nodes: FlowNode[];
  edges: FlowEdge[];
}

const NODE_COLORS: Record<string, { bg: string; border: string; text: string; glow: string }> = {
  task: { bg: '#18181b', border: '#a855f7', text: '#c084fc', glow: 'rgba(168,85,247,0.15)' },
  master: { bg: '#18181b', border: '#f59e0b', text: '#fbbf24', glow: 'rgba(245,158,11,0.15)' },
  agent: { bg: '#18181b', border: '#10b981', text: '#34d399', glow: 'rgba(16,185,129,0.12)' },
  skill: { bg: '#18181b', border: '#6366f1', text: '#818cf8', glow: 'rgba(99,102,241,0.12)' },
  tool: { bg: '#18181b', border: '#64748b', text: '#94a3b8', glow: 'rgba(100,116,139,0.1)' },
};

const NODE_ICONS: Record<string, string> = {
  task: '📋', master: '🎵', agent: '🤖', skill: '⚡', tool: '🔧',
};

const AGENT_ICONS: Record<string, string> = {
  'claude-code': '🟠', 'codex-cli': '🟢', 'gemini-cli': '🔵',
};

const NODE_WIDTH = 160;
const NODE_HEIGHT = 70;

export function OrchestrationDiagram() {
  const [flow, setFlow] = useState<Flow | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/orchestration`)
      .then(r => r.json())
      .then(setFlow)
      .catch(console.error);
  }, []);

  // Mouse drag handlers
  const handleMouseDown = useCallback((nodeId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const node = flow?.nodes.find(n => n.id === nodeId);
    if (!node) return;
    setDragging(nodeId);
    setDragOffset({ x: e.clientX - node.x, y: e.clientY - node.y });
  }, [flow]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragging || !flow) return;
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    setFlow({
      ...flow,
      nodes: flow.nodes.map(n => n.id === dragging ? { ...n, x: e.clientX - dragOffset.x, y: e.clientY - dragOffset.y } : n),
    });
  }, [dragging, flow, dragOffset]);

  const handleMouseUp = useCallback(() => {
    if (dragging && flow) {
      // Save position to backend
      fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001'}/api/orchestration`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodes: flow.nodes }),
      }).catch(console.error);
    }
    setDragging(null);
  }, [dragging, flow]);

  if (!flow) {
    return <div className="flex items-center justify-center h-full text-zinc-600">Loading orchestration...</div>;
  }

  // Get node position for edge drawing
  const getNodeCenter = (nodeId: string) => {
    const node = flow.nodes.find(n => n.id === nodeId);
    if (!node) return { x: 0, y: 0 };
    return { x: node.x + NODE_WIDTH / 2, y: node.y + NODE_HEIGHT / 2 };
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-6 py-4 border-b border-zinc-800/60 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-200">Orchestration Flow</h2>
          <p className="text-xs text-zinc-500 mt-0.5">{flow.name} — drag nodes to rearrange</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Legend */}
          {Object.entries(NODE_COLORS).map(([type, colors]) => (
            <div key={type} className="flex items-center gap-1 text-[10px]">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: colors.border }} />
              <span className="text-zinc-500 capitalize">{type}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Canvas */}
      <div className="flex-1 relative overflow-auto bg-zinc-950/50"
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* SVG for edges */}
        <svg
          ref={svgRef}
          className="absolute inset-0 w-full h-full pointer-events-none"
          style={{ minWidth: 900, minHeight: 650 }}
        >
          <defs>
            {/* Animated dash for active edges */}
            <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="#4b5563" />
            </marker>
            <marker id="arrowhead-active" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="#10b981" />
            </marker>
            <marker id="arrowhead-handover" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="#f59e0b" />
            </marker>
          </defs>

          {/* Grid dots */}
          {Array.from({ length: 50 }).map((_, i) =>
            Array.from({ length: 30 }).map((_, j) => (
              <circle key={`${i}-${j}`} cx={i * 30 + 15} cy={j * 30 + 15} r={0.5} fill="#27272a" />
            ))
          )}

          {/* Edges */}
          {flow.edges.map(edge => {
            const from = getNodeCenter(edge.from);
            const to = getNodeCenter(edge.to);
            const isHandover = edge.type === 'handover';
            const isFallback = edge.type === 'fallback';
            const isAnimated = edge.animated;
            const strokeColor = isFallback ? '#ef4444' : isHandover ? '#f59e0b' : isAnimated ? '#10b981' : '#3f3f46';
            const markerId = isAnimated ? 'arrowhead-active' : isHandover ? 'arrowhead-handover' : 'arrowhead';

            // Bezier curve
            const dx = to.x - from.x;
            const dy = to.y - from.y;
            const cx1 = from.x + dx * 0.1;
            const cy1 = from.y + dy * 0.5;
            const cx2 = to.x - dx * 0.1;
            const cy2 = to.y - dy * 0.5;

            return (
              <g key={edge.id}>
                <path
                  d={`M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`}
                  stroke={strokeColor}
                  strokeWidth={isFallback ? 1.5 : 2}
                  fill="none"
                  strokeDasharray={isFallback ? '6,4' : isHandover ? '8,4' : 'none'}
                  markerEnd={`url(#${markerId})`}
                  opacity={0.6}
                >
                  {isAnimated && (
                    <animate
                      attributeName="stroke-dashoffset"
                      from="0" to="-20"
                      dur="1s" repeatCount="indefinite"
                    />
                  )}
                </path>
                {isAnimated && (
                  <path
                    d={`M ${from.x} ${from.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${to.x} ${to.y}`}
                    stroke={strokeColor}
                    strokeWidth={2}
                    fill="none"
                    strokeDasharray="4,16"
                    opacity={0.8}
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from="0" to="-20"
                      dur="0.8s" repeatCount="indefinite"
                    />
                  </path>
                )}
                {/* Edge label */}
                {edge.label && (
                  <text
                    x={(from.x + to.x) / 2}
                    y={(from.y + to.y) / 2 - 8}
                    textAnchor="middle"
                    fill={strokeColor}
                    fontSize="9"
                    fontFamily="monospace"
                    opacity={0.7}
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Nodes (HTML overlay) */}
        <div className="absolute inset-0" style={{ minWidth: 900, minHeight: 650 }}>
          {flow.nodes.map(node => {
            const colors = NODE_COLORS[node.type] || NODE_COLORS.tool;
            const isSelected = selectedNode === node.id;
            const icon = node.agentId ? AGENT_ICONS[node.agentId] : NODE_ICONS[node.type];

            return (
              <div
                key={node.id}
                className={`absolute select-none transition-shadow duration-200 ${dragging === node.id ? 'z-50 cursor-grabbing' : 'cursor-grab z-10'}`}
                style={{
                  left: node.x,
                  top: node.y,
                  width: NODE_WIDTH,
                  height: NODE_HEIGHT,
                }}
                onMouseDown={(e) => handleMouseDown(node.id, e)}
                onClick={() => setSelectedNode(isSelected ? null : node.id)}
              >
                <div
                  className={`w-full h-full rounded-xl border-2 flex flex-col items-center justify-center gap-1 transition-all ${
                    isSelected ? 'scale-105' : 'hover:scale-[1.03]'
                  }`}
                  style={{
                    backgroundColor: colors.bg,
                    borderColor: isSelected ? colors.border : `${colors.border}60`,
                    boxShadow: isSelected
                      ? `0 0 20px ${colors.glow}, 0 0 40px ${colors.glow}`
                      : `0 0 10px ${colors.glow}`,
                  }}
                >
                  {/* Type badge */}
                  <span className="text-[8px] uppercase tracking-wider font-medium px-1.5 py-0 rounded-full absolute -top-2 left-3"
                    style={{ color: colors.border, backgroundColor: `${colors.border}15`, border: `1px solid ${colors.border}30` }}
                  >
                    @{node.type}
                  </span>

                  <span className="text-lg">{icon}</span>
                  <span className="text-xs font-semibold" style={{ color: colors.text }}>
                    {node.label}
                  </span>

                  {/* Status dot for agents */}
                  {node.type === 'agent' && (
                    <div className={`absolute top-2 right-2 w-2 h-2 rounded-full ${
                      node.status === 'active' ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-600'
                    }`} />
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected node info panel */}
        {selectedNode && (() => {
          const node = flow.nodes.find(n => n.id === selectedNode);
          if (!node) return null;
          const colors = NODE_COLORS[node.type] || NODE_COLORS.tool;
          return (
            <div className="absolute top-4 right-4 w-64 rounded-xl border bg-zinc-950/95 backdrop-blur-xl p-4 z-50"
              style={{ borderColor: `${colors.border}40` }}
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="text-lg">{node.agentId ? AGENT_ICONS[node.agentId] : NODE_ICONS[node.type]}</span>
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: colors.text }}>{node.label}</h3>
                  <p className="text-[10px] text-zinc-500 capitalize">{node.type}</p>
                </div>
              </div>
              {node.description && (
                <p className="text-xs text-zinc-400 mb-3 leading-relaxed">{node.description}</p>
              )}
              {node.agentId && (
                <div className="text-[10px] text-zinc-500">
                  Agent ID: <code className="text-zinc-400">{node.agentId}</code>
                </div>
              )}
              {node.skillId && (
                <div className="text-[10px] text-zinc-500">
                  Skill: <code className="text-zinc-400">{node.skillId}</code>
                </div>
              )}
              <button
                onClick={() => setSelectedNode(null)}
                className="mt-3 w-full text-[10px] text-zinc-500 hover:text-zinc-300 py-1"
              >
                Close
              </button>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
