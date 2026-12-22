import React, { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { useI18n } from '../i18n/I18nContext';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { t } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowIOSGuide(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        aria-label={t('install_app')}
        title={t('install_app')}
        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-elevated hover:bg-elevated-hover border border-accent/40 text-accent-text font-semibold transition-colors whitespace-nowrap shrink-0 ${
          compact ? 'h-9 w-9 sm:w-auto sm:h-9 sm:px-3 text-xs' : 'w-full px-3 py-2 text-xs'
        }`}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className={compact ? 'hidden sm:inline' : ''}>{t('install_app')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          aria-label={t('install_ios')}
          title={t('install_ios')}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-elevated hover:bg-elevated-hover border border-line text-ink font-medium transition-colors whitespace-nowrap shrink-0 ${
            compact ? 'h-9 w-9 sm:w-auto sm:h-9 sm:px-3 text-xs' : 'w-full px-3 py-2 text-xs'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-accent-text shrink-0" />
          <span className={compact ? 'hidden sm:inline' : ''}>{t('install_ios')}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-2xl bg-surface border border-line-strong ferro-panel-lg p-6 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-display text-2xl font-bold text-ink">
                  {t('ios_install_title')}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label={t('close')}
                  className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-elevated transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-ink-2 space-y-2 list-decimal list-inside">
                <li>{t('ios_step_1')}</li>
                <li>{t('ios_step_2')}</li>
                <li>{t('ios_step_3')}</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="ferro-btn-primary w-full rounded-xl py-2.5 text-sm"
              >
                {t('got_it')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC<{ isMobile?: boolean }> = ({ isMobile = false }) => {
  const { t } = useI18n();
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className={`fixed z-40 inline-flex items-center gap-2 rounded-xl bg-surface/95 backdrop-blur-md border border-accent/40 ferro-panel px-3 py-1.5 text-xs font-semibold text-accent-text ${
        isMobile ? 'top-16 left-3' : 'top-[72px] left-[268px]'
      }`}
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>{t('offline_banner')}</span>
    </div>
  );
};
