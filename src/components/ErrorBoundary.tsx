import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('Ticketmaster ErrorBoundary caught:', error);
  }

  private handleReset = (): void => {
    try {
      window.localStorage.removeItem('ticketmaster_live_events_cache_v1');
    } catch {
      // Ignore storage errors
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#121318] text-[#e3e1e9] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#1a1b21] border border-[#424656]/50 rounded-xl p-6 text-center flex flex-col gap-4 shadow-2xl">
            <h1 className="text-xl font-bold text-white">
              Unable to load Ticketmaster
            </h1>
            <p className="text-sm text-[#c2c6d8]">
              {this.state.errorMessage}
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="h-10 px-4 rounded-lg bg-[#0066ff] hover:bg-[#0054d6] text-white text-sm font-semibold transition-colors"
            >
              Clear Cache &amp; Reload
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
