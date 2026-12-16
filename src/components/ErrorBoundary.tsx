import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = error.message || 'An unexpected error occurred.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        readable = `Data access error (${parsed.operationType}): ${parsed.error}`;
      }
    } catch {
      // plain error message
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-white dark:bg-[#050505] p-6">
          <div className="max-w-md w-full bg-white dark:bg-[#0F0F0F] border border-neutral-200 dark:border-neutral-800 rounded-xl p-8">
            <div className="flex items-center gap-3 text-[#B91C1C] dark:text-[#F87171] mb-4">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="font-display text-lg font-semibold text-black dark:text-white">
                Something went wrong
              </h1>
            </div>
            <p className="text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed mb-6">
              {this.state.message}
            </p>
            <button
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.href = '/';
              }}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Reload tech.com
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
