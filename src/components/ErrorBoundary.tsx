import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'Ocorreu um erro inesperado na aplicação.',
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F6] text-[#181816] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-white border border-[#E5E2DC] rounded-2xl p-8 space-y-4">
            <h1 className="font-display text-2xl font-semibold text-[#181816]">
              Algo inesperado aconteceu
            </h1>
            <p className="text-sm text-[#575550] leading-relaxed">
              Não foi possível concluir esta operação no momento. Você pode recarregar a página e tentar novamente.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[44px] px-5 py-2.5 bg-[#1B4D3E] text-white text-sm font-medium rounded-xl hover:bg-[#153E32] transition-colors"
            >
              Recarregar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
