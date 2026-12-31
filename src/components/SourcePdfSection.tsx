import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Loader2,
  Maximize2,
  Minimize2,
  Printer,
  Rows3,
  Square,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { VolumeRecord } from '../types';
import { withBaseUrl } from '../utils/urlUtils';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface SourcePdfSectionProps {
  volume: VolumeRecord;
}

type PdfViewMode = 'scroll' | 'single';

interface PdfPageCanvasProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
  totalPages: number;
}

function PdfPageCanvas({
  pdfDoc,
  pageNumber,
  containerWidth,
  zoom,
  totalPages,
}: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rendering, setRendering] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const render = async () => {
      setRendering(true);
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(240, containerWidth - 24) * zoom;
        const cssScale = targetWidth / baseViewport.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        const viewport = page.getViewport({ scale: cssScale * dpr });

        const canvas = canvasRef.current;
        if (!canvas || cancelled) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

        renderTask = page.render({
          canvas,
          viewport,
        });
        await renderTask.promise;
      } catch (err) {
        const name =
          err && typeof err === 'object' && 'name' in err
            ? String((err as { name: unknown }).name)
            : '';
        if (name !== 'RenderingCancelledException') {
          console.error(`Gagal merender halaman ${pageNumber}:`, err);
        }
      } finally {
        if (!cancelled) setRendering(false);
      }
    };

    void render();

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom]);

  return (
    <div className="flex flex-col items-center">
      <div className="relative bg-white shadow-sm border border-[var(--color-hairline)] rounded-md overflow-hidden">
        {rendering && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10 min-h-[160px]">
            <Loader2 className="w-5 h-5 animate-spin text-[var(--color-forest-text)]" />
          </div>
        )}
        <canvas
          ref={canvasRef}
          className="block max-w-none"
          aria-label={`Halaman ${pageNumber} dari ${totalPages}`}
        />
      </div>
      <span className="mt-2 text-[11px] font-medium tabular-nums text-[var(--color-ink-subtle)]">
        Halaman {pageNumber} / {totalPages}
      </span>
    </div>
  );
}

