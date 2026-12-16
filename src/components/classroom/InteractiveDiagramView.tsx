import { useEffect, useState } from 'react';
import { Code2, MessageSquare } from 'lucide-react';
import type { DiagramNode, InteractiveDiagramConfig } from '../../lib/api';

interface InteractiveDiagramViewProps {
  diagram: InteractiveDiagramConfig;
  onAskTeacherAboutNode: (node: DiagramNode, diagramTitle: string) => void;
  onTryCodeInLab: (code: string) => void;
}

export function InteractiveDiagramView({
  diagram,
  onAskTeacherAboutNode,
  onTryCodeInLab,
}: InteractiveDiagramViewProps) {
  const [selectedId, setSelectedId] = useState<string>(diagram.nodes[0]?.id || '');

  useEffect(() => {
    setSelectedId(diagram.nodes[0]?.id || '');
  }, [diagram.id]);

  const selectedNode =
    diagram.nodes.find((n) => n.id === selectedId) || diagram.nodes[0] || null;

  const nodeById = new Map(diagram.nodes.map((n) => [n.id, n]));

  const toneStyle = (tone: DiagramNode['tone'], isSelected: boolean) => {
    if (isSelected) {
      return {
        fill: '#991B1B',
        stroke: '#7F1D1D',
        text: '#ffffff',
        sub: '#fecaca',
      };
    }
    switch (tone) {
      case 'primary':
        return { fill: '#fef2f2', stroke: '#b91c1c', text: '#000000', sub: '#991b1b' };
      case 'secondary':
        return { fill: '#111111', stroke: '#262626', text: '#ffffff', sub: '#fca5a5' };
      case 'accent':
        return { fill: '#fff5f5', stroke: '#dc2626', text: '#000000', sub: '#b91c1c' };
      default:
        return { fill: '#ffffff', stroke: '#525252', text: '#000000', sub: '#404040' };
    }
  };

  return (
    <div className="h-full overflow-y-auto p-6 space-y-6">
      <div>
        <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
          Interactive {diagram.diagramType} Diagram · Click any element to inspect
        </p>
        <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
          {diagram.title}
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{diagram.description}</p>
      </div>

      {/* Interactive SVG Canvas */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 overflow-x-auto">
        <svg
          viewBox={`0 0 ${diagram.viewBoxWidth} ${diagram.viewBoxHeight}`}
          className="w-full min-w-[620px] h-auto select-none"
          role="img"
          aria-label={diagram.title}
        >
          <defs>
            <marker
              id="kestrel-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#525252" />
            </marker>
            <marker
              id="kestrel-arrow-active"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#B91C1C" />
            </marker>
          </defs>

          {/* Subtle Blueprint Grid */}
          <pattern id="kestrel-grid" width="24" height="24" patternUnits="userSpaceOnUse">
            <path
              d="M 24 0 L 0 0 0 24"
              fill="none"
              stroke="rgba(148,163,184,0.14)"
              strokeWidth="1"
            />
          </pattern>
          <rect width="100%" height="100%" fill="url(#kestrel-grid)" rx="8" />

          {/* Connecting Flow Edges */}
          {diagram.edges.map((edge, idx) => {
            const from = nodeById.get(edge.from);
            const to = nodeById.get(edge.to);
            if (!from || !to) return null;
            const x1 = from.x + from.width;
            const y1 = from.y + from.height / 2;
            const x2 = to.x;
            const y2 = to.y + to.height / 2;
            const midX = (x1 + x2) / 2;
            const midY = (y1 + y2) / 2;
            const isConnected = edge.from === selectedId || edge.to === selectedId;
            return (
              <g key={idx}>
                <path
                  d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2 - 4} ${y2}`}
                  fill="none"
                  stroke={isConnected ? '#B91C1C' : '#737373'}
                  strokeWidth={isConnected ? 2.5 : 1.75}
                  strokeDasharray={edge.dashed ? '5 4' : undefined}
                  markerEnd={isConnected ? 'url(#kestrel-arrow-active)' : 'url(#kestrel-arrow)'}
                />
                {edge.label && (
                  <text
                    x={midX}
                    y={midY - 8}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight={isConnected ? '600' : '500'}
                    fill={isConnected ? '#B91C1C' : '#525252'}
                  >
                    {edge.label}
                  </text>
                )}
              </g>
            );
          })}

          {/* Interactive Clickable Nodes */}
          {diagram.nodes.map((node) => {
            const isSelected = node.id === selectedId;
            const colors = toneStyle(node.tone, isSelected);
            return (
              <g
                key={node.id}
                onClick={() => setSelectedId(node.id)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedId(node.id);
                  }
                }}
              >
                <rect
                  x={node.x}
                  y={node.y}
                  width={node.width}
                  height={node.height}
                  rx="10"
                  fill={colors.fill}
                  stroke={colors.stroke}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                />
                <text
                  x={node.x + node.width / 2}
                  y={node.y + 34}
                  textAnchor="middle"
                  fontSize="12.5"
                  fontWeight="700"
                  fill={colors.text}
                >
                  {node.label}
                </text>
                {node.subtitle && (
                  <text
                    x={node.x + node.width / 2}
                    y={node.y + 56}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                    fill={colors.sub}
                  >
                    {node.subtitle}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Element Inspector */}
      {selectedNode && (
        <div className="p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
                {selectedNode.role}
              </p>
              <h4 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {selectedNode.label}
              </h4>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onAskTeacherAboutNode(selectedNode, diagram.title)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-emerald-600 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Ask AI Teacher
              </button>
              {selectedNode.codeRef && (
                <button
                  type="button"
                  onClick={() => onTryCodeInLab(selectedNode.codeRef!)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-800 text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Run in Lab
                </button>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {selectedNode.details}
          </p>

          {selectedNode.codeRef && (
            <pre className="p-3 rounded-lg bg-slate-950 text-emerald-300 font-mono text-xs overflow-x-auto">
              {selectedNode.codeRef}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
