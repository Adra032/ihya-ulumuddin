import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { GeneratedChapterAudio } from '../types';
import { formatFileSize, formatTime } from '../utils/audioUtils';

interface WaveformPlayerProps {
  audioRecord: GeneratedChapterAudio;
  chapterTitle: string;
  autoPlaySignal: number;
  continuousPlay: boolean;
  onPlaybackEnded: () => void;
  onPlayingChange?: (playing: boolean) => void;
}

const PLAYBACK_RATES = [0.85, 1, 1.15, 1.25] as const;

export function WaveformPlayer({
  audioRecord,
  chapterTitle,
  autoPlaySignal,
  continuousPlay,
  onPlaybackEnded,
  onPlayingChange,
}: WaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const lastAutoPlayRef = useRef<number>(0);
  const onPlayingChangeRef = useRef(onPlayingChange);
  onPlayingChangeRef.current = onPlayingChange;

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(audioRecord.durationSec);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [isMuted, setIsMuted] = useState(false);

  const audioSrc = useMemo(() => {
    if (audioRecord.audioUrl) return audioRecord.audioUrl;
    if (audioRecord.blob) return URL.createObjectURL(audioRecord.blob);
    return '';
  }, [audioRecord.audioUrl, audioRecord.blob]);

  const isBlobUrl = Boolean(!audioRecord.audioUrl && audioRecord.blob);

  useEffect(() => {
    setDuration(audioRecord.durationSec);
    setCurrentTime(0);
    setIsPlaying(false);
    return () => {
      if (isBlobUrl && audioSrc) {
        URL.revokeObjectURL(audioSrc);
      }
    };
  }, [audioSrc, isBlobUrl, audioRecord.durationSec]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = playbackRate;
  }, [playbackRate, audioSrc]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.muted = isMuted;
  }, [isMuted, audioSrc]);

  useEffect(() => {
    onPlayingChangeRef.current?.(isPlaying);
  }, [isPlaying]);

  useEffect(() => {
    if (autoPlaySignal > 0 && autoPlaySignal !== lastAutoPlayRef.current) {
      lastAutoPlayRef.current = autoPlaySignal;
      const el = audioRef.current;
      if (el) {
        el.currentTime = 0;
        el.play()
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
  }, [autoPlaySignal, audioSrc]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    } else {
      el.pause();
      setIsPlaying(false);
    }
  };

  const seekBy = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    const next = Math.max(0, Math.min(el.duration || duration, el.currentTime + delta));
    el.currentTime = next;
    setCurrentTime(next);
  };

  const handleWaveformClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = audioRef.current;
    if (!el) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const targetTime = ratio * (el.duration || duration);
    el.currentTime = targetTime;
    setCurrentTime(targetTime);
  };

  const handleRangeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = audioRef.current;
    if (!el) return;
    const next = Number(e.target.value);
    el.currentTime = next;
    setCurrentTime(next);
  };

  const progressRatio = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const peaks =
    audioRecord.peaks && audioRecord.peaks.length > 0
      ? audioRecord.peaks
      : Array.from({ length: 84 }, () => 0.25);

  return (
    <div className="bg-[var(--color-parchment)] border border-[var(--color-hairline)] rounded-xl p-5 sm:p-6">
      <audio
        ref={audioRef}
        src={audioSrc}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => {
          setCurrentTime(e.currentTarget.currentTime);
        }}
        onPause={() => setIsPlaying(false)}
        onPlay={() => setIsPlaying(true)}
        onEnded={() => {
          setIsPlaying(false);
          if (continuousPlay) {
            onPlaybackEnded();
          }
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 text-xs text-[var(--color-ink-muted)]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-medium text-[var(--color-ink)] truncate">
            {chapterTitle}
          </span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap">Suara {audioRecord.voice}</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap tabular-nums font-mono">
            {audioRecord.mimeType === 'audio/mpeg'
              ? '128 kbps MP3'
              : `${Math.round(audioRecord.sampleRate / 1000)} kHz WAV`}
          </span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap tabular-nums font-mono">
            {formatFileSize(audioRecord.sizeBytes)}
          </span>
        </div>

        <div className="font-mono tabular-nums text-[var(--color-ink)] whitespace-nowrap">
          {formatTime(currentTime)} / {formatTime(duration)}
        </div>
      </div>

      {/* Interactive waveform visualization derived from actual WAV PCM samples */}
      <div
        role="presentation"
        onClick={handleWaveformClick}
        className="relative h-20 w-full flex items-center gap-[3px] cursor-pointer select-none mb-2"
        title="Klik untuk melompat ke posisi waktu tertentu"
      >
        {peaks.map((amp, idx) => {
          const barProgress = (idx + 0.5) / peaks.length;
          const isPlayed = barProgress <= progressRatio;
          const heightPct = Math.max(12, Math.round(amp * 100));
          return (
            <span
              key={idx}
              style={{ height: `${heightPct}%` }}
              className={`flex-1 rounded-[2px] transition-colors duration-150 ${
                isPlayed
                  ? 'bg-[var(--color-forest)]'
                  : 'bg-[var(--color-hairline-strong)]'
              }`}
            />
          );
        })}
      </div>

      <input
        type="range"
        min={0}
        max={duration || 1}
        step={0.1}
        value={Math.min(currentTime, duration || 1)}
        onChange={handleRangeChange}
        aria-label={`Posisi putar audio ${chapterTitle}`}
        className="sr-only"
      />

      <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--color-hairline)]">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => seekBy(-10)}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors cursor-pointer"
            aria-label="Mundur 10 detik"
            title="Mundur 10 detik"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            className="h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-[var(--color-forest)] text-white text-sm font-medium hover:bg-[var(--color-forest-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            aria-label={isPlaying ? 'Jeda audio' : 'Putar audio'}
          >
            {isPlaying ? (
              <>
                <Pause className="w-4 h-4" />
                <span>Jeda</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                <span>Putar</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => seekBy(10)}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors cursor-pointer"
            aria-label="Maju 10 detik"
            title="Maju 10 detik"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-[var(--color-paper)] border border-[var(--color-hairline)]"
            role="group"
            aria-label="Kecepatan putar"
          >
            {PLAYBACK_RATES.map((rate) => {
              const active = playbackRate === rate;
              return (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--color-paper-soft)] text-[var(--color-ink)] font-medium border border-[var(--color-hairline)]'
                      : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border border-transparent'
                  }`}
                >
                  {rate}x
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setIsMuted((prev) => !prev)}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors cursor-pointer"
            aria-label={isMuted ? 'Aktifkan suara' : 'Bisukan suara'}
            title={isMuted ? 'Aktifkan suara' : 'Bisukan suara'}
          >
            {isMuted ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
