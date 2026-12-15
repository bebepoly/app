import { Component } from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { clearGameState } from '../utils/storage';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Se produjo un fallo inesperado al renderizar.',
    };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary capturó un error:', error, errorInfo);
  }

  handleClearAndReload = () => {
    clearGameState();
    window.location.reload();
  };

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="min-h-dvh bg-[#0D110E] text-[#F5F1E6] flex items-center justify-center px-4 py-8 pt-safe pb-safe">
        <div className="w-full max-w-md rounded-3xl bg-[#151B17] border border-[rgba(236,231,218,0.20)] shadow-[0_10px_28px_rgba(0,0,0,0.45)] p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#E05252]/15 border border-[#E05252]/35 text-[#E05252] flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-[#F5F1E6]">
                Algo falló en la partida
              </h1>
              <p className="text-sm text-[#B5B1A4] mt-1 leading-relaxed">
                Puede que haya datos guardados de una versión anterior o incompatibles. Puedes
                reintentar o limpiar los datos dañados para empezar de cero.
              </p>
            </div>
          </div>

          {this.state.errorMessage && (
            <div className="rounded-xl bg-[#0D110E] border border-[rgba(236,231,218,0.10)] px-3.5 py-2.5 text-xs text-[#939083] break-words">
              {this.state.errorMessage}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={this.handleClearAndReload}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-[#E05252] hover:bg-[#ea6666] text-[#F5F1E6] font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Borrar datos dañados y reiniciar
            </button>
            <button
              type="button"
              onClick={this.handleRetry}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#1E2621] hover:bg-[#27312B] border border-[rgba(236,231,218,0.12)] text-[#F5F1E6] font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Reintentar
            </button>
          </div>
        </div>
      </div>
    );
  }
}
