import { Component, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  private reset = () => {
    if (this.props.onReset) {
      this.props.onReset();
      this.setState({ hasError: false });
    } else {
      window.location.reload();
    }
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <section className="mx-auto my-8 max-w-md rounded-2xl border border-border-subtle bg-surface p-5 text-foreground">
        <div role="alert">
          <h2 className="text-lg font-semibold">The study guide ran into a problem</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Reload the app to return to the study guide.
          </p>
        </div>
        <button
          type="button"
          onClick={this.reset}
          className="mt-4 min-h-12 rounded-xl bg-accent/15 px-4 text-sm font-semibold text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          Reload app
        </button>
      </section>
    );
  }
}
