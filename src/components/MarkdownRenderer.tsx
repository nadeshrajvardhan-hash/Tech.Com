import { Fragment, useState, type ReactNode } from 'react';
import { Check, Copy, Play } from 'lucide-react';

interface MarkdownRendererProps {
  content: string;
  onLoadCode?: (code: string, language?: string) => void;
  editorial?: boolean;
  /** When defined, smoothly reveals words 0..visibleWordCount-1 one by one with Optima fade-in */
  visibleWordCount?: number;
}

interface ParsedSegment {
  type: 'text' | 'code';
  content: string;
  language?: string;
}

interface InlineRun {
  type: 'text' | 'bold' | 'code';
  text: string;
}

function parseCodeFences(raw: string): ParsedSegment[] {
  const safeRaw = typeof raw === 'string' ? raw : '';
  const segments: ParsedSegment[] = [];
  const regex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(safeRaw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: safeRaw.slice(lastIndex, match.index),
      });
    }
    segments.push({
      type: 'code',
      language: match[1] || 'text',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < safeRaw.length) {
    segments.push({
      type: 'text',
      content: safeRaw.slice(lastIndex),
    });
  }
  return segments;
}

function parseInlineRuns(line: string): InlineRun[] {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  const runs: InlineRun[] = [];
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      runs.push({ type: 'code', text: part.slice(1, -1) });
    } else if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      runs.push({ type: 'bold', text: part.slice(2, -2) });
    } else {
      runs.push({ type: 'text', text: part });
    }
  }
  return runs;
}

function stripLinePrefix(trimmed: string): string {
  if (trimmed.startsWith('### ')) return trimmed.slice(4);
  if (trimmed.startsWith('## ')) return trimmed.slice(3);
  if (trimmed.startsWith('# ')) return trimmed.slice(2);
  if (/^[-*]\s+/.test(trimmed)) return trimmed.replace(/^[-*]\s+/, '');
  if (/^\d+\.\s+/.test(trimmed)) return trimmed.replace(/^\d+\.\s+/, '');
  return trimmed;
}

/**
 * Returns the exact sequential reveal units (words + atomic inline code + code blocks)
 * matching MarkdownRenderer's visibleWordCount indexing so typing cadence pauses naturally
 * on punctuation and paragraph breaks.
 */
export function getMarkdownRevealUnits(content: string): string[] {
  const segments = parseCodeFences(content);
  const units: string[] = [];

  for (const seg of segments) {
    if (seg.type === 'code') {
      units.push('__CODE_BLOCK__');
      continue;
    }

    const lines = seg.content.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const body = stripLinePrefix(trimmed);
      const runs = parseInlineRuns(body);
      for (const run of runs) {
        if (run.type === 'code') {
          units.push(run.text);
        } else {
          const words = run.text.split(/\s+/).filter(Boolean);
          for (const w of words) {
            units.push(w);
          }
        }
      }
      // Mark end-of-paragraph on the last word of the line so cadence can pause gently
      if (units.length > 0) {
        units[units.length - 1] = `${units[units.length - 1]}\n`;
      }
    }
  }

  return units;
}

