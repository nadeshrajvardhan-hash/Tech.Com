import { useRef, useState } from 'react';
import Editor from '@monaco-editor/react';
import {
  ArrowDown,
  ArrowUp,
  Code2,
  Download,
  FileCode2,
  FileText,
  FolderOpen,
  History,
  Loader2,
  MessageSquare,
  Play,
  PlayCircle,
  Plus,
  RotateCcw,
  Save,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  NotebookCell,
  NotebookFileEntry,
  NotebookLanguage,
  NotebookRecord,
  RuntimeCapability,
} from '../../lib/api';
import { MarkdownRenderer } from '../MarkdownRenderer';
import { useApp } from '../../context/AppContext';

interface CodeLabNotebookViewProps {
  notebook: NotebookRecord | null;
  runtimes: RuntimeCapability[];
  files: NotebookFileEntry[];
  loadingNotebook: boolean;
  runningCellId: string | null;
  runningAll: boolean;
  saving: boolean;
  highlightedCellIndex: number | null;
  activeCellId: string | null;
  onSelectActiveCell: (cellId: string) => void;
  onChangeCells: (cells: NotebookCell[]) => void;
  onChangeLanguage: (lang: NotebookLanguage) => void;
  onRunCell: (cell: NotebookCell) => void;
  onRunAll: () => void;
  onStopExecution: () => void;
  onRestartRuntime: () => void;
  onSaveNotebook: () => void;
  onUploadFile: (name: string, content: string) => void;
  onDeleteFile: (name: string) => void;
  onAskTeacherExplainCode: (code: string, stderr?: string, stdout?: string) => void;
}

function monacoLanguage(lang: NotebookLanguage): string {
  switch (lang) {
    case 'python':
      return 'python';
    case 'sql':
      return 'sql';
    case 'javascript':
      return 'javascript';
    case 'typescript':
      return 'typescript';
    case 'c':
      return 'c';
    case 'cpp':
      return 'cpp';
    case 'java':
      return 'java';
    case 'go':
      return 'go';
    case 'r':
      return 'r';
    case 'rust':
      return 'rust';
    case 'html':
      return 'html';
    case 'css':
      return 'css';
    default:
      return 'python';
  }
}