export function SourcePdfSection({ volume }: SourcePdfSectionProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageInput, setPageInput] = useState<string>('1');
  const [zoom, setZoom] = useState<number>(1);
  const [viewMode, setViewMode] = useState<PdfViewMode>('scroll');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [printing, setPrinting] = useState<boolean>(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(760);

  const rawBytesRef = useRef<Uint8Array | null>(null);
  const inlineScrollRef = useRef<HTMLDivElement | null>(null);
  const modalScrollRef = useRef<HTMLDivElement | null>(null);

  // Create download object URL for uploaded pdfBlob
  useEffect(() => {
    if (volume.pdfBlob) {
      const url = URL.createObjectURL(volume.pdfBlob);
      setBlobUrl(url);
      return () => {
        URL.revokeObjectURL(url);
        setBlobUrl(null);
      };
    }
    setBlobUrl(null);
  }, [volume.pdfBlob, volume.id]);

  const resolvedPdfUrl = volume.pdfUrl ? withBaseUrl(volume.pdfUrl) : null;
  const effectiveUrl = blobUrl || resolvedPdfUrl || null;

  // Load PDF bytes directly into pdfjs-dist so it renders inside the app
  useEffect(() => {
    let cancelled = false;
    let activeTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let loadedDoc: pdfjsLib.PDFDocumentProxy | null = null;

    setPdfDoc(null);
    setNumPages(0);
    setCurrentPage(1);
    setPageInput('1');
    setLoadError(null);
    setPrintError(null);
    rawBytesRef.current = null;

    if (!volume.pdfBlob && !resolvedPdfUrl) {
      setLoading(false);
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        let buffer: ArrayBuffer;
        if (volume.pdfBlob) {
          buffer = await volume.pdfBlob.arrayBuffer();
        } else if (resolvedPdfUrl) {
          const res = await fetch(resolvedPdfUrl);
          if (!res.ok) {
            throw new Error(`Berkas PDF tidak dapat dimuat (${res.status}).`);
          }
          buffer = await res.arrayBuffer();
        } else {
          return;
        }
        if (cancelled) return;

        const bytes = new Uint8Array(buffer);
        rawBytesRef.current = bytes;

        // Pass a copy so pdfjs worker transfer never detaches rawBytesRef
        activeTask = pdfjsLib.getDocument({ data: bytes.slice() });
        loadedDoc = await activeTask.promise;
        if (cancelled) {
          await loadedDoc.cleanup();
          return;
        }

        setPdfDoc(loadedDoc);
        setNumPages(loadedDoc.numPages);
      } catch (err) {
        if (cancelled) return;
        console.error('Gagal memuat PDF di dalam aplikasi:', err);
        setLoadError(
          err instanceof Error
            ? err.message
            : 'Berkas PDF gagal ditampilkan di dalam aplikasi.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();

    return () => {
      cancelled = true;
      if (activeTask) {
        void activeTask.destroy();
      } else if (loadedDoc) {
        void loadedDoc.cleanup();
      }
    };
  }, [volume.id, volume.pdfBlob, resolvedPdfUrl]);

  // Measure active reader container width responsively
  useEffect(() => {
    const target = isFullscreen ? modalScrollRef.current : inlineScrollRef.current;
    if (!target) return;

    const updateWidth = () => {
      const w = Math.floor(target.clientWidth);
      if (w > 0) setContainerWidth(Math.min(w, 960));
    };

    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(target);
    return () => ro.disconnect();
  }, [isFullscreen, pdfDoc, viewMode]);

  // Close fullscreen modal with Escape and lock body scroll
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFullscreen(false);
      } else if (e.key === 'ArrowLeft' && viewMode === 'single') {
        setCurrentPage((p) => {
          const next = Math.max(1, p - 1);
          setPageInput(String(next));
          return next;
        });
      } else if (e.key === 'ArrowRight' && viewMode === 'single') {
        setCurrentPage((p) => {
          const next = Math.min(numPages, p + 1);
          setPageInput(String(next));
          return next;
        });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen, viewMode, numPages]);

  const goToPage = useCallback(
    (page: number) => {
      if (numPages <= 0) return;
      const clamped = Math.max(1, Math.min(numPages, Math.floor(page)));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
    },
    [numPages]
  );

  const handlePrint = useCallback(async () => {
    if (!pdfDoc || printing) return;
    setPrinting(true);
    setPrintError(null);

    try {
      const pageImages: string[] = [];
      const tempCanvas = document.createElement('canvas');
      const ctx = tempCanvas.getContext('2d');
      if (!ctx) throw new Error('Kanvas cetak tidak tersedia pada peramban ini.');

      for (let i = 1; i <= pdfDoc.numPages; i++) {
        const page = await pdfDoc.getPage(i);
        const vp = page.getViewport({ scale: 2 });
        tempCanvas.width = Math.floor(vp.width);
        tempCanvas.height = Math.floor(vp.height);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
        await page.render({ canvas: tempCanvas, viewport: vp }).promise;
        pageImages.push(tempCanvas.toDataURL('image/png'));
      }

      const printFrame = document.createElement('iframe');
      printFrame.style.position = 'fixed';
      printFrame.style.right = '0';
      printFrame.style.bottom = '0';
      printFrame.style.width = '0';
      printFrame.style.height = '0';
      printFrame.style.border = '0';
      printFrame.setAttribute('aria-hidden', 'true');
      document.body.appendChild(printFrame);

      const frameDoc = printFrame.contentWindow?.document;
      if (!frameDoc) {
        printFrame.remove();
        throw new Error('Tidak dapat menyiapkan dokumen cetak.');
      }

      const safeTitle = volume.title
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');

      frameDoc.open();
      frameDoc.write(`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<title>${safeTitle}</title>
<style>
  @page { margin: 0; size: auto; }
  html, body { margin: 0; padding: 0; background: #ffffff; }
  .pdf-print-page {
    display: flex;
    justify-content: center;
    align-items: center;
    page-break-after: always;
    break-after: page;
  }
  .pdf-print-page:last-child {
    page-break-after: auto;
    break-after: auto;
  }
  .pdf-print-page img {
    width: 100%;
    height: auto;
    display: block;
  }
</style>
</head>
<body>
${pageImages
  .map(
    (src, idx) =>
      `<div class="pdf-print-page"><img src="${src}" alt="Halaman ${idx + 1}" /></div>`
  )
  .join('\n')}
</body>
</html>`);
      frameDoc.close();

      await new Promise<void>((resolve) => {
        const imgs = Array.from(frameDoc.images);
        if (imgs.length === 0) {
          resolve();
          return;
        }
        let done = 0;
        const finish = () => {
          done += 1;
          if (done >= imgs.length) resolve();
        };
        for (const img of imgs) {
          if (img.complete) finish();
          else {
            img.addEventListener('load', finish, { once: true });
            img.addEventListener('error', finish, { once: true });
          }
        }
        setTimeout(resolve, 1500);
      });

      const win = printFrame.contentWindow;
      if (win) {
        win.focus();
        win.print();
      }
      window.setTimeout(() => {
        printFrame.remove();
      }, 2000);
    } catch (err) {
      console.error('Gagal mencetak PDF:', err);
      setPrintError(
        err instanceof Error
          ? err.message
          : 'Gagal menyiapkan cetak PDF. Silakan coba unduh lalu cetak berkasnya.'
      );
    } finally {
      setPrinting(false);
    }
  }, [pdfDoc, printing, volume.title]);

  if (!effectiveUrl && !volume.pdfBlob) {
    return null;
  }

  const isHighlight =
    volume.category === 'intisari-jilid' ||
    volume.category === 'intisari-topik';
  const itemLabel =
    volume.category === 'intisari-jilid'
      ? 'Intisari Jilid'
      : volume.category === 'intisari-topik'
        ? 'Intisari Topik'
        : `Jilid ${volume.id}`;

  const downloadFileName =
    volume.pdfName ||
    `${itemLabel.replace(/\s+/g, '_')}_${volume.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.pdf`;

  const pagesToRender =
    viewMode === 'single'
      ? [currentPage]
      : Array.from({ length: numPages }, (_, i) => i + 1);

  const renderToolbar = (inModal: boolean) => (
    <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-[var(--color-hairline)] bg-[var(--color-paper-soft)]">
      {/* View mode & Page nav */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center p-0.5 rounded-lg border border-[var(--color-hairline)] bg-[var(--color-parchment)]">
          <button
            type="button"
            onClick={() => setViewMode('scroll')}
            className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'scroll'
                ? 'bg-[var(--color-paper-soft)] text-[var(--color-ink)] border border-[var(--color-hairline)]'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border border-transparent'
            }`}
            title="Gulir semua halaman"
          >
            <Rows3 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Semua</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('single')}
            className={`h-8 px-2.5 inline-flex items-center gap-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
              viewMode === 'single'
                ? 'bg-[var(--color-paper-soft)] text-[var(--color-ink)] border border-[var(--color-hairline)]'
                : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border border-transparent'
            }`}
            title="Tampilkan satu halaman"
          >
            <Square className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Per Halaman</span>
          </button>
        </div>

        {numPages > 0 && viewMode === 'single' && (
          <div className="inline-flex items-center gap-1">
            <button
              type="button"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              aria-label="Halaman sebelumnya"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--color-hairline)] bg-[var(--color-parchment)] text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Nomor halaman"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ''))}
              onBlur={() => {
                const parsed = Number(pageInput);
                goToPage(parsed > 0 ? parsed : currentPage);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const parsed = Number(pageInput);
                  goToPage(parsed > 0 ? parsed : currentPage);
                }
              }}
              className="h-8 w-11 text-center text-xs font-medium tabular-nums rounded-lg border border-[var(--color-hairline)] bg-[var(--color-paper)] text-[var(--color-ink)] focus:outline-none focus:border-[var(--color-forest)]"
            />
            <span className="text-xs text-[var(--color-ink-muted)] tabular-nums px-0.5">
              / {numPages}
            </span>
            <button
              type="button"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= numPages}
              aria-label="Halaman berikutnya"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[var(--color-hairline)] bg-[var(--color-parchment)] text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {numPages > 0 && viewMode === 'scroll' && (
          <span className="text-xs font-medium text-[var(--color-ink-muted)] tabular-nums px-1">
            {numPages} halaman
          </span>
        )}
      </div>

      {/* Zoom, Print, Download, Fullscreen */}
      <div className="flex flex-wrap items-center gap-1.5">
        <div className="inline-flex items-center rounded-lg border border-[var(--color-hairline)] bg-[var(--color-parchment)]">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))
            }
            aria-label="Perkecil tampilan PDF"
            className="h-8 w-8 inline-flex items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-paper-soft)] rounded-l-lg cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="h-8 px-2 text-xs font-medium tabular-nums text-[var(--color-ink)] hover:bg-[var(--color-paper-soft)] border-x border-[var(--color-hairline)] cursor-pointer"
            title="Kembalikan ke 100%"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))
            }
            aria-label="Perbesar tampilan PDF"
            className="h-8 w-8 inline-flex items-center justify-center text-[var(--color-ink)] hover:bg-[var(--color-paper-soft)] rounded-r-lg cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => void handlePrint()}
          disabled={!pdfDoc || printing}
          className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
        >
          {printing ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Printer className="w-3.5 h-3.5" />
          )}
          <span>{printing ? 'Menyiapkan...' : 'Cetak'}</span>
        </button>

        {effectiveUrl && (
          <a
            href={effectiveUrl}
            download={downloadFileName}
            className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-forest)] text-white text-xs font-medium hover:bg-[var(--color-forest-hover)] transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh</span>
          </a>
        )}

        <button
          type="button"
          onClick={() => setIsFullscreen((prev) => !prev)}
          aria-label={
            inModal ? 'Tutup layar penuh PDF' : 'Buka pembaca PDF layar penuh'
          }
          className="h-8 px-2.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors cursor-pointer whitespace-nowrap"
        >
          {inModal ? (
            <>
              <Minimize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tutup</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Layar Penuh</span>
            </>
          )}
        </button>
      </div>
    </div>
  );

  const renderPagesArea = (scrollRef: React.RefObject<HTMLDivElement | null>, maxHeightClass: string) => (
    <div
      ref={scrollRef}
      className={`overflow-auto bg-[var(--color-parchment)] p-4 sm:p-6 ${maxHeightClass}`}
    >
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <Loader2 className="w-7 h-7 animate-spin text-[var(--color-forest-text)] mx-auto" />
          <p className="text-sm text-[var(--color-ink-muted)]">
            Membuka dokumen PDF di dalam aplikasi...
          </p>
        </div>
      ) : loadError ? (
        <div className="py-16 text-center space-y-4 max-w-md mx-auto">
          <FileText className="w-8 h-8 text-[var(--color-ink-subtle)] mx-auto" />
          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed">
            {loadError}
          </p>
          {effectiveUrl && (
            <a
              href={effectiveUrl}
              download={downloadFileName}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[var(--color-forest)] text-white text-sm font-medium hover:bg-[var(--color-forest-hover)] transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Unduh PDF Asli</span>
            </a>
          )}
        </div>
      ) : pdfDoc ? (
        <div className="space-y-6 flex flex-col items-center">
          {pagesToRender.map((pageNum) => (
            <PdfPageCanvas
              key={`${volume.id}-${pageNum}`}
              pdfDoc={pdfDoc}
              pageNumber={pageNum}
              containerWidth={containerWidth}
              zoom={zoom}
              totalPages={numPages}
            />
          ))}
        </div>
      ) : null}
    </div>
  );

  return (
    <section
      id="naskah-sumber"
      className="pt-14 pb-16 border-t border-[var(--color-hairline)] scroll-mt-20"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-[var(--color-ink-subtle)] mb-2">
            Dokumen Asli · {itemLabel}
            {isHighlight && volume.topicTag ? ` · ${volume.topicTag}` : ''}
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--color-ink)]">
            Naskah Sumber (PDF)
          </h2>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)] max-w-2xl leading-relaxed">
            {volume.subtitle} · {volume.chapters.length} bagian · Dibaca langsung
            di dalam aplikasi beserta fitur cetak dan unduh.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            disabled={!pdfDoc}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[var(--color-forest)] text-white text-sm font-medium hover:bg-[var(--color-forest-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            <BookOpen className="w-4 h-4" />
            <span>Baca Layar Penuh</span>
          </button>

          {effectiveUrl && (
            <a
              href={effectiveUrl}
              download={downloadFileName}
              className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Unduh PDF</span>
            </a>
          )}
        </div>
      </div>

      {printError && (
        <div className="mb-4 flex items-start gap-2.5 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-4 py-3 text-sm text-[var(--color-danger)]">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{printError}</span>
        </div>
      )}

      <div className="border border-[var(--color-hairline)] rounded-xl overflow-hidden bg-[var(--color-parchment)]">
        {renderToolbar(false)}
        {renderPagesArea(inlineScrollRef, 'max-h-[700px] min-h-[340px]')}
      </div>

      {isFullscreen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-[var(--color-paper)]"
          role="dialog"
          aria-modal="true"
          aria-label={`Pembaca PDF: ${volume.title}`}
        >
          <div className="px-4 py-3 border-b border-[var(--color-hairline)] bg-[var(--color-paper-soft)] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-subtle)] truncate">
                Pembaca PDF · {itemLabel}
              </p>
              <h3 className="font-serif text-lg sm:text-xl font-semibold text-[var(--color-ink)] truncate">
                {volume.title}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-parchment)] text-xs sm:text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] cursor-pointer shrink-0"
            >
              <Minimize2 className="w-4 h-4" />
              <span>Tutup</span>
            </button>
          </div>
          {renderToolbar(true)}
          {renderPagesArea(modalScrollRef, 'flex-1')}
        </div>
      )}
    </section>
  );
}
