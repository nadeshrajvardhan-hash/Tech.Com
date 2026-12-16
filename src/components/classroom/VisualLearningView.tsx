import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MessageSquare,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { VisualLearningAsset } from '../../lib/api';

interface VisualLearningViewProps {
  visuals: VisualLearningAsset[];
  onAskTeacherAboutVisual: (visual: VisualLearningAsset) => void;
  onOpenCodeLab: () => void;
}

export function VisualLearningView({
  visuals,
  onAskTeacherAboutVisual,
}: VisualLearningViewProps) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const firstVisualKey = `${visuals[0]?.id ?? ''}::${visuals[0]?.imageUrl ?? ''}`;

  useEffect(() => {
    setIndex(0);
    setZoom(1);
    setFullscreen(false);
    setBrokenImages({});
  }, [firstVisualKey]);

  const safeIdx = Math.min(index, Math.max(0, visuals.length - 1));
  const active = visuals[safeIdx];

  if (!active) {
    return (
      <div className="h-full flex items-center justify-center p-8 text-sm text-slate-400">
        No visual assets configured for this topic yet.
      </div>
    );
  }

  const isBroken = brokenImages[active.id];

  return (
    <div className="h-full px-6 sm:px-8 pb-6 pt-2 flex flex-col">
      {/* Clean Distraction-Free Full-Height Visual Stage (Matches DataCamp Optima Reference) */}
      <div className="group relative flex-1 min-h-0 rounded-2xl overflow-hidden bg-white dark:bg-[#111111] border border-neutral-200 dark:border-white/10 shadow-sm flex flex-col">
        {/* Quiet Floating Overlay Controls (Fade in subtly on hover) */}
        <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1 px-1.5 py-1 rounded-xl bg-white/95 dark:bg-black/85 border border-neutral-200 dark:border-white/15 backdrop-blur-sm text-neutral-700 dark:text-white opacity-85 group-hover:opacity-100 transition-opacity">
          {visuals.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous visual"
                onClick={() => {
                  setZoom(1);
                  setIndex((i) => (i > 0 ? i - 1 : visuals.length - 1));
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-1 font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400">
                {safeIdx + 1}/{visuals.length}
              </span>
              <button
                type="button"
                aria-label="Next visual"
                onClick={() => {
                  setZoom(1);
                  setIndex((i) => (i + 1) % visuals.length);
                }}
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="w-px h-3.5 bg-slate-200 dark:bg-white/10 mx-0.5" />
            </>
          )}

          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Explain this visual"
            title="Ask AI Teacher about this visual"
            onClick={() => onAskTeacherAboutVisual(active)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="View fullscreen"
            onClick={() => setFullscreen(true)}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Visual Viewport */}
        <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-6 sm:p-8 bg-[#FAFAFA] dark:bg-[#0D0D0D]">
          {!isBroken ? (
            <img
              key={active.imageUrl}
              src={active.imageUrl}
              alt={active.alt}
              referrerPolicy="no-referrer"
              onError={() => setBrokenImages((prev) => ({ ...prev, [active.id]: true }))}
              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
              className="max-w-full max-h-full w-auto h-auto rounded-xl transition-transform duration-150 object-contain"
            />
          ) : (
            <div className="w-full py-16 px-6 text-center rounded-xl bg-slate-100 dark:bg-white/[0.03]">
              <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                {active.title}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
                {active.caption}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Single Quiet Caption Line Below the Visual */}
      <p className="pt-3 text-xs text-slate-500 dark:text-slate-400 text-center truncate">
        {active.caption}
      </p>

      {/* Fullscreen Lightbox */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/92 flex flex-col items-center justify-center p-6"
          onClick={() => setFullscreen(false)}
        >
          <button
            type="button"
            aria-label="Close fullscreen"
            onClick={() => setFullscreen(false)}
            className="absolute top-5 right-5 p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={active.imageUrl}
            alt={active.alt}
            referrerPolicy="no-referrer"
            className="max-w-[92vw] max-h-[82vh] rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <p className="mt-4 text-sm text-slate-300 text-center max-w-2xl">{active.caption}</p>
        </div>
      )}
    </div>
  );
}
