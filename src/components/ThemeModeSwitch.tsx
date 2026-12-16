import { Moon, Sun } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ThemeModeSwitchProps {
  /**
   * - `header`: For the Crimson Red sticky top navigation bar
   * - `surface`: For white / jet-black cards, settings pages, and drawers
   * - `compact`: Compact icon+short-label segmented toggle for mobile & tight toolbars
   */
  variant?: 'header' | 'surface' | 'compact';
  className?: string;
}

export function ThemeModeSwitch({
  variant = 'surface',
  className = '',
}: ThemeModeSwitchProps) {
  const { theme, setThemeMode } = useApp();

  if (variant === 'header') {
    return (
      <div
        role="group"
        aria-label="Color theme mode"
        className={`inline-flex items-center p-0.5 rounded-lg bg-black/30 border border-white/25 shrink-0 ${className}`}
      >
        <button
          type="button"
          onClick={() => setThemeMode('light')}
          aria-pressed={theme === 'light'}
          aria-label="Switch to Light Mode"
          title="Light Mode"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
            theme === 'light'
              ? 'bg-white text-black shadow-xs'
              : 'text-white/85 hover:text-white'
          }`}
        >
          <Sun className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Light</span>
        </button>
        <button
          type="button"
          onClick={() => setThemeMode('dark')}
          aria-pressed={theme === 'dark'}
          aria-label="Switch to Dark Mode"
          title="Dark Mode"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
            theme === 'dark'
              ? 'bg-black text-white shadow-xs ring-1 ring-white/20'
              : 'text-white/85 hover:text-white'
          }`}
        >
          <Moon className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Dark</span>
        </button>
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        role="group"
        aria-label="Color theme mode"
        className={`inline-flex items-center p-0.5 rounded-lg bg-neutral-100 dark:bg-white/[0.08] border border-neutral-200 dark:border-white/15 shrink-0 ${className}`}
      >
        <button
          type="button"
          onClick={() => setThemeMode('light')}
          aria-pressed={theme === 'light'}
          aria-label="Light Mode"
          title="Light Mode"
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
            theme === 'light'
              ? 'bg-[#B91C1C] text-white shadow-xs'
              : 'text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white'
          }`}
        >
          <Sun className="w-3 h-3 shrink-0" />
          <span>Light</span>
        </button>
        <button
          type="button"
          onClick={() => setThemeMode('dark')}
          aria-pressed={theme === 'dark'}
          aria-label="Dark Mode"
          title="Dark Mode"
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${
            theme === 'dark'
              ? 'bg-[#B91C1C] text-white shadow-xs'
              : 'text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white'
          }`}
        >
          <Moon className="w-3 h-3 shrink-0" />
          <span>Dark</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Color theme mode"
      className={`inline-flex items-center p-1 rounded-lg bg-neutral-100 dark:bg-[#141414] border border-neutral-200 dark:border-neutral-800 shrink-0 ${className}`}
    >
      <button
        type="button"
        onClick={() => setThemeMode('light')}
        aria-pressed={theme === 'light'}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
          theme === 'light'
            ? 'bg-[#B91C1C] text-white shadow-xs'
            : 'text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white'
        }`}
      >
        <Sun className="w-3.5 h-3.5 shrink-0" />
        Light
      </button>
      <button
        type="button"
        onClick={() => setThemeMode('dark')}
        aria-pressed={theme === 'dark'}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
          theme === 'dark'
            ? 'bg-[#B91C1C] text-white shadow-xs'
            : 'text-neutral-700 dark:text-neutral-300 hover:text-black dark:hover:text-white'
        }`}
      >
        <Moon className="w-3.5 h-3.5 shrink-0" />
        Dark
      </button>
    </div>
  );
}
