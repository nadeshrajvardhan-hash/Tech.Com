import { getDb, queryOne } from './db.ts';

export type VisualArchetype =
  | 'intro_flow'
  | 'variables_memory'
  | 'strings_slicing'
  | 'collections'
  | 'control_flow'
  | 'functions'
  | 'oop'
  | 'dsa'
  | 'data_ml_db';

interface TopicSvgInput {
  topicId: string;
  topicTitle: string;
  subtopicTitle: string | null;
  chapterTitle: string;
  courseTitle: string;
  summary: string;
  description: string;
  code: string;
  archetype: VisualArchetype;
}

function escapeXml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function truncate(text: string, maxLen: number): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, Math.max(1, maxLen - 1)).trimEnd()}…`;
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w.length > maxChars ? `${w.slice(0, maxChars - 1)}…` : w;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function extractCodeLines(code: string, maxLines = 9): string[] {
  const rawLines = code
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.replace(/\t/g, '    '));
  const nonEmpty = rawLines.filter((l) => l.trim().length > 0);
  const picked = (nonEmpty.length > 0 ? nonEmpty : ['print("Hello, World!")']).slice(0, maxLines);
  return picked.map((l) => (l.length > 52 ? `${l.slice(0, 51)}…` : l));
}

function extractExecutableStatements(code: string): string[] {
  const lines = code
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#') && !l.startsWith('//') && !l.startsWith('--'));
  if (lines.length > 0) return lines.slice(0, 4);
  const fallback = code
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  return fallback.slice(0, 4);
}

function extractInlineCommentOutput(code: string): string | null {
  const lines = code.split('\n');
  for (const line of lines) {
    const m = line.match(/(?:#|\/\/|--)\s*(?:Output:\s*|->\s*)?(.+)$/i);
    if (m && m[1]) {
      const hint = m[1].trim();
      if (hint.length > 0 && hint.length <= 44 && !/^(your first|wrong|illegal|run in)/i.test(hint)) {
        return hint;
      }
    }
  }
  const printMatch = code.match(/(?:print|println)\s*\(\s*["']([^"']{1,36})["']\s*\)/);
  if (printMatch?.[1]) return printMatch[1];
  return null;
}

function extractKeyPoints(summary: string, description: string): string[] {
  const source = `${summary} ${description}`.replace(/\s+/g, ' ').trim();
  const sentences = source
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 16);
  const unique: string[] = [];
  for (const s of sentences) {
    const key = s.toLowerCase().slice(0, 32);
    if (!unique.some((u) => u.toLowerCase().slice(0, 32) === key)) {
      unique.push(s);
    }
    if (unique.length >= 3) break;
  }
  if (unique.length === 0) {
    unique.push('Inspect how each statement runs step by step.');
  }
  return unique;
}

export function detectVisualArchetype(
  chapterTitle: string,
  topicTitle: string,
  description: string
): VisualArchetype {
  const blob = `${chapterTitle} ${topicTitle} ${description}`.toLowerCase();

  if (
    chapterTitle.toLowerCase().includes('sql') ||
    topicTitle.toLowerCase().includes('sql') ||
    topicTitle.toLowerCase().includes('join') ||
    topicTitle.toLowerCase().includes('select') ||
    topicTitle.toLowerCase().includes('create table')
  ) {
    return 'data_ml_db';
  }
  if (
    blob.includes('dsa') ||
    blob.includes('stack') ||
    blob.includes('queue') ||
    blob.includes('linked list') ||
    blob.includes('hash table') ||
    blob.includes('binary tree') ||
    blob.includes('avl tree') ||
    blob.includes('binary search') ||
    blob.includes('linear search') ||
    blob.includes('bubble, selection') ||
    blob.includes('quick, counting') ||
    blob.includes('graphs')
  ) {
    return 'dsa';
  }
  if (
    blob.includes('object-oriented') ||
    blob.includes('classes and objects') ||
    blob.includes('__init__') ||
    blob.includes('self parameter') ||
    blob.includes('class properties') ||
    blob.includes('class methods') ||
    blob.includes('magic (dunder)') ||
    blob.includes('inheritance') ||
    blob.includes('polymorphism') ||
    blob.includes('encapsulation') ||
    blob.includes('inner classes') ||
    blob.includes('dataclass')
  ) {
    return 'oop';
  }
  if (
    blob.includes('strings') ||
    blob.includes('slicing') ||
    blob.includes('escape characters') ||
    blob.includes('string formatting') ||
    blob.includes('string methods')
  ) {
    return 'strings_slicing';
  }
  if (
    blob.includes('collections') ||
    blob.includes('lists') ||
    blob.includes('tuples') ||
    blob.includes('sets') ||
    blob.includes('frozenset') ||
    blob.includes('dictionaries') ||
    blob.includes('dictionary') ||
    blob.includes('python arrays')
  ) {
    return 'collections';
  }
  if (
    blob.includes('control flow') ||
    blob.includes('booleans') ||
    blob.includes('operators') ||
    blob.includes('if, elif') ||
    blob.includes('shorthand if') ||
    blob.includes('python match') ||
    blob.includes('while loops') ||
    blob.includes('for loops') ||
    blob.includes('python range') ||
    blob.includes('precedence')
  ) {
    return 'control_flow';
  }
  if (
    blob.includes('functions') ||
    blob.includes('arguments') ||
    blob.includes('*args') ||
    blob.includes('python scope') ||
    blob.includes('decorators') ||
    blob.includes('lambda') ||
    blob.includes('recursion') ||
    blob.includes('generators')
  ) {
    return 'functions';
  }
  if (
    blob.includes('variables') ||
    blob.includes('data types') ||
    blob.includes('python numbers') ||
    blob.includes('casting') ||
    blob.includes('python none')
  ) {
    return 'variables_memory';
  }
  if (
    blob.includes('getting started') ||
    blob.includes('python home') ||
    blob.includes('get started') ||
    blob.includes('python syntax') ||
    blob.includes('python statements') ||
    blob.includes('python output') ||
    blob.includes('print numbers') ||
    blob.includes('python comments')
  ) {
    return 'intro_flow';
  }
  return 'data_ml_db';
}

function renderCodeCard(code: string, x: number, y: number, w: number, h: number, label: string): string {
  const lines = extractCodeLines(code, Math.max(4, Math.floor((h - 68) / 26)));
  const renderedLines = lines
    .map((line, idx) => {
      const ly = y + 66 + idx * 26;
      const trimmed = line.trim();
      const isComment =
        trimmed.startsWith('#') || trimmed.startsWith('//') || trimmed.startsWith('--') || trimmed.startsWith('/*');
      const color = isComment
        ? '#7DD3FC'
        : /^\s*(?:def|class|struct|enum|template|typename|namespace|using|include|#include|<!DOCTYPE|<[a-zA-Z0-9-]+|<\/|@media|@keyframes|@import|display|grid|flex|color|background|if|elif|else|for|while|do|switch|case|return|import|from|with|try|except|catch|finally|match|public|private|protected|static|void|final|interface|abstract|virtual|override|cout|cin|int|double|string|vector|map|set|SELECT|FROM|WHERE|JOIN|INNER|LEFT|RIGHT|FULL|GROUP|HAVING|ORDER|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|ALTER|DROP|UNION)\b/i.test(
            line
          )
        ? '#34D399'
        : '#F8FAFC';
      return `<text x="${x + 22}" y="${ly}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" font-size="15.5" fill="${color}" xml:space="preserve">${escapeXml(line)}</text>`;
    })
    .join('\n');

  return `
    <g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="#131E38" stroke="#24355C" stroke-width="1.5" />
      <circle cx="${x + 22}" cy="${y + 22}" r="5.5" fill="#F87171" />
      <circle cx="${x + 40}" cy="${y + 22}" r="5.5" fill="#FBBF24" />
      <circle cx="${x + 58}" cy="${y + 22}" r="5.5" fill="#34D399" />
      <text x="${x + 80}" y="${y + 27}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="12" font-weight="700" letter-spacing="1.2" fill="#94A3B8">${escapeXml(label.toUpperCase())}</text>
      <line x1="${x + 16}" y1="${y + 40}" x2="${x + w - 16}" y2="${y + 40}" stroke="#1E2F54" stroke-width="1" />
      ${renderedLines}
    </g>
  `;
}

function renderTakeawayCards(points: string[], x: number, y: number, w: number): string {
  return points
    .slice(0, 2)
    .map((pt, idx) => {
      const cy = y + idx * 82;
      const wrapped = wrapLines(pt, 54, 2);
      return `
        <g>
          <rect x="${x}" y="${cy}" width="${w}" height="70" rx="12" fill="#FFFFFF" stroke="#E2D9C8" stroke-width="1.5" />
          <rect x="${x}" y="${cy}" width="6" height="70" rx="3" fill="${idx === 0 ? '#059669' : '#3B5B84'}" />
          <text x="${x + 22}" y="${cy + 28}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="14.5" font-weight="600" fill="#162344">${escapeXml(wrapped[0] || '')}</text>
          ${wrapped[1] ? `<text x="${x + 22}" y="${cy + 50}" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="14" fill="#475569">${escapeXml(wrapped[1])}</text>` : ''}
        </g>
      `;
    })
    .join('\n');
}

function renderIntroFlowDiagram(input: TopicSvgInput): string {
  const steps = extractExecutableStatements(input.code);
  const outputHint = extractInlineCommentOutput(input.code) || 'Executed cleanly in order';
  const points = extractKeyPoints(input.summary, input.description);

  const stepNodes = steps.slice(0, 3).map((stmt, idx) => {
    const sy = 196 + idx * 102;
    return `
      <g>
        <rect x="64" y="${sy}" width="510" height="66" rx="14" fill="#FFFFFF" stroke="#162344" stroke-width="2" />
        <rect x="76" y="${sy + 14}" width="38" height="38" rx="10" fill="#059669" />
        <text x="95" y="${sy + 39}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="800" fill="#FFFFFF">${idx + 1}</text>
        <text x="130" y="${sy + 39}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="16" font-weight="600" fill="#162344">${escapeXml(truncate(stmt, 40))}</text>
        <line x1="319" y1="${sy + 66}" x2="319" y2="${sy + 96}" stroke="#059669" stroke-width="3" marker-end="url(#arrowEmerald)" />
      </g>
    `;
  });

  const outY = 196 + Math.min(steps.length, 3) * 102;

  return `
    <g>
      <rect x="44" y="144" width="550" height="532" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="176" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="1.4" fill="#3B5B84">STEP-BY-STEP INTERPRETER FLOW</text>
      ${stepNodes.join('\n')}
      <rect x="114" y="${Math.min(outY, 520)}" width="410" height="82" rx="14" fill="#059669" />
      <text x="319" y="${Math.min(outY, 520) + 30}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1.4" fill="#D1FAE5">OUTPUT / RESULT</text>
      <text x="319" y="${Math.min(outY, 520) + 58}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="17" font-weight="700" fill="#FFFFFF">${escapeXml(truncate(outputHint, 36))}</text>

      ${renderCodeCard(input.code, 622, 144, 614, 344, 'Working Code Example')}
      ${renderTakeawayCards(points, 622, 510, 614)}
    </g>
  `;
}

function renderVariablesMemoryDiagram(input: TopicSvgInput): string {
  const pairs: Array<{ name: string; val: string; typeName: string }> = [];
  const lines = extractExecutableStatements(input.code);
  for (const line of lines) {
    const m = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([^#;]+)/);
    if (m) {
      const name = m[1];
      const val = m[2].trim();
      let typeName = 'object';
      if (/^["']/.test(val)) typeName = 'str';
      else if (/^(True|False)$/.test(val)) typeName = 'bool';
      else if (/^None$/.test(val)) typeName = 'NoneType';
      else if (/^\[/.test(val)) typeName = 'list';
      else if (/^\(/.test(val)) typeName = 'tuple';
      else if (/^\{/.test(val)) typeName = val.includes(':') ? 'dict' : 'set';
      else if (/^-?\d+\.\d+/.test(val)) typeName = 'float';
      else if (/^-?\d+j/.test(val) || /\+\d+j/.test(val)) typeName = 'complex';
      else if (/^-?\d+$/.test(val)) typeName = 'int';
      pairs.push({ name, val: truncate(val, 22), typeName });
    }
    if (pairs.length >= 4) break;
  }
  if (pairs.length === 0) {
    pairs.push(
      { name: 'x', val: '5', typeName: 'int' },
      { name: 'name', val: '"Python"', typeName: 'str' },
      { name: 'ratio', val: '3.14', typeName: 'float' }
    );
  }

  const rows = pairs
    .map((p, idx) => {
      const ry = 204 + idx * 112;
      return `
        <g>
          <rect x="68" y="${ry}" width="150" height="72" rx="14" fill="#059669" />
          <text x="143" y="${ry + 28}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="1" fill="#D1FAE5">NAME</text>
          <text x="143" y="${ry + 53}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="18" font-weight="800" fill="#FFFFFF">${escapeXml(truncate(p.name, 12))}</text>

          <line x1="218" y1="${ry + 36}" x2="294" y2="${ry + 36}" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />
          <text x="256" y="${ry + 25}" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#475569">ref</text>

          <rect x="304" y="${ry}" width="268" height="72" rx="14" fill="#3B5B84" />
          <text x="322" y="${ry + 26}" font-family="system-ui, sans-serif" font-size="11" font-weight="700" letter-spacing="1" fill="#CBD5E1">TYPE: ${escapeXml(p.typeName)}</text>
          <text x="322" y="${ry + 53}" font-family="ui-monospace, Menlo, monospace" font-size="17" font-weight="700" fill="#FFFFFF">${escapeXml(p.val)}</text>
        </g>
      `;
    })
    .join('\n');

  const points = extractKeyPoints(input.summary, input.description);
  return `
    <g>
      <rect x="44" y="144" width="550" height="532" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="178" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="1.4" fill="#3B5B84">NAME → HEAP OBJECT BINDING</text>
      ${rows}
      ${renderCodeCard(input.code, 622, 144, 614, 344, 'Code in This Lesson')}
      ${renderTakeawayCards(points, 622, 510, 614)}
    </g>
  `;
}

function renderStringsSlicingDiagram(input: TopicSvgInput): string {
  const strMatch = input.code.match(/["']([A-Za-z0-9 ,!._-]{4,14})["']/);
  const sample = (strMatch?.[1] || 'Python!').trim().slice(0, 10) || 'PYTHON';
  const chars = Array.from(sample);
  const tileW = Math.min(86, Math.floor(1100 / Math.max(chars.length, 1)) - 10);
  const totalW = chars.length * (tileW + 10) - 10;
  const startX = Math.round((1280 - totalW) / 2);

  const tiles = chars
    .map((ch, idx) => {
      const tx = startX + idx * (tileW + 10);
      const negIdx = idx - chars.length;
      const inSlice = idx >= 1 && idx <= Math.min(3, chars.length - 1);
      return `
        <g>
          <text x="${tx + tileW / 2}" y="196" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="16" font-weight="800" fill="#162344">${idx}</text>
          <rect x="${tx}" y="208" width="${tileW}" height="74" rx="12" fill="${inSlice ? '#059669' : '#3B5B84'}" stroke="#162344" stroke-width="2" />
          <text x="${tx + tileW / 2}" y="255" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="28" font-weight="800" fill="#FFFFFF">${escapeXml(ch === ' ' ? '␣' : ch)}</text>
          <text x="${tx + tileW / 2}" y="308" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="15" font-weight="700" fill="#059669">${negIdx}</text>
        </g>
      `;
    })
    .join('\n');

  const points = extractKeyPoints(input.summary, input.description);
  const slicePreview = sample.slice(1, Math.min(4, sample.length));

  return `
    <g>
      <rect x="44" y="144" width="1192" height="194" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="172" font-family="system-ui, sans-serif" font-size="13" font-weight="800" letter-spacing="1.4" fill="#3B5B84">CHARACTER INDEXING · POSITIVE (TOP) &amp; NEGATIVE (BOTTOM) · s[1:4] → "${escapeXml(slicePreview)}"</text>
      ${tiles}
      ${renderCodeCard(input.code, 44, 360, 620, 316, 'String Operations in This Lesson')}
      ${renderTakeawayCards(points, 688, 360, 548)}
      <rect x="688" y="544" width="548" height="132" rx="16" fill="#FFFFFF" stroke="#E2D9C8" stroke-width="1.5" />
      <text x="714" y="576" font-family="system-ui, sans-serif" font-size="13" font-weight="800" letter-spacing="1.2" fill="#059669">IMMUTABILITY RULE</text>
      <text x="714" y="608" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="#162344">Strings never change in place — every slice or method</text>
      <text x="714" y="634" font-family="system-ui, sans-serif" font-size="15" fill="#475569">returns a brand new string object in memory.</text>
    </g>
  `;
}

function renderCollectionsDiagram(input: TopicSvgInput): string {
  const lower = `${input.topicTitle} ${input.description}`.toLowerCase();
  const isDict = lower.includes('dict');
  const isSet = lower.includes('set') || lower.includes('frozenset');
  const isTuple = lower.includes('tuple');

  const badgeText = isDict
    ? 'DICTIONARY {key: value} · ORDERED · FAST O(1) LOOKUP'
    : isSet
    ? 'SET { } · UNORDERED · UNIQUE ITEMS ONLY'
    : isTuple
    ? 'TUPLE ( ) · ORDERED · IMMUTABLE'
    : 'LIST [ ] · ORDERED · MUTABLE · ALLOWS DUPLICATES';

  let diagramContent = '';
  if (isDict) {
    const kvMatches = Array.from(input.code.matchAll(/["']([^"']{1,14})["']\s*:\s*([^,}\n]{1,18})/g)).slice(0, 4);
    const items =
      kvMatches.length > 0
        ? kvMatches.map((m) => ({ k: m[1], v: m[2].trim() }))
        : [
            { k: 'brand', v: '"Ford"' },
            { k: 'model', v: '"Mustang"' },
            { k: 'year', v: '1964' },
          ];
    diagramContent = items
      .map((item, idx) => {
        const ry = 216 + idx * 102;
        return `
          <rect x="74" y="${ry}" width="180" height="68" rx="12" fill="#162344" />
          <text x="164" y="${ry + 41}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="17" font-weight="700" fill="#FFFFFF">"${escapeXml(truncate(item.k, 12))}"</text>
          <line x1="254" y1="${ry + 34}" x2="322" y2="${ry + 34}" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />
          <rect x="332" y="${ry}" width="224" height="68" rx="12" fill="#FFFFFF" stroke="#059669" stroke-width="2" />
          <text x="444" y="${ry + 41}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="17" font-weight="700" fill="#162344">${escapeXml(truncate(item.v, 18))}</text>
        `;
      })
      .join('\n');
  } else {
    const elemMatches = Array.from(input.code.matchAll(/["']([^"']{1,12})["']/g))
      .map((m) => m[1])
      .slice(0, 4);
    const elems = elemMatches.length >= 2 ? elemMatches : ['apple', 'banana', 'cherry', 'mango'];
    diagramContent = elems
      .map((el, idx) => {
        const ry = 216 + idx * 102;
        return `
          <rect x="74" y="${ry}" width="84" height="68" rx="12" fill="${isTuple ? '#3B5B84' : '#059669'}" />
          <text x="116" y="${ry + 41}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="18" font-weight="800" fill="#FFFFFF">${isSet ? '●' : `[${idx}]`}</text>
          <rect x="174" y="${ry}" width="382" height="68" rx="12" fill="#FFFFFF" stroke="#162344" stroke-width="2" />
          <text x="198" y="${ry + 41}" font-family="ui-monospace, Menlo, monospace" font-size="18" font-weight="700" fill="#162344">"${escapeXml(truncate(el, 22))}"</text>
          ${isSet ? '' : `<text x="536" y="${ry + 41}" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="14" fill="#64748B">-${elems.length - idx}</text>`}
        `;
      })
      .join('\n');
  }

  const points = extractKeyPoints(input.summary, input.description);
  return `
    <g>
      <rect x="44" y="144" width="550" height="532" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="178" font-family="system-ui, sans-serif" font-size="13" font-weight="800" letter-spacing="1.2" fill="#3B5B84">${escapeXml(badgeText)}</text>
      ${diagramContent}
      ${renderCodeCard(input.code, 622, 144, 614, 344, 'Collection Pattern')}
      ${renderTakeawayCards(points, 622, 510, 614)}
    </g>
  `;
}

function renderControlFlowDiagram(input: TopicSvgInput): string {
  const lower = `${input.topicTitle} ${input.description}`.toLowerCase();
  const isLoop = lower.includes('loop') || lower.includes('while') || lower.includes('for ') || lower.includes('range');
  const condLine =
    extractExecutableStatements(input.code).find((l) => /^(if|elif|while|for|match)\b/.test(l)) ||
    (isLoop ? 'for item in sequence:' : 'if condition:');

  const leftDiagram = isLoop
    ? `
      <rect x="148" y="210" width="340" height="66" rx="14" fill="#162344" />
      <text x="318" y="250" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="17" font-weight="700" fill="#FFFFFF">${escapeXml(truncate(condLine, 28))}</text>
      <line x1="318" y1="276" x2="318" y2="334" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />
      <rect x="138" y="344" width="360" height="84" rx="14" fill="#059669" />
      <text x="318" y="380" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" letter-spacing="1.2" fill="#D1FAE5">REPEAT LOOP BODY</text>
      <text x="318" y="408" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="16" font-weight="700" fill="#FFFFFF">run indented block each step</text>
      <path d="M 138 386 C 68 386, 68 242, 138 242" fill="none" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />
      <text x="72" y="320" font-family="system-ui, sans-serif" font-size="12" font-weight="800" fill="#059669">next</text>
      <line x1="318" y1="428" x2="318" y2="510" stroke="#3B5B84" stroke-width="3" marker-end="url(#arrowSlate)" />
      <rect x="168" y="520" width="300" height="72" rx="14" fill="#FFFFFF" stroke="#3B5B84" stroke-width="2" />
      <text x="318" y="553" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#3B5B84">LOOP FINISHED / BREAK</text>
      <text x="318" y="576" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#475569">Continue after the loop</text>
    `
    : `
      <polygon points="318,200 492,280 318,360 144,280" fill="#FFFFFF" stroke="#162344" stroke-width="2.5" />
      <text x="318" y="274" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1.2" fill="#3B5B84">EVALUATE CONDITION</text>
      <text x="318" y="298" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="15.5" font-weight="700" fill="#162344">${escapeXml(truncate(condLine, 24))}</text>

      <line x1="210" y1="322" x2="178" y2="424" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />
      <text x="150" y="382" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#059669">True</text>
      <rect x="74" y="436" width="212" height="106" rx="14" fill="#059669" />
      <text x="180" y="476" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">Run True Branch</text>
      <text x="180" y="504" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#D1FAE5">Executes indented block</text>

      <line x1="426" y1="322" x2="458" y2="424" stroke="#3B5B84" stroke-width="3.5" marker-end="url(#arrowSlate)" />
      <text x="466" y="382" font-family="system-ui, sans-serif" font-size="13" font-weight="800" fill="#3B5B84">False</text>
      <rect x="350" y="436" width="212" height="106" rx="14" fill="#3B5B84" />
      <text x="456" y="476" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#FFFFFF">Check elif / else</text>
      <text x="456" y="504" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#E2E8F0">Fallback path executes</text>
    `;

  const points = extractKeyPoints(input.summary, input.description);
  return `
    <g>
      <rect x="44" y="144" width="550" height="532" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="178" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="1.4" fill="#3B5B84">${isLoop ? 'ITERATION CYCLE' : 'DECISION FLOWCHART'}</text>
      ${leftDiagram}
      ${renderCodeCard(input.code, 622, 144, 614, 344, 'Control Flow Code')}
      ${renderTakeawayCards(points, 622, 510, 614)}
    </g>
  `;
}

function renderFunctionsDiagram(input: TopicSvgInput): string {
  const defMatch = input.code.match(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(([^)]*)\)/);
  const fnName = defMatch?.[1] || 'my_function';
  const fnParams = truncate(defMatch?.[2] || 'args', 26);
  const points = extractKeyPoints(input.summary, input.description);

  return `
    <g>
      <rect x="44" y="144" width="550" height="532" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="178" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="1.4" fill="#3B5B84">CALL STACK &amp; FUNCTION PIPELINE</text>

      <rect x="114" y="210" width="410" height="78" rx="14" fill="#FFFFFF" stroke="#162344" stroke-width="2" />
      <text x="319" y="239" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1.2" fill="#3B5B84">1. ARGUMENTS PASSED IN</text>
      <text x="319" y="266" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="17" font-weight="700" fill="#162344">${escapeXml(fnName)}(${escapeXml(fnParams)})</text>

      <line x1="319" y1="288" x2="319" y2="342" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />

      <rect x="94" y="352" width="450" height="120" rx="16" fill="#3B5B84" />
      <text x="319" y="384" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1.2" fill="#CBD5E1">2. LOCAL STACK FRAME</text>
      <text x="319" y="416" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="18" font-weight="800" fill="#FFFFFF">def ${escapeXml(fnName)}(${escapeXml(truncate(fnParams, 20))}):</text>
      <text x="319" y="446" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#E2E8F0">Local variables isolated · LEGB scope resolution</text>

      <line x1="319" y1="472" x2="319" y2="526" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />

      <rect x="114" y="536" width="410" height="84" rx="14" fill="#059669" />
      <text x="319" y="568" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1.2" fill="#D1FAE5">3. RETURN / YIELD RESULT</text>
      <text x="319" y="596" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="16.5" font-weight="700" fill="#FFFFFF">Computed value returned to caller</text>

      ${renderCodeCard(input.code, 622, 144, 614, 344, 'Function Implementation')}
      ${renderTakeawayCards(points, 622, 510, 614)}
    </g>
  `;
}

function renderOopDiagram(input: TopicSvgInput): string {
  const classMatches = Array.from(input.code.matchAll(/class\s+([A-Za-z_][A-Za-z0-9_]*)(?:\(([^)]*)\))?/g));
  const parentClass = classMatches[0]?.[1] || 'Person';
  const childClass = classMatches[1]?.[1] || null;
  const methodMatches = Array.from(input.code.matchAll(/def\s+([a-zA-Z_][a-zA-Z0-9_]*)\s*\(/g))
    .map((m) => `${m[1]}()`)
    .slice(0, 3);
  const methods = methodMatches.length > 0 ? methodMatches : ['__init__(self)', 'describe(self)'];
  const points = extractKeyPoints(input.summary, input.description);

  return `
    <g>
      <rect x="44" y="144" width="550" height="532" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="178" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="1.4" fill="#3B5B84">CLASS BLUEPRINT &amp; OBJECT INSTANCES</text>

      <rect x="94" y="206" width="450" height="156" rx="16" fill="#3B5B84" stroke="#162344" stroke-width="2" />
      <text x="120" y="238" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1.2" fill="#CBD5E1">CLASS BLUEPRINT</text>
      <text x="120" y="272" font-family="ui-monospace, Menlo, monospace" font-size="22" font-weight="800" fill="#FFFFFF">class ${escapeXml(parentClass)}:</text>
      <line x1="118" y1="288" x2="520" y2="288" stroke="#6483A8" stroke-width="1.5" />
      <text x="120" y="320" font-family="ui-monospace, Menlo, monospace" font-size="15.5" fill="#E2E8F0">Methods: ${escapeXml(methods.join(' · '))}</text>
      <text x="120" y="346" font-family="system-ui, sans-serif" font-size="13.5" fill="#CBD5E1">Defines shared attributes &amp; behaviors via self</text>

      <line x1="210" y1="362" x2="180" y2="452" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />
      <line x1="428" y1="362" x2="458" y2="452" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />

      <rect x="74" y="464" width="224" height="148" rx="14" fill="#FFFFFF" stroke="#059669" stroke-width="2.5" />
      <text x="186" y="498" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1" fill="#059669">${childClass ? 'SUBCLASS' : 'INSTANCE 1'}</text>
      <text x="186" y="534" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="18" font-weight="800" fill="#162344">${escapeXml(childClass || `obj1 = ${parentClass}()`)}</text>
      <text x="186" y="568" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#475569">${childClass ? `Inherits ${escapeXml(parentClass)}` : 'Own instance state'}</text>

      <rect x="338" y="464" width="224" height="148" rx="14" fill="#FFFFFF" stroke="#162344" stroke-width="2" />
      <text x="450" y="498" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1" fill="#3B5B84">INSTANCE 2</text>
      <text x="450" y="534" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="18" font-weight="800" fill="#162344">obj2 = ${escapeXml(childClass || parentClass)}()</text>
      <text x="450" y="568" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#475569">Independent memory</text>

      ${renderCodeCard(input.code, 622, 144, 614, 344, 'OOP Code Example')}
      ${renderTakeawayCards(points, 622, 510, 614)}
    </g>
  `;
}

function renderDsaDiagram(input: TopicSvgInput): string {
  const lower = `${input.topicTitle} ${input.description}`.toLowerCase();
  const points = extractKeyPoints(input.summary, input.description);

  let visualBody = '';
  if (lower.includes('tree') || lower.includes('avl')) {
    visualBody = `
      <line x1="319" y1="258" x2="210" y2="368" stroke="#059669" stroke-width="3.5" />
      <line x1="319" y1="258" x2="428" y2="368" stroke="#059669" stroke-width="3.5" />
      <line x1="210" y1="368" x2="144" y2="478" stroke="#3B5B84" stroke-width="3" />
      <line x1="210" y1="368" x2="268" y2="478" stroke="#3B5B84" stroke-width="3" />
      <line x1="428" y1="368" x2="372" y2="478" stroke="#3B5B84" stroke-width="3" />
      <line x1="428" y1="368" x2="492" y2="478" stroke="#3B5B84" stroke-width="3" />
      ${[
        { x: 319, y: 258, v: '13', fill: '#059669' },
        { x: 210, y: 368, v: '7', fill: '#3B5B84' },
        { x: 428, y: 368, v: '15', fill: '#3B5B84' },
        { x: 144, y: 478, v: '3', fill: '#162344' },
        { x: 268, y: 478, v: '8', fill: '#162344' },
        { x: 372, y: 478, v: '14', fill: '#162344' },
        { x: 492, y: 478, v: '19', fill: '#162344' },
      ]
        .map(
          (n) => `
          <circle cx="${n.x}" cy="${n.y}" r="32" fill="${n.fill}" />
          <text x="${n.x}" y="${n.y + 7}" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="20" font-weight="800" fill="#FFFFFF">${n.v}</text>
        `
        )
        .join('\n')}
      <text x="319" y="576" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#162344">Left Subtree &lt; Root &lt; Right Subtree · O(log n) Balanced</text>
    `;
  } else if (lower.includes('linked list')) {
    visualBody = `
      ${[
        { x: 68, v: '1', next: '●' },
        { x: 238, v: '3', next: '●' },
        { x: 408, v: '5', next: 'None' },
      ]
        .map(
          (n, idx) => `
          <rect x="${n.x}" y="328" width="74" height="74" rx="10" fill="#059669" />
          <text x="${n.x + 37}" y="373" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="22" font-weight="800" fill="#FFFFFF">${n.v}</text>
          <rect x="${n.x + 74}" y="328" width="66" height="74" rx="10" fill="#FFFFFF" stroke="#162344" stroke-width="2" />
          <text x="${n.x + 107}" y="371" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="15" font-weight="700" fill="#162344">${n.next}</text>
          ${idx < 2 ? `<line x1="${n.x + 140}" y1="365" x2="${n.x + 162}" y2="365" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />` : ''}
        `
        )
        .join('\n')}
      <text x="319" y="486" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#162344">Each Node stores data + pointer to the next Node</text>
    `;
  } else {
    const vals = ['12', '25', '34', '64', '90'];
    visualBody = `
      <text x="319" y="250" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#475569">DATA ELEMENTS &amp; STEPWISE OPERATIONS</text>
      ${vals
        .map((v, i) => {
          const bx = 84 + i * 96;
          return `
            <rect x="${bx}" y="294" width="80" height="84" rx="12" fill="${i === 2 ? '#059669' : '#3B5B84'}" />
            <text x="${bx + 40}" y="344" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="22" font-weight="800" fill="#FFFFFF">${v}</text>
            <text x="${bx + 40}" y="406" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="14" font-weight="700" fill="#162344">[${i}]</text>
          `;
        })
        .join('\n')}
      <rect x="114" y="468" width="410" height="92" rx="14" fill="#FFFFFF" stroke="#059669" stroke-width="2" />
      <text x="319" y="505" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="800" fill="#059669">COMPLEXITY &amp; ORDERING</text>
      <text x="319" y="534" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" fill="#475569">Compare, partition, or traverse with predictable Big-O bounds</text>
    `;
  }

  return `
    <g>
      <rect x="44" y="144" width="550" height="532" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="178" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="1.4" fill="#3B5B84">DATA STRUCTURE &amp; ALGORITHM TRACE</text>
      ${visualBody}
      ${renderCodeCard(input.code, 622, 144, 614, 344, 'Data Structure Example')}
      ${renderTakeawayCards(points, 622, 510, 614)}
    </g>
  `;
}

function renderDataMlDbDiagram(input: TopicSvgInput): string {
  const lower = `${input.courseTitle} ${input.chapterTitle} ${input.topicTitle}`.toLowerCase();
  const stages =
    lower.includes('sql') || lower.includes('database') || lower.includes('sqlite') || lower.includes('mysql') || lower.includes('mongo')
      ? [
          { k: '1. TABLES & KEYS', v: 'Read rows via Primary / Foreign Keys', fill: '#162344' },
          { k: '2. FILTER, JOIN & GROUP', v: truncate(input.topicTitle, 32), fill: '#3B5B84' },
          { k: '3. RESULT SET', v: 'Ordered, verified relational rows', fill: '#059669' },
        ]
      : lower.includes('machine learning') || lower.includes('regression') || lower.includes('tree') || lower.includes('cluster')
      ? [
          { k: '1. PREPARE DATA', v: 'Clean, scale & split Train / Test', fill: '#162344' },
          { k: '2. FIT MODEL', v: 'Learn parameters from training set', fill: '#3B5B84' },
          { k: '3. PREDICT & SCORE', v: 'Evaluate accuracy / R² on unseen data', fill: '#059669' },
        ]
      : lower.includes('file') || lower.includes('i/o stream')
      ? [
          { k: '1. OPEN STREAM', v: 'Acquire file handle or buffered stream', fill: '#162344' },
          { k: '2. READ / WRITE', v: 'Process bytes or lines sequentially', fill: '#3B5B84' },
          { k: '3. AUTO-CLOSE', v: 'Flush and release system resources safely', fill: '#059669' },
        ]
      : lower.includes('matplotlib') || lower.includes('numpy') || lower.includes('pandas') || lower.includes('scipy')
      ? [
          { k: '1. LOAD STRUCTURE', v: 'ndarray / DataFrame / Series', fill: '#162344' },
          { k: '2. VECTORIZED OP', v: 'Fast C-level math, group & filter', fill: '#3B5B84' },
          { k: '3. VISUALIZE / EXPORT', v: 'Plot charts or export CSV / metrics', fill: '#059669' },
        ]
      : [
          { k: '1. SETUP & SYNTAX', v: truncate(input.chapterTitle, 32), fill: '#162344' },
          { k: '2. APPLY PATTERN', v: truncate(input.topicTitle, 32), fill: '#3B5B84' },
          { k: '3. VERIFIED OUTPUT', v: 'Deterministic code execution', fill: '#059669' },
        ];

  const nodes = stages
    .map((s, idx) => {
      const sy = 210 + idx * 144;
      return `
        <rect x="84" y="${sy}" width="470" height="96" rx="15" fill="${s.fill}" />
        <text x="110" y="${sy + 36}" font-family="system-ui, sans-serif" font-size="12" font-weight="800" letter-spacing="1.4" fill="#CBD5E1">${escapeXml(s.k)}</text>
        <text x="110" y="${sy + 68}" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#FFFFFF">${escapeXml(s.v)}</text>
        ${idx < stages.length - 1 ? `<line x1="319" y1="${sy + 96}" x2="319" y2="${sy + 134}" stroke="#059669" stroke-width="3.5" marker-end="url(#arrowEmerald)" />` : ''}
      `;
    })
    .join('\n');

  const points = extractKeyPoints(input.summary, input.description);
  return `
    <g>
      <rect x="44" y="144" width="550" height="532" rx="18" fill="#F3EDE0" stroke="#E5DBC7" stroke-width="1.5" />
      <text x="68" y="178" font-family="system-ui, sans-serif" font-size="14" font-weight="800" letter-spacing="1.4" fill="#3B5B84">CONCEPT ARCHITECTURE</text>
      ${nodes}
      ${renderCodeCard(input.code, 622, 144, 614, 344, 'Working Example')}
      ${renderTakeawayCards(points, 622, 510, 614)}
    </g>
  `;
}

export function renderTopicVisualSvgMarkup(input: TopicSvgInput): string {
  const headline = (input.subtopicTitle ? `${input.topicTitle} · ${input.subtopicTitle}` : input.topicTitle).toUpperCase();
  const subtitle = truncate(input.summary || input.description || input.courseTitle, 118);

  let body = '';
  switch (input.archetype) {
    case 'variables_memory':
      body = renderVariablesMemoryDiagram(input);
      break;
    case 'strings_slicing':
      body = renderStringsSlicingDiagram(input);
      break;
    case 'collections':
      body = renderCollectionsDiagram(input);
      break;
    case 'control_flow':
      body = renderControlFlowDiagram(input);
      break;
    case 'functions':
      body = renderFunctionsDiagram(input);
      break;
    case 'oop':
      body = renderOopDiagram(input);
      break;
    case 'dsa':
      body = renderDsaDiagram(input);
      break;
    case 'data_ml_db':
      body = renderDataMlDbDiagram(input);
      break;
    case 'intro_flow':
    default:
      body = renderIntroFlowDiagram(input);
      break;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720" role="img" aria-label="${escapeXml(headline)}">
  <defs>
    <marker id="arrowEmerald" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
    </marker>
    <marker id="arrowSlate" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#3B5B84" />
    </marker>
  </defs>

  <rect width="1280" height="720" rx="24" fill="#FAF7F0" />
  <rect x="12" y="12" width="1256" height="696" rx="18" fill="none" stroke="#E8DFCE" stroke-width="1.5" />

  <text x="48" y="50" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="13" font-weight="800" letter-spacing="1.8" fill="#059669">${escapeXml(truncate(input.chapterTitle, 64).toUpperCase())}</text>
  <text x="48" y="92" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="34" font-weight="900" fill="#162344">${escapeXml(truncate(headline, 54))}</text>
  <text x="48" y="122" font-family="system-ui, -apple-system, Segoe UI, sans-serif" font-size="15.5" fill="#475569">${escapeXml(subtitle)}</text>

  ${body}
</svg>`;
}

