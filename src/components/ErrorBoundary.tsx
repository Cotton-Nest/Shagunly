import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error caught by ErrorBoundary:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  private handleReload = () => {
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[320px] p-6 sm:p-10 flex flex-col items-center justify-center text-center bg-[#FAF7F2] rounded-2xl border border-[#E4D5C3] my-6 mx-auto max-w-2xl">
          <div className="w-12 h-12 rounded-xl bg-[#782F40]/10 text-[#782F40] flex items-center justify-center mb-4 border border-[#E4D5C3]">
            <AlertTriangle className="w-6 h-6 text-[#782F40]" />
          </div>
          <h2 className="font-serif-luxury text-2xl font-bold text-[#262626] mb-2">
            {this.props.fallbackTitle || 'A brief pause in the celebration'}
          </h2>
          <p className="text-sm text-[#262626]/70 max-w-md mb-6 leading-relaxed">
            We encountered a temporary display interruption while rendering this section. Your demonstration wedding page and wishlist state remain safe.
          </p>

          <div className="flex items-center gap-3 flex-wrap justify-center">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-4 py-2 bg-[#782F40] hover:bg-[#5E2331] text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Section</span>
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="px-4 py-2 bg-white hover:bg-[#FAF7F2] text-[#262626] border border-[#E4D5C3] text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Home className="w-3.5 h-3.5 text-[#B89A5E]" />
              <span>Reload Page</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
