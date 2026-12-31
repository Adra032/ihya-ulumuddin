import { useState } from 'react';
import { Monitor, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { withBaseUrl } from '../utils/urlUtils';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        title="Pasang Listen to Ihya Ulumuddin di HP Android / iOS atau komputer"
        className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-forest)] hover:text-[var(--color-forest-text)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <Smartphone className="w-3.5 h-3.5 text-[var(--color-forest-text)]" />
        <span className="hidden sm:inline">Pasang</span>
      </button>

      {isInstallable && !bannerDismissed && (
        <div
          role="dialog"
          aria-label="Pasang aplikasi di perangkat"
          className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-sm rounded-xl border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] p-4 shadow-xl"
        >
          <div className="flex items-start gap-3">
            <img
              src={withBaseUrl('/pwa-192x192.png')}
              alt="Ikon Listen to Ihya Ulumuddin"
              className="w-12 h-12 rounded-xl border border-[var(--color-hairline)] object-cover shrink-0"
            />
            <div className="min-w-0 flex-1">
              <p className="font-serif text-base font-semibold text-[var(--color-ink)] leading-snug">
                Pasang Listen to Ihya Ulumuddin
              </p>
              <p className="text-xs text-[var(--color-ink-muted)] mt-0.5 leading-relaxed">
                Tambahkan ke layar utama Android lengkap dengan ikon untuk akses cepat.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void install()}
                  className="h-8 px-3.5 rounded-lg bg-[var(--color-forest)] text-white text-xs font-medium hover:bg-[var(--color-forest-hover)] transition-colors cursor-pointer"
                >
                  Pasang Sekarang
                </button>
                <button
                  type="button"
                  onClick={() => setBannerDismissed(true)}
                  className="h-8 px-2.5 rounded-lg text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                >
                  Nanti
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Tutup"
              className="p-1 text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] p-6 text-[var(--color-ink)] shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[var(--color-hairline)]">
              <div className="flex items-center gap-3.5">
                <img
                  src={withBaseUrl('/apple-touch-icon.png')}
                  alt="Ikon Listen to Ihya Ulumuddin"
                  className="w-14 h-14 rounded-xl border border-[var(--color-hairline)] object-cover shrink-0"
                />
                <div>
                  <h3
                    id="pwa-install-title"
                    className="font-serif text-xl font-semibold text-[var(--color-ink)] leading-tight"
                  >
                    Listen to Ihya Ulumuddin
                  </h3>
                  <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                    Pasang sebagai aplikasi lengkap dengan ikon di layar utama.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Tutup panduan pasang"
                className="p-1.5 rounded-lg text-[var(--color-ink-subtle)] hover:text-[var(--color-ink)] hover:bg-[var(--color-parchment)] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              {isIOS ? (
                <div className="rounded-lg border border-[var(--color-hairline)] bg-[var(--color-parchment)] p-4">
                  <div className="flex items-center gap-2 font-medium text-[var(--color-ink)] mb-2">
                    <Share className="w-4 h-4 text-[var(--color-forest-text)]" />
                    <span>iPhone / iPad (Safari)</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[var(--color-ink-muted)] leading-relaxed">
                    <li>
                      Ketuk tombol <strong className="text-[var(--color-ink)]">Bagikan (Share)</strong> di bilah bawah Safari.
                    </li>
                    <li>
                      Gulir ke bawah lalu pilih{' '}
                      <strong className="text-[var(--color-ink)]">
                        Tambah ke Layar Utama
                      </strong>
                      .
                    </li>
                    <li>
                      Ketuk <strong className="text-[var(--color-ink)]">Tambah</strong> di pojok kanan atas.
                    </li>
                  </ol>
                </div>
              ) : (
                <>
                  <div className="rounded-lg border border-[var(--color-hairline)] bg-[var(--color-parchment)] p-4">
                    <div className="flex items-center gap-2 font-medium text-[var(--color-ink)] mb-2">
                      <Smartphone className="w-4 h-4 text-[var(--color-forest-text)]" />
                      <span>Android (Chrome)</span>
                    </div>
                    <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-[var(--color-ink-muted)] leading-relaxed">
                      <li>
                        Buka tautan aplikasi langsung di browser <strong className="text-[var(--color-ink)]">Chrome</strong>.
                      </li>
                      <li>
                        Ketuk menu <strong className="text-[var(--color-ink)]">⋮</strong> di pojok kanan atas, lalu pilih{' '}
                        <strong className="text-[var(--color-ink)]">
                          Pasang aplikasi
                        </strong>{' '}
                        atau <strong className="text-[var(--color-ink)]">Tambahkan ke layar utama</strong>.
                      </li>
                    </ol>
                  </div>

                  <div className="rounded-lg border border-[var(--color-hairline)] bg-[var(--color-parchment)] p-4">
                    <div className="flex items-center gap-2 font-medium text-[var(--color-ink)] mb-2">
                      <Share className="w-4 h-4 text-[var(--color-forest-text)]" />
                      <span>iPhone / iPad (Safari)</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--color-ink-muted)] leading-relaxed">
                      Ketuk tombol <strong className="text-[var(--color-ink)]">Bagikan (Share)</strong> → pilih{' '}
                      <strong className="text-[var(--color-ink)]">Tambah ke Layar Utama</strong>.
                    </p>
                  </div>

                  <div className="rounded-lg border border-[var(--color-hairline)] bg-[var(--color-parchment)] p-4">
                    <div className="flex items-center gap-2 font-medium text-[var(--color-ink)] mb-2">
                      <Monitor className="w-4 h-4 text-[var(--color-forest-text)]" />
                      <span>Komputer (Chrome / Edge)</span>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--color-ink-muted)] leading-relaxed">
                      Klik ikon <strong className="text-[var(--color-ink)]">Install / Pasang</strong> di sisi kanan bilah alamat browser.
                    </p>
                  </div>
                </>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-[var(--color-hairline)] flex items-center justify-between gap-3">
              <a
                href={withBaseUrl('/pwa-512x512.png')}
                download="Listen-to-Ihya-Ulumuddin-Icon.png"
                className="text-xs font-medium text-[var(--color-forest-text)] hover:underline"
              >
                Unduh Ikon (512×512 PNG)
              </a>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="h-9 px-4 rounded-lg bg-[var(--color-forest)] text-white text-xs sm:text-sm font-medium hover:bg-[var(--color-forest-hover)] transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
