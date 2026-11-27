import React from 'react';
import { AppButton } from './ui/app-button';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  override render() {
    if (this.state.hasError) {
      let displayMsg = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string };
        if (parsed.error) displayMsg = parsed.error;
      } catch {
        // Keep raw message if not JSON
      }

      return (
        <div className="min-h-screen bg-[#050b18] text-white flex items-center justify-center p-6">
          <div className="glass-board rounded-2xl max-w-md w-full p-6 space-y-4">
            <h2 className="font-display font-bold text-xl text-white">
              Something went wrong
            </h2>
            <p className="text-sm text-blue-100/80 leading-relaxed break-words">
              {displayMsg}
            </p>
            <AppButton
              variant="primary"
              size="md"
              onClick={() => window.location.reload()}
            >
              Reload Maloxie
            </AppButton>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
