/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('Application error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#040406] text-white flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl bg-[#111114] border border-white/[0.1] p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#ff1717]/15 border border-[#ff1717] text-[#ff1717] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h1 className="font-['Space_Grotesk'] text-2xl font-bold text-white">
              Something went wrong
            </h1>
            <p className="text-sm text-[#a1a1ad] leading-relaxed">
              An unexpected error interrupted this page. Reload to continue safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-full bg-[#ff1717] text-white text-sm font-bold hover:bg-[#e50914] transition-colors cursor-pointer"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
