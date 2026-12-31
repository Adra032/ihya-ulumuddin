import { useRef, useState } from 'react';
import { AlertCircle, FileUp, Loader2 } from 'lucide-react';
import type { ScriptChapter, VolumeCategory } from '../types';

export interface ExtractedPdfResult {
  volumeTitle: string;
  volumeSubtitle: string;
  category: VolumeCategory;
  topicTag: string | null;
  hasArabic: boolean;
  chapters: ScriptChapter[];
  pdfName: string;
  pdfBlob: Blob;
}

interface VolumeUploadCardProps {
  volumeId: number | null;
  mode?: 'volume' | 'highlight';
  defaultCategory?: 'intisari-jilid' | 'intisari-topik';
  defaultTopicTag?: string;
  defaultTitle?: string;
  isReplacing?: boolean;
  onExtracted: (result: ExtractedPdfResult) => Promise<void> | void;
  onCancel?: () => void;
}

const MAX_PDF_BYTES = 20 * 1024 * 1024;

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const res = String(reader.result ?? '');
      const commaIdx = res.indexOf(',');
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res);
    };
    reader.onerror = () =>
      reject(new Error('Gagal membaca berkas PDF dari perangkat Anda.'));
    reader.readAsDataURL(file);
  });
}

export function VolumeUploadCard({
  volumeId,
  mode = 'volume',
  defaultCategory = 'intisari-jilid',
  defaultTopicTag = '',
  defaultTitle = '',
  isReplacing = false,
  onExtracted,
  onCancel,
}: VolumeUploadCardProps) {
  const isHighlight = mode === 'highlight';
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [stageText, setStageText] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  const [highlightCategory, setHighlightCategory] = useState<
    'intisari-jilid' | 'intisari-topik'
  >(defaultCategory);
  const [customTitle, setCustomTitle] = useState(defaultTitle);
  const [topicTag, setTopicTag] = useState(defaultTopicTag);

  const effectiveCategory: VolumeCategory = isHighlight
    ? highlightCategory
    : 'volume';

  const processFile = async (file: File) => {
    setError(null);

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      setError('Harap pilih berkas dengan format PDF (.pdf).');
      return;
    }

    if (file.size > MAX_PDF_BYTES) {
      setError('Ukuran berkas PDF melebihi batas maksimal 20 MB.');
      return;
    }

    setLoading(true);
    setStageText(`Membaca "${file.name}"...`);

    try {
      const base64 = await readFileAsBase64(file);
      setStageText(
        isHighlight
          ? `Menyalin naskah ${
              highlightCategory === 'intisari-jilid'
                ? 'Intisari Jilid'
                : 'Intisari Topik'
            } (termasuk huruf Arab bila ada)...`
          : `Menyalin dan menyusun struktur naskah Jilid ${volumeId ?? ''} dari PDF...`
      );

      const response = await fetch('/api/pdf/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pdfBase64: base64,
          fileName: file.name,
          volumeId: isHighlight ? null : volumeId,
          category: effectiveCategory,
          topicTag: topicTag.trim(),
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        volumeTitle?: string;
        volumeSubtitle?: string;
        hasArabic?: boolean;
        chapters?: ScriptChapter[];
        error?: string;
      } | null;

      if (!response.ok || !payload?.chapters?.length) {
        throw new Error(
          payload?.error || 'Gagal mengekstrak teks naskah dari PDF.'
        );
      }

      const fallbackTitle = file.name
        .replace(/\.pdf$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      const resolvedTitle =
        customTitle.trim() || payload.volumeTitle?.trim() || fallbackTitle;

      const resolvedSubtitle =
        payload.volumeSubtitle?.trim() ||
        (isHighlight
          ? highlightCategory === 'intisari-jilid'
            ? topicTag.trim()
              ? `Intisari Jilid · ${topicTag.trim()}`
              : 'Intisari Jilid-Jilid Ihya’ ‘Ulumiddin'
            : topicTag.trim()
              ? `Intisari Topik · ${topicTag.trim()}`
              : 'Intisari Topik Pilihan'
          : `Ringkasan Ihya’ ‘Ulumiddin Jilid ${volumeId ?? ''}`);

      await onExtracted({
        volumeTitle: resolvedTitle,
        volumeSubtitle: resolvedSubtitle,
        category: effectiveCategory,
        topicTag: isHighlight ? topicTag.trim() || null : null,
        hasArabic: Boolean(payload.hasArabic),
        chapters: payload.chapters,
        pdfName: file.name,
        pdfBlob: file.slice(0, file.size, 'application/pdf'),
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Terjadi kesalahan saat memproses berkas PDF.'
      );
    } finally {
      setLoading(false);
      setStageText('');
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    if (loading) return;
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const heading = isHighlight
    ? isReplacing
      ? `Ganti PDF ${
          highlightCategory === 'intisari-jilid'
            ? 'Intisari Jilid'
            : 'Intisari Topik'
        }`
      : 'Unggah Narasi Pilihan (PDF)'
    : isReplacing
      ? `Unggah Ulang PDF Jilid ${volumeId ?? ''}`
      : `Unggah Naskah PDF Jilid ${volumeId ?? ''}`;

  const kicker = isHighlight
    ? isReplacing
      ? 'Perbarui Narasi Pilihan'
      : 'Intisari Jilid atau Intisari Topik'
    : isReplacing
      ? `Ganti Naskah PDF · Jilid ${volumeId ?? ''}`
      : `Slot Kosong · Jilid ${volumeId ?? ''} dari 9`;

  return (
    <div className="bg-[var(--color-paper-soft)] border border-[var(--color-hairline)] rounded-xl p-8 sm:p-10">
      <div className="max-w-xl mx-auto text-center">
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-subtle)] mb-2">
          {kicker}
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--color-ink)] text-balance">
          {heading}
        </h2>
        <p className="mt-3 text-sm text-[var(--color-ink-muted)] leading-relaxed">
          Mendukung PDF berbahasa Indonesia, bahasa Arab murni, maupun campuran
          keduanya (ayat Al-Qur’an, hadits, dan doa beserta harakat). Seluruh
          teks diekstrak utuh dan siap dinarasikan maupun diunduh dalam MP3 /
          WAV.
        </p>

        {isHighlight && (
          <div className="mt-6 text-left space-y-4">
            <div>
              <span className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1.5">
                Jenis Narasi Pilihan
              </span>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[var(--color-parchment)] border border-[var(--color-hairline)]">
                {(
                  [
                    {
                      id: 'intisari-jilid',
                      label: 'Intisari Jilid-Jilid',
                    },
                    {
                      id: 'intisari-topik',
                      label: 'Intisari Topik',
                    },
                  ] as const
                ).map((opt) => {
                  const active = highlightCategory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={loading}
                      onClick={() => setHighlightCategory(opt.id)}
                      className={`h-9 px-3 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-60 ${
                        active
                          ? 'bg-[var(--color-paper-soft)] text-[var(--color-ink)] border border-[var(--color-hairline)]'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border border-transparent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="highlight-title-input"
                  className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1.5"
                >
                  Judul Pilihan (opsional)
                </label>
                <input
                  id="highlight-title-input"
                  type="text"
                  dir="auto"
                  disabled={loading}
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Otomatis dari isi PDF"
                  className="w-full h-10 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper)] px-3.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-forest)] focus:outline-none disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="highlight-tag-input"
                  className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1.5"
                >
                  {highlightCategory === 'intisari-jilid'
                    ? 'Cakupan Jilid (opsional)'
                    : 'Nama Topik (opsional)'}
                </label>
                <input
                  id="highlight-tag-input"
                  type="text"
                  dir="auto"
                  disabled={loading}
                  value={topicTag}
                  onChange={(e) => setTopicTag(e.target.value)}
                  placeholder={
                    highlightCategory === 'intisari-jilid'
                      ? 'Contoh: Jilid 1–3'
                      : 'Contoh: Sabar & Syukur'
                  }
                  className="w-full h-10 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper)] px-3.5 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-ink-subtle)] focus:border-[var(--color-forest)] focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>
          </div>
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!loading) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`mt-6 rounded-xl border border-dashed px-6 py-10 transition-colors ${
            dragging
              ? 'border-[var(--color-forest)] bg-[var(--color-forest-soft)]'
              : 'border-[var(--color-hairline-strong)] bg-[var(--color-parchment)]'
          }`}
        >
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
            }}
          />

          {loading ? (
            <div className="space-y-3">
              <Loader2 className="w-7 h-7 animate-spin text-[var(--color-forest-text)] mx-auto" />
              <p className="text-sm font-medium text-[var(--color-ink)]">
                {stageText}
              </p>
              <p className="text-xs text-[var(--color-ink-muted)]">
                Proses dapat memakan waktu beberapa detik hingga satu menit
                tergantung jumlah halaman PDF.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <FileUp className="w-8 h-8 text-[var(--color-forest-text)] mx-auto" />
              <div>
                <p className="text-sm font-medium text-[var(--color-ink)]">
                  Seret dan lepas berkas PDF di sini
                </p>
                <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                  Format .pdf · Mendukung huruf Arab &amp; Indonesia · Maks. 20
                  MB
                </p>
              </div>
              <div className="flex items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-[var(--color-forest)] text-white text-sm font-medium hover:bg-[var(--color-forest-hover)] transition-colors cursor-pointer"
                >
                  <FileUp className="w-4 h-4" />
                  <span>Pilih Berkas PDF</span>
                </button>
                {onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="h-10 px-4 inline-flex items-center rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-sm font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer"
                  >
                    Batal
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mt-5 flex items-start gap-2.5 text-left rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-4 py-3 text-sm text-[var(--color-danger)]">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  );
}