export function MarkdownRenderer({
  content,
  onLoadCode,
  editorial = false,
  visibleWordCount,
}: MarkdownRendererProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const segments = parseCodeFences(content);
  const isStreaming = typeof visibleWordCount === 'number';
  const limit = isStreaming ? visibleWordCount : Number.POSITIVE_INFINITY;

  // Sequential unit counter shared across the entire markdown tree
  let unitCursor = 0;

  const handleCopy = (code: string, key: string) => {
    navigator.clipboard.writeText(code).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1600);
  };

  const renderInlineRuns = (lineBody: string, keyPrefix: string): { nodes: ReactNode[]; visible: boolean } => {
    const runs = parseInlineRuns(lineBody);
    const nodes: ReactNode[] = [];
    let anyVisible = false;

    runs.forEach((run, rIdx) => {
      if (run.type === 'code') {
        const idx = unitCursor++;
        if (idx < limit) {
          anyVisible = true;
          nodes.push(
            <code
              key={`${keyPrefix}-c-${rIdx}-${idx}`}
              className={`px-1.5 py-0.5 rounded bg-slate-200/80 dark:bg-white/10 text-emerald-800 dark:text-emerald-300 font-mono text-[0.8em] ${
                isStreaming ? 'optima-word-in' : ''
              }`}
            >
              {run.text}
            </code>
          );
        }
        return;
      }

      // Split into alternating words and whitespace tokens to preserve exact spacing
      const tokens = run.text.split(/(\s+)/);
      const innerNodes: ReactNode[] = [];
      let runHasVisible = false;

      tokens.forEach((tok, tIdx) => {
        if (!tok) return;
        if (/^\s+$/.test(tok)) {
          // Only include whitespace if at least one preceding unit is visible and we haven't passed the limit
          if (unitCursor <= limit && (anyVisible || runHasVisible)) {
            innerNodes.push(<Fragment key={`${keyPrefix}-sp-${rIdx}-${tIdx}`}>{tok}</Fragment>);
          }
          return;
        }
        const idx = unitCursor++;
        if (idx < limit) {
          anyVisible = true;
          runHasVisible = true;
          innerNodes.push(
            isStreaming ? (
              <span key={`${keyPrefix}-w-${rIdx}-${idx}`} className="optima-word-in">
                {tok}
              </span>
            ) : (
              <Fragment key={`${keyPrefix}-w-${rIdx}-${idx}`}>{tok}</Fragment>
            )
          );
        }
      });

      if (runHasVisible) {
        if (run.type === 'bold') {
          nodes.push(
            <strong
              key={`${keyPrefix}-b-${rIdx}`}
              className="font-bold text-slate-950 dark:text-white"
            >
              {innerNodes}
            </strong>
          );
        } else {
          nodes.push(<Fragment key={`${keyPrefix}-t-${rIdx}`}>{innerNodes}</Fragment>);
        }
      }
    });

    return { nodes, visible: anyVisible };
  };

  return (
    <div
      className={
        editorial
          ? 'font-serif space-y-5 text-[17.5px] leading-[1.72] tracking-[-0.005em] text-black dark:text-white'
          : 'space-y-3 text-sm leading-relaxed text-black dark:text-white'
      }
    >
      {segments.map((seg, sIdx) => {
        if (seg.type === 'code') {
          const idx = unitCursor++;
          if (idx >= limit) return null;
          const key = `code-${sIdx}`;
          return (
            <div
              key={key}
              className={`font-sans rounded-xl border border-neutral-200 dark:border-white/15 overflow-hidden bg-[#0A0A0A] my-3 ${
                isStreaming ? 'optima-fade-up' : ''
              }`}
            >
              <div className="px-3.5 py-2 bg-[#141414] border-b border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-slate-400 uppercase tracking-wider text-[11px]">
                  {seg.language || 'code'}
                </span>
                <div className="flex items-center gap-2">
                  {onLoadCode && (
                    <button
                      type="button"
                      onClick={() => onLoadCode(seg.content, seg.language)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-emerald-400 hover:bg-white/[0.06] transition-colors"
                    >
                      <Play className="w-3 h-3" />
                      Try in Editor
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopy(seg.content, key)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-slate-300 hover:bg-white/[0.06] transition-colors"
                  >
                    {copiedKey === key ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
              <pre className="p-4 text-[13px] font-mono text-slate-100 overflow-x-auto leading-relaxed">
                <code>{seg.content}</code>
              </pre>
            </div>
          );
        }

        const lines = seg.content.split('\n');
        const renderedLines: ReactNode[] = [];

        lines.forEach((line, lIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return;

          const keyPrefix = `s${sIdx}-l${lIdx}`;

          if (trimmed.startsWith('### ')) {
            const { nodes, visible } = renderInlineRuns(trimmed.slice(4), keyPrefix);
            if (!visible) return;
            renderedLines.push(
              <h4
                key={lIdx}
                className={
                  editorial
                    ? 'font-serif text-[18px] font-bold text-slate-950 dark:text-white pt-1'
                    : 'font-display text-sm font-bold text-slate-900 dark:text-white pt-2'
                }
              >
                {nodes}
              </h4>
            );
            return;
          }

          if (trimmed.startsWith('## ')) {
            const { nodes, visible } = renderInlineRuns(trimmed.slice(3), keyPrefix);
            if (!visible) return;
            renderedLines.push(
              <h3
                key={lIdx}
                className={
                  editorial
                    ? 'font-serif text-[21px] font-bold text-slate-950 dark:text-white leading-snug'
                    : 'font-display text-base font-bold text-slate-900 dark:text-white pt-2.5 border-b border-slate-200/70 dark:border-slate-800 pb-1'
                }
              >
                {nodes}
              </h3>
            );
            return;
          }

          if (trimmed.startsWith('# ')) {
            const { nodes, visible } = renderInlineRuns(trimmed.slice(2), keyPrefix);
            if (!visible) return;
            renderedLines.push(
              <h2
                key={lIdx}
                className={
                  editorial
                    ? 'font-serif text-[23px] font-bold text-slate-950 dark:text-white leading-snug'
                    : 'font-display text-lg font-bold text-slate-900 dark:text-white pt-2'
                }
              >
                {nodes}
              </h2>
            );
            return;
          }

          if (/^[-*]\s+/.test(trimmed)) {
            const { nodes, visible } = renderInlineRuns(
              trimmed.replace(/^[-*]\s+/, ''),
              keyPrefix
            );
            if (!visible) return;
            renderedLines.push(
              <div key={lIdx} className="flex items-start gap-2.5 pl-1">
                <span className="text-emerald-500 mt-2.5 w-1.5 h-1.5 rounded-full bg-current shrink-0" />
                <span className="flex-1">{nodes}</span>
              </div>
            );
            return;
          }

          if (/^\d+\.\s+/.test(trimmed)) {
            const numMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
            const { nodes, visible } = renderInlineRuns(numMatch?.[2] || trimmed, keyPrefix);
            if (!visible) return;
            renderedLines.push(
              <div key={lIdx} className="flex items-start gap-2.5 pl-0.5">
                <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 mt-1.5 tabular-nums">
                  {numMatch?.[1]}
                </span>
                <span className="flex-1">{nodes}</span>
              </div>
            );
            return;
          }

          const { nodes, visible } = renderInlineRuns(trimmed, keyPrefix);
          if (!visible) return;
          renderedLines.push(<p key={lIdx}>{nodes}</p>);
        });

        if (renderedLines.length === 0) return null;

        return (
          <div key={`txt-${sIdx}`} className={editorial ? 'space-y-4' : 'space-y-1.5'}>
            {renderedLines}
          </div>
        );
      })}
    </div>
  );
}
