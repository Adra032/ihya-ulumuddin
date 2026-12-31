import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import {
  DEFAULT_VOICE_SETTINGS,
  STYLE_PRESETS,
  VOICE_PROFILES,
  type GeminiVoiceId,
  type TtsModelId,
  type VoiceSettings,
} from '../types';
import {
  SAMPLE_ARABIC_AUDITION_PARAGRAPHS,
  SAMPLE_AUDITION_TEXT,
} from '../data/scriptData';

interface VoiceSettingsPanelProps {
  settings: VoiceSettings;
  onChange: (next: VoiceSettings) => void;
  disabled: boolean;
}

export function VoiceSettingsPanel({
  settings,
  onChange,
  disabled,
}: VoiceSettingsPanelProps) {
  const [sampleLoading, setSampleLoading] = useState<'id' | 'ar' | null>(null);
  const [sampleError, setSampleError] = useState<string | null>(null);
  const [sampleUrl, setSampleUrl] = useState<string | null>(null);
  const [sampleLabel, setSampleLabel] = useState<string>('');
  const [samplePlaying, setSamplePlaying] = useState(false);
  const sampleAudioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (sampleUrl) {
        URL.revokeObjectURL(sampleUrl);
      }
    };
  }, [sampleUrl]);

  const handleAudition = async (mode: 'id' | 'ar') => {
    setSampleError(null);
    setSampleLoading(mode);
    setSamplePlaying(false);

    const paragraphs =
      mode === 'ar' ? SAMPLE_ARABIC_AUDITION_PARAGRAPHS : [SAMPLE_AUDITION_TEXT];

    try {
      const response = await fetch('/api/tts/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          paragraphs,
          model: settings.model,
          voice: settings.voice,
          stylePrompt: settings.stylePrompt,
          paragraphPauseMs: settings.paragraphPauseMs,
          includeTitle: false,
        }),
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          errData?.error || 'Gagal membuat contoh suara. Coba ulangi sesaat lagi.'
        );
      }

      const blob = await response.blob();
      if (sampleUrl) {
        URL.revokeObjectURL(sampleUrl);
      }
      const nextUrl = URL.createObjectURL(blob);
      setSampleUrl(nextUrl);
      setSampleLabel(
        mode === 'ar'
          ? 'Contoh Bacaan Ayat Al-Qur’an & Hadits'
          : 'Contoh Narasi Indonesia'
      );

      window.setTimeout(() => {
        sampleAudioRef.current
          ?.play()
          .then(() => setSamplePlaying(true))
          .catch(() => setSamplePlaying(false));
      }, 60);
    } catch (err) {
      setSampleError(
        err instanceof Error ? err.message : 'Gagal membuat contoh suara.'
      );
    } finally {
      setSampleLoading(null);
    }
  };

  const toggleSamplePlay = () => {
    const el = sampleAudioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play()
        .then(() => setSamplePlaying(true))
        .catch(() => setSamplePlaying(false));
    } else {
      el.pause();
      setSamplePlaying(false);
    }
  };

  const activePreset = STYLE_PRESETS.find(
    (p) => p.prompt.trim() === settings.stylePrompt.trim()
  );

  return (
    <section
      id="pengaturan-suara"
      className="pt-14 pb-12 border-t border-[var(--color-hairline)] scroll-mt-20"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-[var(--color-ink-subtle)] mb-2">
            Konfigurasi Penutur
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--color-ink)] text-balance">
            Karakter Suara &amp; Bacaan Huruf Arab
          </h2>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)] max-w-2xl leading-relaxed">
            Dikonfigurasi untuk penutur pria dewasa berbahasa Indonesia dengan
            nada tenang, berwibawa, penuh penghayatan, serta pelafalan fasih
            untuk tulisan huruf Arab (ayat Al-Qur’an, hadits, dan doa).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleAudition('id')}
            disabled={sampleLoading !== null || disabled}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[var(--color-forest)] text-white text-sm font-medium hover:bg-[var(--color-forest-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {sampleLoading === 'id' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyiapkan...</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Uji Contoh Suara</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleAudition('ar')}
            disabled={sampleLoading !== null || disabled}
            className="h-10 px-4 inline-flex items-center gap-2 rounded-lg border border-[var(--color-forest)] bg-[var(--color-forest-soft)] text-[var(--color-forest-text)] text-sm font-medium hover:bg-[var(--color-forest)] hover:text-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {sampleLoading === 'ar' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyiapkan...</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4" />
                <span>Uji Bacaan Arab</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChange(DEFAULT_VOICE_SETTINGS)}
            disabled={disabled}
            className="h-10 px-3.5 inline-flex items-center gap-2 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {(sampleUrl || sampleError) && (
        <div className="mb-8">
          {sampleError && (
            <p className="text-sm text-[var(--color-danger)] bg-[var(--color-danger-bg)] border border-[var(--color-danger-border)] rounded-lg px-4 py-3">
              {sampleError}
            </p>
          )}
          {sampleUrl && !sampleError && (
            <div className="flex flex-wrap items-center justify-between gap-4 bg-[var(--color-parchment)] border border-[var(--color-hairline)] rounded-xl px-5 py-4">
              <audio
                ref={sampleAudioRef}
                src={sampleUrl}
                onPause={() => setSamplePlaying(false)}
                onPlay={() => setSamplePlaying(true)}
                onEnded={() => setSamplePlaying(false)}
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-[var(--color-ink)]">
                  {sampleLabel || 'Sampel Uji Suara'} — {settings.voice} (
                  {settings.model === 'gemini-3.8-flash-tts'
                    ? 'Ekspresif'
                    : 'Efisien'}
                  )
                </p>
                <p className="text-xs text-[var(--color-ink-muted)] mt-0.5 truncate max-w-2xl">
                  {sampleLabel.includes('Arab')
                    ? 'Surah Fathir: 28 & Hadits menuntut ilmu dengan lafaz huruf Arab asli.'
                    : `“${SAMPLE_AUDITION_TEXT}”`}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleSamplePlay}
                className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[var(--color-paper-soft)] border border-[var(--color-hairline-strong)] text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {samplePlaying ? (
                  <>
                    <Pause className="w-4 h-4" />
                    <span>Jeda</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" />
                    <span>Putar Ulang</span>
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Column 1: Voice persona & model */}
        <div className="lg:col-span-5 space-y-8">
          <div>
            <label className="block text-sm font-semibold text-[var(--color-ink)] mb-3">
              Model Sintesis Suara
            </label>
            <div className="space-y-2">
              {(
                [
                  {
                    id: 'gemini-3.8-flash-tts' as TtsModelId,
                    title: 'gemini-3.8-flash-tts',
                    note: 'Direkomendasikan · Desain karakter vokal mendalam & ekspresif',
                  },
                  {
                    id: 'gemini-3.8-flash-lite-tts' as TtsModelId,
                    title: 'gemini-3.8-flash-lite-tts',
                    note: 'Cepat & efisien · Cocok untuk proses massal seluruh bab',
                  },
                ] as const
              ).map((option) => {
                const selected = settings.model === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => onChange({ ...settings, model: option.id })}
                    className={`w-full text-left px-4 py-3.5 rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                      selected
                        ? 'bg-[var(--color-forest-soft)] border-[var(--color-forest)]'
                        : 'bg-[var(--color-paper-soft)] border-[var(--color-hairline)] hover:border-[var(--color-hairline-strong)]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-medium text-[var(--color-ink)]">
                        {option.title}
                      </span>
                      {selected && (
                        <span className="text-xs font-medium text-[var(--color-forest-text)]">
                          Aktif
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                      {option.note}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[var(--color-ink)] mb-3">
              Pilihan Suara Penutur
            </label>
            <div className="divide-y divide-[var(--color-hairline)] border border-[var(--color-hairline)] rounded-lg bg-[var(--color-paper-soft)] overflow-hidden">
              {VOICE_PROFILES.map((voice) => {
                const selected = settings.voice === voice.id;
                return (
                  <button
                    key={voice.id}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({
                        ...settings,
                        voice: voice.id as GeminiVoiceId,
                      })
                    }
                    className={`w-full text-left px-4 py-3 flex items-center justify-between gap-4 transition-colors cursor-pointer disabled:opacity-60 ${
                      selected
                        ? 'bg-[var(--color-forest-soft)]'
                        : 'hover:bg-[var(--color-parchment)]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold text-[var(--color-ink)]">
                          {voice.name}
                        </span>
                        {voice.recommended && (
                          <span className="text-xs text-[var(--color-bronze)]">
                            · Rekomendasi
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
                        {voice.character}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                        selected
                          ? 'text-[var(--color-forest-text)]'
                          : 'text-[var(--color-ink-subtle)]'
                      }`}
                    >
                      {selected ? 'Dipilih' : 'Pilih'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Column 2: Style prompt & pacing */}
        <div className="lg:col-span-7 space-y-8">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <label
                htmlFor="style-prompt"
                className="text-sm font-semibold text-[var(--color-ink)]"
              >
                Arahan Gaya Bicara &amp; Intonasi
              </label>
              <span className="text-xs text-[var(--color-ink-subtle)]">
                Bahasa Indonesia · id-ID
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[var(--color-parchment)] border border-[var(--color-hairline)] mb-3">
              {STYLE_PRESETS.map((preset) => {
                const isActive = activePreset?.id === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      onChange({ ...settings, stylePrompt: preset.prompt })
                    }
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
                      isActive
                        ? 'bg-[var(--color-paper-soft)] text-[var(--color-ink)] border border-[var(--color-hairline)]'
                        : 'text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] border border-transparent'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            <textarea
              id="style-prompt"
              rows={5}
              value={settings.stylePrompt}
              disabled={disabled}
              onChange={(e) =>
                onChange({ ...settings, stylePrompt: e.target.value })
              }
              className="w-full rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] px-4 py-3 text-sm text-[var(--color-ink)] leading-relaxed focus:border-[var(--color-forest)] focus:outline-none disabled:opacity-60"
              placeholder="Tuliskan arahan karakter suara, tempo, dan penghayatan..."
            />
            {activePreset && (
              <p className="text-xs text-[var(--color-ink-muted)] mt-2">
                {activePreset.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2 border-t border-[var(--color-hairline)]">
            <div>
              <label
                htmlFor="paragraph-pause"
                className="flex items-center justify-between text-sm font-medium text-[var(--color-ink)] mb-2"
              >
                <span>Jeda Antar Paragraf</span>
                <span className="font-mono text-xs tabular-nums text-[var(--color-ink-muted)]">
                  {settings.paragraphPauseMs} ms
                </span>
              </label>
              <input
                id="paragraph-pause"
                type="range"
                min={250}
                max={1200}
                step={50}
                value={settings.paragraphPauseMs}
                disabled={disabled}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    paragraphPauseMs: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--color-forest)]"
              />
              <p className="text-xs text-[var(--color-ink-subtle)] mt-1.5">
                Memberi ruang bernapas dan perenungan di setiap paragraf baru.
              </p>
            </div>

            <div>
              <label
                htmlFor="chapter-pause"
                className="flex items-center justify-between text-sm font-medium text-[var(--color-ink)] mb-2"
              >
                <span>Jeda Antar Bab (Master WAV)</span>
                <span className="font-mono text-xs tabular-nums text-[var(--color-ink-muted)]">
                  {settings.interChapterPauseSec.toFixed(1)} dtk
                </span>
              </label>
              <input
                id="chapter-pause"
                type="range"
                min={0.5}
                max={3.0}
                step={0.1}
                value={settings.interChapterPauseSec}
                disabled={disabled}
                onChange={(e) =>
                  onChange({
                    ...settings,
                    interChapterPauseSec: Number(e.target.value),
                  })
                }
                className="w-full accent-[var(--color-forest)]"
              />
              <p className="text-xs text-[var(--color-ink-subtle)] mt-1.5">
                Durasi hening saat seluruh bab digabungkan menjadi satu berkas.
              </p>
            </div>
          </div>

          <label className="flex items-start gap-3 pt-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.includeChapterTitle}
              disabled={disabled}
              onChange={(e) =>
                onChange({
                  ...settings,
                  includeChapterTitle: e.target.checked,
                })
              }
              className="mt-1 h-4 w-4 accent-[var(--color-forest)] rounded"
            />
            <span className="text-sm text-[var(--color-ink)]">
              <span className="font-medium">
                Bacakan nomor dan judul bagian di awal rekaman
              </span>
              <span className="block text-xs text-[var(--color-ink-muted)] mt-0.5">
                Contoh: “Bagian 3. Keutamaan ilmu.” Memudahkan pendengar
                mengikuti alur saat memutar file gabungan 20 menit.
              </span>
            </span>
          </label>
        </div>
      </div>
    </section>
  );
}
