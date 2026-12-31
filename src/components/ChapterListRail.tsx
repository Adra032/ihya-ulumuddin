import { AlertCircle, Check, Loader2, Play, Plus, Sparkles } from 'lucide-react';
import type {
  ChapterStatus,
  GeneratedChapterAudio,
  ScriptChapter,
} from '../types';
import { formatTime } from '../utils/audioUtils';

interface ChapterListRailProps {
  chapters: ScriptChapter[];
  selectedChapterId: number;
  audioMap: Record<number, GeneratedChapterAudio>;
  statusMap: Record<number, ChapterStatus>;
  playingChapterId: number | null;
  onSelectChapter: (chapterId: number) => void;
  onQuickPlay: (chapterId: number) => void;
  onGenerateOne: (chapterId: number) => void;
  onAddChapter?: () => void;
  batchRunning: boolean;
}

export function ChapterListRail({
  chapters,
  selectedChapterId,
  audioMap,
  statusMap,
  playingChapterId,
  onSelectChapter,
  onQuickPlay,
  onGenerateOne,
  onAddChapter,
  batchRunning,
}: ChapterListRailProps) {
  const readyCount = Object.keys(audioMap).length;

  return (
    <aside
      id="daftar-bab"
      className="bg-[var(--color-paper-soft)] border border-[var(--color-hairline)] rounded-xl overflow-hidden scroll-mt-20"
    >
      <div className="px-5 py-4 border-b border-[var(--color-hairline)] flex items-baseline justify-between gap-4">
        <h2 className="font-serif text-xl font-semibold text-[var(--color-ink)]">
          Daftar Bagian
        </h2>
        <span className="text-xs font-mono tabular-nums text-[var(--color-ink-muted)] whitespace-nowrap">
          {readyCount}/{chapters.length} selesai
        </span>
      </div>

      <div className="divide-y divide-[var(--color-hairline)] max-h-[680px] overflow-y-auto">
        {chapters.map((chapter) => {
          const isSelected = chapter.id === selectedChapterId;
          const audio = audioMap[chapter.id];
          const status: ChapterStatus =
            statusMap[chapter.id] ?? (audio ? 'ready' : 'idle');
          const isPlayingThis = playingChapterId === chapter.id;

          return (
            <div
              key={chapter.id}
              className={`group flex items-center gap-3 px-5 py-3.5 transition-colors ${
                isSelected
                  ? 'bg-[var(--color-forest-soft)]'
                  : 'hover:bg-[var(--color-parchment)]'
              }`}
            >
              <button
                type="button"
                onClick={() => onSelectChapter(chapter.id)}
                className="flex-1 min-w-0 text-left cursor-pointer"
              >
                <div className="flex items-baseline gap-2.5">
                  <span
                    className={`font-mono text-xs tabular-nums shrink-0 ${
                      isSelected
                        ? 'text-[var(--color-forest-text)] font-medium'
                        : 'text-[var(--color-ink-subtle)]'
                    }`}
                  >
                    {chapter.numberLabel}.
                  </span>
                  <span
                    className={`text-sm truncate ${
                      isSelected
                        ? 'font-semibold text-[var(--color-ink)]'
                        : 'font-medium text-[var(--color-ink)]'
                    }`}
                  >
                    {chapter.title}
                  </span>
                </div>

                <div className="mt-1 pl-7 flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                  <span className="font-mono tabular-nums whitespace-nowrap">
                    {chapter.timeRange}
                  </span>
                  <span aria-hidden="true">·</span>
                  {status === 'generating' && (
                    <span className="inline-flex items-center gap-1 text-[var(--color-bronze)] whitespace-nowrap">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      Memproses...
                    </span>
                  )}
                  {status === 'error' && (
                    <span className="inline-flex items-center gap-1 text-[var(--color-danger)] whitespace-nowrap">
                      <AlertCircle className="w-3 h-3" />
                      Gagal dibuat
                    </span>
                  )}
                  {status === 'ready' && audio && (
                    <span className="inline-flex items-center gap-1 text-[var(--color-forest-text)] font-medium whitespace-nowrap tabular-nums">
                      <Check className="w-3 h-3" />
                      {isPlayingThis
                        ? 'Diputar'
                        : `Siap (${formatTime(audio.durationSec)})`}
                    </span>
                  )}
                  {status === 'idle' && (
                    <span className="text-[var(--color-ink-subtle)] whitespace-nowrap">
                      Belum dibuat
                    </span>
                  )}
                </div>
              </button>

              <div className="shrink-0">
                {status === 'generating' ? (
                  <span className="h-9 w-9 inline-flex items-center justify-center text-[var(--color-bronze)]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                  </span>
                ) : audio ? (
                  <button
                    type="button"
                    onClick={() => onQuickPlay(chapter.id)}
                    className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-[var(--color-forest-text)] hover:border-[var(--color-forest-text)] transition-colors cursor-pointer"
                    aria-label={`Putar bagian ${chapter.numberLabel} ${chapter.title}`}
                    title="Putar bagian ini"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={batchRunning}
                    onClick={() => onGenerateOne(chapter.id)}
                    className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-transparent text-[var(--color-ink-subtle)] hover:border-[var(--color-hairline-strong)] hover:bg-[var(--color-paper-soft)] hover:text-[var(--color-ink)] disabled:opacity-40 transition-colors cursor-pointer"
                    aria-label={`Buat audio bagian ${chapter.numberLabel} ${chapter.title}`}
                    title="Buat audio bagian ini"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {onAddChapter && (
        <div className="px-5 py-3 border-t border-[var(--color-hairline)] bg-[var(--color-paper)]">
          <button
            type="button"
            disabled={batchRunning}
            onClick={onAddChapter}
            className="w-full h-9 inline-flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--color-hairline-strong)] text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-forest-text)] hover:border-[var(--color-forest-text)] hover:bg-[var(--color-forest-soft)] disabled:opacity-50 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Bagian Baru</span>
          </button>
        </div>
      )}
    </aside>
  );
}
