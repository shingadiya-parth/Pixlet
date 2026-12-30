import React from 'react';
import { IconAlertTriangle, IconRotate } from '@tabler/icons-react';
import { siteConfig } from '../config/site';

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
      message: error?.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(): void {
    // Intentionally omit file names, user payloads, or sensitive details from logs.
  }

  handleReload = (): void => {
    this.setState({ hasError: false, message: '' });
    window.location.href = '/';
  };

  render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-[100svh] flex items-center justify-center p-6 bg-[var(--color-bg)]">
          <div className="raybeans-card max-w-md w-full p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--color-error-soft)] text-[var(--color-error)]">
              <IconAlertTriangle size={24} stroke={1.75} aria-hidden="true" />
            </div>
            <h1 className="text-xl font-semibold text-[var(--color-text)]">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm text-[var(--color-text-secondary)]">
              {siteConfig.name} encountered an unexpected issue in your browser. Your files stayed on your device.
            </p>
            {this.state.message && (
              <p className="mt-3 text-xs font-mono-spec text-[var(--color-error)] bg-[var(--color-error-soft)] px-3 py-2 rounded-lg">
                {this.state.message}
              </p>
            )}
            <button
              type="button"
              onClick={this.handleReload}
              className="raybeans-btn-primary mt-6 px-5 py-2.5 text-sm"
            >
              <IconRotate size={16} stroke={1.75} aria-hidden="true" />
              Return to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