export async function generateTopicVisualSvg(
  topicIdOrSlug: string,
  subtopicId?: string | null
): Promise<string | null> {
  const db = await getDb();
  const row = queryOne<Record<string, unknown>>(
    db,
    `SELECT t.*, c.title AS course_title, ch.title AS chapter_title
     FROM topics t
     JOIN chapters ch ON ch.id = t.chapter_id
     JOIN courses c ON c.id = ch.course_id
     WHERE t.id = ? OR t.slug = ?`,
    [topicIdOrSlug, topicIdOrSlug]
  );

  if (!row) return null;

  const topicId = String(row.id);
  const topicTitle = String(row.title);
  const chapterTitle = String(row.chapter_title || 'Lesson');
  const courseTitle = String(row.course_title || 'Course');
  let summary = String(row.summary || '');
  let description = String(row.description || '');
  let subtopicTitle: string | null = null;
  let code = '';

  try {
    const parsedCode = row.code_example_json ? JSON.parse(String(row.code_example_json)) : null;
    if (parsedCode?.code) code = String(parsedCode.code);
  } catch {
    // ignore malformed json
  }

  if (subtopicId) {
    const sub = queryOne<Record<string, unknown>>(
      db,
      `SELECT * FROM subtopics WHERE id = ? AND topic_id = ?`,
      [subtopicId, topicId]
    );
    if (sub) {
      subtopicTitle = String(sub.title);
      if (sub.summary) summary = String(sub.summary);
      if (sub.content_markdown) description = String(sub.content_markdown).slice(0, 400);
      try {
        const examples = sub.code_examples_json ? JSON.parse(String(sub.code_examples_json)) : [];
        if (examples[0]?.code) code = String(examples[0].code);
      } catch {
        // ignore
      }
    }
  }

  if (!code) {
    code = `# ${topicTitle}\nprint("Exploring ${topicTitle.replace(/"/g, "'")}")`;
  }

  const archetype = detectVisualArchetype(chapterTitle, subtopicTitle || topicTitle, `${summary} ${description}`);
  return renderTopicVisualSvgMarkup({
    topicId,
    topicTitle,
    subtopicTitle,
    chapterTitle,
    courseTitle,
    summary,
    description,
    code,
    archetype,
  });
}
