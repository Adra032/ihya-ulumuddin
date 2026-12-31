import { useState } from 'react';
import { Plus, Upload } from 'lucide-react';
import type { GeneratedChapterAudio, VolumeRecord } from '../types';

interface VolumeLibraryBarProps {
  volumes: VolumeRecord[];
  highlights: VolumeRecord[];
  activeVolumeId: number;
  creatingHighlight: boolean;
  allAudioMap: Record<number, Record<number, GeneratedChapterAudio>>;
  onSelectVolume: (volumeId: number) => void;
  onStartUploadHighlight: () => void;
  disabled?: boolean;
}

type HighlightFilter = 'all' | 'intisari-jilid' | 'intisari-topik';

export function VolumeLibraryBar({
  volumes,
  highlights,
  activeVolumeId,
  creatingHighlight,
  allAudioMap,
  onSelectVolume,
  onStartUploadHighlight,
  disabled,
}: VolumeLibraryBarProps) {
  const [filter, setFilter] = useState<HighlightFilter>('all');

  const filteredHighlights = highlights.filter((item) => {
    if (filter === 'all') return true;
    return item.category === filter;
  });

  const volumeWithScriptCount = volumes.filter(
    (v) => v.chapters.length > 0
  ).length;

  return (
    <section
      id="koleksi-jilid"
      className="pt-8 pb-6 border-b border-[var(--color-hairline)] scroll-mt-16 space-y-6"
    >
      {/* Koleksi 9 Jilid */}
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-3 mb-4">
          <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-subtle)]">
            Koleksi 9 Jilid — Ihya’ ‘Ulumiddin
          </h2>
          <span className="text-xs text-[var(--color-ink-muted)] tabular-nums">
            {volumeWithScriptCount} dari 9 jilid memiliki naskah PDF
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-2">
          {volumes.map((volume) => {
            const isActive = !creatingHighlight && volume.id === activeVolumeId;
            const hasScript = volume.chapters.length > 0;
            const audioCount = hasScript
              ? volume.chapters.filter((ch) =>
                  Boolean(allAudioMap[volume.id]?.[ch.id])
                ).length
              : 0;

            return (
              <button
                key={volume.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectVolume(volume.id)}
                className={`group text-left rounded-lg border px-3 py-2.5 transition-colors cursor-pointer disabled:opacity-60 min-w-0 ${
                  isActive
                    ? 'bg-[var(--color-forest-soft)] border-[var(--color-forest)]'
                    : hasScript
                      ? 'bg-[var(--color-paper-soft)] border-[var(--color-hairline)] hover:border-[var(--color-hairline-strong)] hover:bg-[var(--color-parchment)]'
                      : 'bg-transparent border-dashed border-[var(--color-hairline-strong)] hover:bg-[var(--color-parchment)]'
                }`}
                title={`Jilid ${volume.id}: ${volume.title}`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span
                    className={`font-mono text-xs tabular-nums font-medium whitespace-nowrap ${
                      isActive
                        ? 'text-[var(--color-forest-text)]'
                        : 'text-[var(--color-ink-subtle)]'
                    }`}
                  >
                    Jilid {volume.id}
                  </span>
                  {!hasScript && (
                    <Upload className="w-3 h-3 text-[var(--color-ink-subtle)] shrink-0" />
                  )}
                </div>

                <p
                  className={`mt-1 text-xs font-semibold truncate ${
                    hasScript
                      ? 'text-[var(--color-ink)]'
                      : 'text-[var(--color-ink-subtle)] font-normal'
                  }`}
                >
                  {hasScript ? volume.title : 'Unggah PDF'}
                </p>

                <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)] tabular-nums truncate">
                  {hasScript
                    ? audioCount === volume.chapters.length
                      ? volume.embeddedMasterMp3Url
                        ? `MP3 Siap (${audioCount})`
                        : `Lengkap (${audioCount})`
                      : `${audioCount}/${volume.chapters.length} siap`
                    : 'Kosong'}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Narasi Pilihan: Intisari Jilid & Intisari Topik */}
      <div className="pt-5 border-t border-[var(--color-hairline)]">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h2 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-subtle)]">
              Narasi Pilihan · Intisari Jilid &amp; Topik
            </h2>
            {highlights.length > 0 && (
              <div
                className="flex items-center gap-1 p-0.5 rounded-md bg-[var(--color-parchment)] border border-[var(--color-hairline)]"
                role="tablist"
                aria-label="Filter narasi pilihan"
              >
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'intisari-jilid', label: 'Intisari Jilid' },
                    { id: 'intisari-topik', label: 'Intisari Topik' },
                  ] as const
                ).map((tab) => {
                  const active = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setFilter(tab.id)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[var(--color-paper-soft)] text-[var(--color-ink)]'
                          : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={disabled}
            onClick={onStartUploadHighlight}
            className={`h-8 px-3.5 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50 ${
              creatingHighlight
                ? 'bg-[var(--color-forest)] border-[var(--color-forest)] text-white'
                : 'border-[var(--color-forest)] bg-[var(--color-forest-soft)] text-[var(--color-forest-text)] hover:bg-[var(--color-forest)] hover:text-white'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Unggah Narasi Pilihan (PDF)</span>
          </button>
        </div>

        {highlights.length === 0 ? (
          <p className="text-xs text-[var(--color-ink-muted)]">
            Belum ada narasi pilihan. Klik{' '}
            <button
              type="button"
              disabled={disabled}
              onClick={onStartUploadHighlight}
              className="font-medium text-[var(--color-forest-text)] hover:underline cursor-pointer"
            >
              Unggah Narasi Pilihan (PDF)
            </button>{' '}
            untuk menambahkan intisari dari jilid-jilid atau intisari topik
            tertentu (mendukung PDF berbahasa Arab &amp; Indonesia).
          </p>
        ) : filteredHighlights.length === 0 ? (
          <p className="text-xs text-[var(--color-ink-muted)]">
            Tidak ada narasi pilihan pada kategori ini.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {filteredHighlights.map((item) => {
              const isActive = !creatingHighlight && item.id === activeVolumeId;
              const audioCount = item.chapters.filter((ch) =>
                Boolean(allAudioMap[item.id]?.[ch.id])
              ).length;
              const categoryLabel =
                item.category === 'intisari-jilid'
                  ? 'Intisari Jilid'
                  : 'Intisari Topik';

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={disabled}
                  onClick={() => onSelectVolume(item.id)}
                  className={`text-left rounded-lg border px-3.5 py-3 transition-colors cursor-pointer disabled:opacity-60 min-w-0 ${
                    isActive
                      ? 'bg-[var(--color-forest-soft)] border-[var(--color-forest)]'
                      : 'bg-[var(--color-paper-soft)] border-[var(--color-hairline)] hover:border-[var(--color-hairline-strong)] hover:bg-[var(--color-parchment)]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-ink-subtle)] truncate">
                    <span
                      className={
                        isActive
                          ? 'text-[var(--color-forest-text)] font-medium'
                          : 'font-medium'
                      }
                    >
                      {categoryLabel}
                    </span>
                    {item.topicTag && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{item.topicTag}</span>
                      </>
                    )}
                    {item.hasArabic && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--color-bronze)] whitespace-nowrap shrink-0">
                          Arab
                        </span>
                      </>
                    )}
                  </div>

                  <p
                    dir="auto"
                    className="mt-1 text-sm font-semibold text-[var(--color-ink)] truncate"
                  >
                    {item.title}
                  </p>

                  <p className="mt-0.5 text-[11px] text-[var(--color-ink-muted)] tabular-nums truncate">
                    {item.chapters.length > 0 &&
                    audioCount === item.chapters.length
                      ? item.embeddedMasterMp3Url
                        ? `Audio Siap (${audioCount} bagian · MP3)`
                        : `Lengkap (${audioCount} bagian)`
                      : `${audioCount}/${item.chapters.length} bagian siap`}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
