import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught error:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen invitation-canvas flex items-center justify-center px-6 py-12 text-center">
          <div className="max-w-md bg-white border border-[#E3D5E0] arch-frame px-8 py-14 shadow-sm">
            <h1 className="font-display text-3xl text-[#5D3F5B] mb-3">
              Ocurrió un inconveniente
            </h1>
            <p className="text-sm text-[#6B5869] leading-relaxed mb-8">
              No pudimos mostrar esta sección en este momento. Por favor recarga la página para volver a la invitación.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#5D3F5B] text-white text-sm font-medium rounded-full hover:bg-[#482F47] transition-colors cursor-pointer"
            >
              Recargar invitación
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