export function CodeLabNotebookView({
  notebook,
  runtimes,
  files,
  loadingNotebook,
  runningCellId,
  runningAll,
  saving,
  highlightedCellIndex,
  activeCellId,
  onSelectActiveCell,
  onChangeCells,
  onChangeLanguage,
  onRunCell,
  onRunAll,
  onStopExecution,
  onRestartRuntime,
  onSaveNotebook,
  onUploadFile,
  onDeleteFile,
  onAskTeacherExplainCode,
}: CodeLabNotebookViewProps) {
  const { theme } = useApp();
  const [sideTab, setSideTab] = useState<'none' | 'files' | 'history'>('none');
  const [editingMarkdownIds, setEditingMarkdownIds] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (loadingNotebook || !notebook) {
    return (
      <div className="h-full flex items-center justify-center bg-[#0A0A0A] text-neutral-300 text-sm gap-2">
        <Loader2 className="w-4 h-4 animate-spin text-[#DC2626]" />
        Initializing isolated notebook runtime...
      </div>
    );
  }

  const activeRuntime = runtimes.find((r) => r.language === notebook.language);
  const latestVars =
    [...notebook.cells]
      .reverse()
      .find((c) => c.output?.variables && Object.keys(c.output.variables).length > 0)?.output
      ?.variables || null;

  const addCell = (type: 'code' | 'markdown') => {
    const newCell: NotebookCell = {
      id: `cell-${Date.now().toString(36)}`,
      type,
      title: type === 'code' ? `Code Cell ${notebook.cells.length + 1}` : 'Notes',
      language: type === 'code' ? notebook.language : undefined,
      content:
        type === 'markdown'
          ? '### Notes\nDocument your findings here.'
          : notebook.language === 'sql'
          ? 'SELECT * FROM employees LIMIT 5;'
          : notebook.language === 'cpp'
          ? '#include <iostream>\nusing namespace std;\n\nint main() {\n  cout << "New C++ cell executed\\n";\n  return 0;\n}'
          : notebook.language === 'html'
          ? '<section>\n  <h2>HTML5 Snippet</h2>\n  <p>Edit markup and run to update the live preview.</p>\n</section>'
          : notebook.language === 'css'
          ? '.card {\n  padding: 16px;\n  border: 2px solid #dc2626;\n  border-radius: 10px;\n}'
          : notebook.language === 'javascript' || notebook.language === 'typescript'
          ? 'console.log("New cell executed");'
          : '# Write Python code here (variables from previous cells remain available)\n',
      executionCount: null,
      output: null,
    };
    onChangeCells([...notebook.cells, newCell]);
    onSelectActiveCell(newCell.id);
    if (type === 'markdown') {
      setEditingMarkdownIds((prev) => ({ ...prev, [newCell.id]: true }));
    }
  };

  const deleteCell = (id: string) => {
    if (notebook.cells.length <= 1) return;
    onChangeCells(notebook.cells.filter((c) => c.id !== id));
  };

  const moveCell = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= notebook.cells.length) return;
    const copy = [...notebook.cells];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    onChangeCells(copy);
  };

  const updateCellContent = (id: string, content: string) => {
    onChangeCells(notebook.cells.map((c) => (c.id === id ? { ...c, content } : c)));
  };

  const downloadIpynb = () => {
    const ipynb = {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {
        kernelspec: {
          display_name: activeRuntime?.label || notebook.language,
          language: notebook.language,
          name: notebook.language,
        },
        language_info: { name: notebook.language },
      },
      cells: notebook.cells.map((cell) =>
        cell.type === 'markdown'
          ? {
              cell_type: 'markdown',
              metadata: {},
              source: cell.content.split('\n').map((l, i, arr) => (i < arr.length - 1 ? `${l}\n` : l)),
            }
          : {
              cell_type: 'code',
              execution_count: cell.executionCount ?? null,
              metadata: {},
              source: cell.content.split('\n').map((l, i, arr) => (i < arr.length - 1 ? `${l}\n` : l)),
              outputs: cell.output
                ? [
                    ...(cell.output.stdout
                      ? [{ output_type: 'stream', name: 'stdout', text: [cell.output.stdout] }]
                      : []),
                    ...(cell.output.stderr
                      ? [{ output_type: 'stream', name: 'stderr', text: [cell.output.stderr] }]
                      : []),
                  ]
                : [],
            }
      ),
    };
    const blob = new Blob([JSON.stringify(ipynb, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${notebook.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.ipynb`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUploadFile(file.name, reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="h-full flex flex-col bg-[#0A0A0A] text-white overflow-hidden">
      {/* Notebook Toolbar */}
      <div className="px-4 py-2.5 bg-[#111111] border-b border-neutral-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Notebook language runtime"
            value={notebook.language}
            onChange={(e) => onChangeLanguage(e.target.value as NotebookLanguage)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md bg-slate-900 border border-slate-700 text-slate-100"
          >
            {runtimes.map((rt) => (
              <option key={rt.language} value={rt.language}>
                {rt.label} {rt.available ? '' : '(Unavailable)'}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={runningAll || Boolean(runningCellId)}
            onClick={onRunAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap"
          >
            {runningAll ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PlayCircle className="w-3.5 h-3.5" />}
            Run All
          </button>

          {(runningAll || runningCellId) && (
            <button
              type="button"
              onClick={onStopExecution}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-rose-600 text-white hover:bg-rose-700 whitespace-nowrap"
            >
              <Square className="w-3 h-3" />
              Stop
            </button>
          )}

          <button
            type="button"
            onClick={onRestartRuntime}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Runtime
          </button>

          <button
            type="button"
            onClick={() => addCell('code')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="w-3 h-3" />
            Code
          </button>
          <button
            type="button"
            onClick={() => addCell('markdown')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <FileText className="w-3 h-3" />
            Markdown
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={saving}
            onClick={onSaveNotebook}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <Save className="w-3 h-3" />
            {saving ? 'Saving...' : 'Save'}
          </button>
          <button
            type="button"
            onClick={downloadIpynb}
            title="Download as Jupyter Notebook (.ipynb)"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3 h-3" />
            .ipynb
          </button>
          <button
            type="button"
            onClick={() => setSideTab((t) => (t === 'files' ? 'none' : 'files'))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
              sideTab === 'files'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-950/30'
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <FolderOpen className="w-3 h-3" />
            Files ({files.length})
          </button>
          <button
            type="button"
            onClick={() => setSideTab((t) => (t === 'history' ? 'none' : 'history'))}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap ${
              sideTab === 'history'
                ? 'border-emerald-500 text-emerald-400 bg-emerald-950/30'
                : 'border-slate-700 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <History className="w-3 h-3" />
            History
          </button>
        </div>
      </div>

      {/* Runtime Info Strip */}
      <div className="px-4 py-1.5 bg-[#080808] border-b border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className={activeRuntime?.available ? 'text-[#F87171] font-medium' : 'text-neutral-300 font-medium'}>
            {activeRuntime?.runtimeName || notebook.language}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">
            {activeRuntime?.available
              ? `${activeRuntime.version || 'Ready'}${
                  activeRuntime.persistentSession ? ' · Session variables persist across cells' : ''
                }`
              : activeRuntime?.note || 'Toolchain unavailable in container'}
          </span>
        </div>
        {latestVars && (
          <div className="font-mono text-[11px] text-slate-400 truncate max-w-md">
            Session Vars:{' '}
            {Object.entries(latestVars)
              .slice(0, 4)
              .map(([k, v]) => `${k}=${v.split(': ')[1] || v}`)
              .join(', ')}
          </div>
        )}
      </div>

      {/* Main Cells + Optional File Explorer / History Drawer */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Scrollable Notebook Cells */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {notebook.cells.map((cell, idx) => {
            const isRunningThis = runningCellId === cell.id;
            const isActive = activeCellId === cell.id;
            const isSyncedHighlight = highlightedCellIndex === idx;
            const isEditingMd = editingMarkdownIds[cell.id];

            if (cell.type === 'markdown') {
              return (
                <div
                  key={cell.id}
                  onClick={() => onSelectActiveCell(cell.id)}
                  className={`rounded-xl border transition-colors ${
                    isActive
                      ? 'border-emerald-500/70 bg-slate-900/90'
                      : 'border-slate-800 bg-slate-900/50'
                  }`}
                >
                  <div className="px-3.5 py-2 border-b border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
                    <span className="font-medium">Markdown Note</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingMarkdownIds((p) => ({ ...p, [cell.id]: !p[cell.id] }))
                        }
                        className="px-2 py-0.5 rounded hover:bg-slate-800 text-slate-300"
                      >
                        {isEditingMd ? 'Preview' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        aria-label="Move cell up"
                        onClick={() => moveCell(idx, -1)}
                        className="p-1 rounded hover:bg-slate-800"
                      >
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Move cell down"
                        onClick={() => moveCell(idx, 1)}
                        className="p-1 rounded hover:bg-slate-800"
                      >
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        aria-label="Delete cell"
                        onClick={() => deleteCell(cell.id)}
                        className="p-1 rounded hover:bg-slate-800 hover:text-rose-400"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="p-3.5">
                    {isEditingMd ? (
                      <textarea
                        rows={4}
                        value={cell.content}
                        onChange={(e) => updateCellContent(cell.id, e.target.value)}
                        className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs font-mono text-slate-100 focus:outline-none focus:border-emerald-500"
                      />
                    ) : (
                      <MarkdownRenderer content={cell.content} />
                    )}
                  </div>
                </div>
              );
            }

            const lineCount = Math.max(4, Math.min(20, cell.content.split('\n').length + 1));
            const editorHeight = Math.max(115, lineCount * 20);
            const cellLang = cell.language || notebook.language;

            return (
              <div
                key={cell.id}
                onClick={() => onSelectActiveCell(cell.id)}
                className={`rounded-xl border overflow-hidden transition-colors ${
                  isSyncedHighlight
                    ? 'border-[#DC2626] ring-1 ring-[#DC2626]/40 bg-[#111111]'
                    : isActive
                    ? 'border-neutral-600 bg-[#111111]'
                    : 'border-neutral-800 bg-[#111111]/90'
                }`}
              >
                {/* Cell Header */}
                <div className="px-3.5 py-2 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <button
                      type="button"
                      disabled={isRunningThis || runningAll}
                      onClick={(e) => {
                        e.stopPropagation();
                        onRunCell(cell);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 whitespace-nowrap"
                    >
                      {isRunningThis ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      Run
                    </button>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      [{cell.executionCount ?? ' '}]
                    </span>
                    <span className="text-slate-300 font-medium truncate">
                      {cell.title || `Code Cell ${idx + 1}`}
                    </span>
                    {isSyncedHighlight && (
                      <span className="text-[11px] text-emerald-400 font-medium whitespace-nowrap">
                        · Synced with AI Teacher
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onAskTeacherExplainCode(
                          cell.content,
                          cell.output?.stderr,
                          cell.output?.stdout
                        );
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded text-emerald-400 hover:bg-slate-800 whitespace-nowrap"
                    >
                      <MessageSquare className="w-3 h-3" />
                      Explain on Left
                    </button>
                    <button
                      type="button"
                      aria-label="Move cell up"
                      onClick={() => moveCell(idx, -1)}
                      className="p-1 rounded text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move cell down"
                      onClick={() => moveCell(idx, 1)}
                      className="p-1 rounded text-slate-400 hover:bg-slate-800 hover:text-white"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete cell"
                      onClick={() => deleteCell(cell.id)}
                      className="p-1 rounded text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Monaco Code Editor */}
                <div style={{ height: `${editorHeight}px` }} className="w-full bg-white dark:bg-[#1e1e1e]">
                  <Editor
                    height="100%"
                    language={monacoLanguage(cellLang)}
                    theme={theme === 'dark' ? 'vs-dark' : 'vs'}
                    value={cell.content}
                    onChange={(val) => updateCellContent(cell.id, val ?? '')}
                    options={{
                      minimap: { enabled: false },
                      fontSize: 13,
                      lineHeight: 20,
                      scrollBeyondLastLine: false,
                      automaticLayout: true,
                      padding: { top: 10, bottom: 10 },
                      wordWrap: 'on',
                      renderLineHighlight: 'line',
                    }}
                  />
                </div>

                {/* Cell Output & Error Console */}
                {cell.output && (
                  <div className="border-t border-neutral-800 bg-[#050505] px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-mono tabular-nums">
                        {cell.output.exitCode === 0 && !cell.output.stderr.trim()
                          ? `Output · ${cell.output.executionTimeMs}ms`
                          : `Runtime Error (exit ${cell.output.exitCode}) · ${cell.output.executionTimeMs}ms`}
                      </span>
                      {cell.output.stderr.trim() && (
                        <button
                          type="button"
                          onClick={() =>
                            onAskTeacherExplainCode(
                              cell.content,
                              cell.output?.stderr,
                              cell.output?.stdout
                            )
                          }
                          className="text-rose-400 hover:text-rose-300 font-medium underline"
                        >
                          Debug Error on Left
                        </button>
                      )}
                    </div>

                    {cell.output.table && cell.output.table.columns.length > 0 ? (
                      <div className="overflow-x-auto rounded-lg border border-slate-800">
                        <table className="w-full text-xs text-left font-mono">
                          <thead className="bg-slate-900 text-slate-300">
                            <tr>
                              {cell.output.table.columns.map((col) => (
                                <th key={col} className="px-3 py-1.5 font-semibold border-b border-slate-800">
                                  {col}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/70 text-slate-200">
                            {cell.output.table.rows.map((row, rIdx) => (
                              <tr key={rIdx} className="hover:bg-slate-900/60">
                                {row.map((val, cIdx) => (
                                  <td key={cIdx} className="px-3 py-1.5 tabular-nums">
                                    {val === null ? <span className="text-slate-500">NULL</span> : String(val)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <>
                        {cell.output.stdout && (
                          <pre className="text-xs font-mono text-emerald-300 whitespace-pre-wrap leading-relaxed">
                            {cell.output.stdout}
                          </pre>
                        )}
                        {cell.output.resultValue && (
                          <pre className="text-xs font-mono text-white whitespace-pre-wrap">
                            Out[{cell.output.executionCount}]: {cell.output.resultValue}
                          </pre>
                        )}
                      </>
                    )}

                    {cell.output.html && (
                      <div className="rounded-lg border border-slate-800 overflow-hidden bg-white">
                        <div className="px-3 py-1 bg-slate-900 border-b border-slate-800 text-[10px] font-mono uppercase tracking-wider text-slate-300">
                          Live Browser Preview
                        </div>
                        <iframe
                          title={`Live preview for ${cell.title || cell.id}`}
                          sandbox="allow-scripts"
                          srcDoc={cell.output.html}
                          className="w-full h-64 bg-white border-0"
                        />
                      </div>
                    )}

                    {cell.output.stderr && (
                      <pre className="p-2.5 rounded-lg bg-rose-950/50 border border-rose-900/70 text-xs font-mono text-rose-300 whitespace-pre-wrap overflow-x-auto">
                        {cell.output.stderr}
                      </pre>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex items-center justify-center gap-2 pt-2 pb-6">
            <button
              type="button"
              onClick={() => addCell('code')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-dashed border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-emerald-400"
            >
              <Code2 className="w-3.5 h-3.5" />
              Add Code Cell
            </button>
            <button
              type="button"
              onClick={() => addCell('markdown')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-dashed border-slate-700 text-slate-300 hover:border-emerald-500 hover:text-emerald-400"
            >
              <FileText className="w-3.5 h-3.5" />
              Add Markdown Cell
            </button>
          </div>
        </div>

        {/* Optional Session File Explorer or Execution History Side Panel */}
        {sideTab !== 'none' && (
          <aside className="w-64 border-l border-neutral-800 bg-[#0F0F0F] flex flex-col shrink-0">
            <div className="px-3.5 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs font-semibold text-slate-200">
              <span>{sideTab === 'files' ? 'Session Files' : 'Execution History'}</span>
              {sideTab === 'files' && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    onChange={handleFilePick}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded bg-emerald-600 text-white hover:bg-emerald-700"
                  >
                    <Upload className="w-3 h-3" />
                    Upload
                  </button>
                </>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
              {sideTab === 'files' ? (
                files.length === 0 ? (
                  <p className="text-slate-500 leading-relaxed">
                    No files uploaded yet. Upload CSV, JSON, or Python helper files to read them directly from your notebook cells.
                  </p>
                ) : (
                  files.map((f) => (
                    <div
                      key={f.name}
                      className="p-2 rounded-lg border border-slate-800 bg-slate-900/70 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-slate-200 font-mono truncate">
                          <FileCode2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="truncate">{f.name}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 tabular-nums mt-0.5">
                          {(f.sizeBytes / 1024).toFixed(1)} KB
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${f.name}`}
                        onClick={() => onDeleteFile(f.name)}
                        className="p-1 text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )
              ) : notebook.executionHistory.length === 0 ? (
                <p className="text-slate-500">Run a code cell to record execution history.</p>
              ) : (
                notebook.executionHistory.map((h, i) => (
                  <div
                    key={`${h.timestamp}-${i}`}
                    className="p-2.5 rounded-lg border border-slate-800 bg-slate-900/60 space-y-1"
                  >
                    <div className="flex items-center justify-between font-mono text-[11px]">
                      <span className={h.status === 'ok' ? 'text-emerald-400' : 'text-rose-400'}>
                        [{h.executionCount}] {h.status === 'ok' ? 'Success' : 'Error'}
                      </span>
                      <span className="text-slate-500 tabular-nums">{h.durationMs}ms</span>
                    </div>
                    <p className="text-[11px] font-mono text-slate-400 truncate">{h.preview}</p>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
