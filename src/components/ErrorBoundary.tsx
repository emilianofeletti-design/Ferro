import React from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { ACTIVE_DRAFT_STORAGE_KEY } from '../lib/localStore';
import { detectInitialLanguage, type Language } from '../i18n/translations';

interface State {
  hasError: boolean;
  errorMessage: string;
}

const BOUNDARY_COPY: Record<
  Language,
  {
    title: string;
    fallback: string;
    reload: string;
    clearDraft: string;
    clearDraftHint: string;
  }
> = {
  it: {
    title: 'Si è verificato un problema',
    fallback: "Errore imprevisto nell'applicazione.",
    reload: 'Ricarica applicazione',
    clearDraft: 'Azzera bozza sessione attiva',
    clearDraftHint: 'Lo storico salvato, le schede e i programmi restano intatti.',
  },
  en: {
    title: 'Something went wrong',
    fallback: 'An unexpected application error occurred.',
    reload: 'Reload application',
    clearDraft: 'Reset active workout draft',
    clearDraftHint: 'Your saved history, templates, and programs remain intact.',
  },
  es: {
    title: 'Se produjo un problema',
    fallback: 'Ocurrió un error inesperado en la aplicación.',
    reload: 'Recargar aplicación',
    clearDraft: 'Reiniciar borrador de sesión activa',
    clearDraftHint: 'Tu historial guardado, plantillas y programas permanecen intactos.',
  },
  fr: {
    title: 'Un problème est survenu',
    fallback: "Une erreur inattendue s'est produite dans l'application.",
    reload: "Recharger l'application",
    clearDraft: 'Réinitialiser le brouillon de séance',
    clearDraftHint: 'Votre historique, vos modèles et vos programmes restent intacts.',
  },
};

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error?.message || '',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('ErrorBoundary caught error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      const lang = detectInitialLanguage();
      const copy = BOUNDARY_COPY[lang] || BOUNDARY_COPY.it;
      const friendlyText = this.state.errorMessage || copy.fallback;

      return (
        <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-surface border border-line rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="font-display text-2xl font-bold tracking-wide">
                {copy.title}
              </h1>
            </div>
            <p className="text-sm text-ink-2 leading-relaxed break-words">
              {friendlyText}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  window.location.reload();
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-amber-500 text-slate-950 rounded-lg hover:bg-amber-400 transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                {copy.reload}
              </button>
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem(ACTIVE_DRAFT_STORAGE_KEY);
                  } catch {
                    // ignore storage errors
                  }
                  this.setState({ hasError: false, errorMessage: '' });
                  window.location.reload();
                }}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-elevated border border-line text-ink rounded-lg hover:bg-elevated-hover transition-colors whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4 text-rose-400" />
                {copy.clearDraft}
              </button>
            </div>
            <p className="text-[11px] text-slate-500">{copy.clearDraftHint}</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
