import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  FileUp,
  Loader2,
  Mic,
  Moon,
  Play,
  RotateCcw,
  Square,
  Sun,
  Trash2,
} from 'lucide-react';
import { JILID_1_EMBEDDED_VOLUME } from './data/jilid1EmbeddedData';
import { JILID_2_EMBEDDED_VOLUME } from './data/jilid2EmbeddedData';
import { JILID_3_EMBEDDED_VOLUME } from './data/jilid3EmbeddedData';
import { JILID_5_EMBEDDED_VOLUME } from './data/jilid5EmbeddedData';
import { JILID_6_EMBEDDED_VOLUME } from './data/jilid6EmbeddedData';
import { JILID_7_EMBEDDED_VOLUME } from './data/jilid7EmbeddedData';
import { JILID_8_EMBEDDED_VOLUME } from './data/jilid8EmbeddedData';
import { JILID_9_EMBEDDED_VOLUME } from './data/jilid9EmbeddedData';
import {
  KEAJAIBAN_KALBU_VOLUME,
  KEAJAIBAN_KALBU_VOLUME_ID,
} from './data/keajaibanKalbuData';
import {
  RAHASIA_BERSUCI_VOLUME,
  RAHASIA_BERSUCI_VOLUME_ID,
} from './data/rahasiaBersuciData';
import {
  RAHASIA_SHALAT_VOLUME,
  RAHASIA_SHALAT_VOLUME_ID,
} from './data/rahasiaShalatData';
import {
  RAHASIA_ZAKAT_VOLUME,
  RAHASIA_ZAKAT_VOLUME_ID,
} from './data/rahasiaZakatData';
import {
  RAHASIA_PUASA_VOLUME,
  RAHASIA_PUASA_VOLUME_ID,
} from './data/rahasiaPuasaData';
import {
  RAHASIA_HAJI_VOLUME,
  RAHASIA_HAJI_VOLUME_ID,
} from './data/rahasiaHajiData';
import {
  RAHASIA_QURAN_VOLUME,
  RAHASIA_QURAN_VOLUME_ID,
} from './data/rahasiaQuranData';
import {
  RAHASIA_DZIKIR_VOLUME,
  RAHASIA_DZIKIR_VOLUME_ID,
} from './data/rahasiaDzikirData';
import {
  RAHASIA_WAKTU_VOLUME,
  RAHASIA_WAKTU_VOLUME_ID,
} from './data/rahasiaWaktuData';
import {
  TAKABUR_UJUB_VOLUME,
  TAKABUR_UJUB_VOLUME_ID,
} from './data/takaburUjubData';
import {
  TOBAT_VOLUME,
  TOBAT_VOLUME_ID,
} from './data/tobatData';
import {
  DEFAULT_VOICE_SETTINGS,
  SOURCE_PDF_PATH,
  TOTAL_VOLUMES,
  type ChapterStatus,
  type GeneratedChapterAudio,
  type VolumeRecord,
  type VoiceSettings,
} from './types';
import {
  clearVolumeAudioFromDb,
  convertWavBlobToMp3,
  countWords,
  deleteVolumeRecordFromDb,
  extractWaveformPeaks,
  formatFileSize,
  formatTime,
  loadAllVolumeAudioFromDb,
  loadAllVolumesFromDb,
  mergeWavBlobs,
  mergeWavBlobsToMp3,
  parseWavBuffer,
  saveVolumeAudioToDb,
  saveVolumeRecordToDb,
  triggerDownload,
} from './utils/audioUtils';
import { withBaseUrl } from './utils/urlUtils';
import { ChapterListRail } from './components/ChapterListRail';
import { VolumeLibraryBar } from './components/VolumeLibraryBar';
import {
  VolumeUploadCard,
  type ExtractedPdfResult,
} from './components/VolumeUploadCard';
import { WaveformPlayer } from './components/WaveformPlayer';
import { VoiceSettingsPanel } from './components/VoiceSettingsPanel';
import { SourcePdfSection } from './components/SourcePdfSection';
import { BidiParagraph, hasArabicChars } from './components/BidiText';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEY_SETTINGS = 'ilmu_keyakinan_voice_settings_v1';
const STORAGE_KEY_EDITS_V2 = 'ilmu_keyakinan_script_edits_v2';
const LEGACY_STORAGE_KEY_EDITS = 'ilmu_keyakinan_script_edits_v1';

const BUILT_IN_VOLUME_1: VolumeRecord = JILID_1_EMBEDDED_VOLUME;

const BUILT_IN_EMBEDDED_VOLUMES: Record<number, VolumeRecord> = {
  1: JILID_1_EMBEDDED_VOLUME,
  2: JILID_2_EMBEDDED_VOLUME,
  3: JILID_3_EMBEDDED_VOLUME,
  [KEAJAIBAN_KALBU_VOLUME_ID]: KEAJAIBAN_KALBU_VOLUME,
  5: JILID_5_EMBEDDED_VOLUME,
  6: JILID_6_EMBEDDED_VOLUME,
  7: JILID_7_EMBEDDED_VOLUME,
  8: JILID_8_EMBEDDED_VOLUME,
  9: JILID_9_EMBEDDED_VOLUME,
  [RAHASIA_BERSUCI_VOLUME_ID]: RAHASIA_BERSUCI_VOLUME,
  [RAHASIA_SHALAT_VOLUME_ID]: RAHASIA_SHALAT_VOLUME,
  [RAHASIA_ZAKAT_VOLUME_ID]: RAHASIA_ZAKAT_VOLUME,
  [RAHASIA_PUASA_VOLUME_ID]: RAHASIA_PUASA_VOLUME,
  [RAHASIA_HAJI_VOLUME_ID]: RAHASIA_HAJI_VOLUME,
  [RAHASIA_QURAN_VOLUME_ID]: RAHASIA_QURAN_VOLUME,
  [RAHASIA_DZIKIR_VOLUME_ID]: RAHASIA_DZIKIR_VOLUME,
  [RAHASIA_WAKTU_VOLUME_ID]: RAHASIA_WAKTU_VOLUME,
  [TAKABUR_UJUB_VOLUME_ID]: TAKABUR_UJUB_VOLUME,
  [TOBAT_VOLUME_ID]: TOBAT_VOLUME,
};

function createEmptyVolume(id: number): VolumeRecord {
  return {
    id,
    title: `Jilid ${id}`,
    subtitle: `Ringkasan Ihya’ ‘Ulumiddin Jilid ${id}`,
    pdfName: null,
    pdfUrl: null,
    pdfBlob: null,
    pdfPageCount: null,
    chapters: [],
    isBuiltIn: false,
    updatedAt: 0,
  };
}

function buildInitialVolumes(): Record<number, VolumeRecord> {
  const map: Record<number, VolumeRecord> = {
    1: BUILT_IN_VOLUME_1,
    2: JILID_2_EMBEDDED_VOLUME,
    3: JILID_3_EMBEDDED_VOLUME,
    [KEAJAIBAN_KALBU_VOLUME_ID]: KEAJAIBAN_KALBU_VOLUME,
    5: JILID_5_EMBEDDED_VOLUME,
    6: JILID_6_EMBEDDED_VOLUME,
    7: JILID_7_EMBEDDED_VOLUME,
    8: JILID_8_EMBEDDED_VOLUME,
    9: JILID_9_EMBEDDED_VOLUME,
    [RAHASIA_BERSUCI_VOLUME_ID]: RAHASIA_BERSUCI_VOLUME,
    [RAHASIA_SHALAT_VOLUME_ID]: RAHASIA_SHALAT_VOLUME,
    [RAHASIA_ZAKAT_VOLUME_ID]: RAHASIA_ZAKAT_VOLUME,
    [RAHASIA_PUASA_VOLUME_ID]: RAHASIA_PUASA_VOLUME,
    [RAHASIA_HAJI_VOLUME_ID]: RAHASIA_HAJI_VOLUME,
    [RAHASIA_QURAN_VOLUME_ID]: RAHASIA_QURAN_VOLUME,
    [RAHASIA_DZIKIR_VOLUME_ID]: RAHASIA_DZIKIR_VOLUME,
    [RAHASIA_WAKTU_VOLUME_ID]: RAHASIA_WAKTU_VOLUME,
    [TAKABUR_UJUB_VOLUME_ID]: TAKABUR_UJUB_VOLUME,
    [TOBAT_VOLUME_ID]: TOBAT_VOLUME,
  };
  for (let i = 2; i <= TOTAL_VOLUMES; i++) {
    if (!map[i]) {
      map[i] = createEmptyVolume(i);
    }
  }
  return map;
}

function buildEmbeddedAudioForVolume(
  volume: VolumeRecord
): Record<number, GeneratedChapterAudio> {
  const map: Record<number, GeneratedChapterAudio> = {};
  for (const ch of volume.chapters) {
    if (ch.embeddedAudioUrl) {
      map[ch.id] = {
        key: `${volume.id}:${ch.id}`,
        volumeId: volume.id,
        chapterId: ch.id,
        blob: null,
        audioUrl: withBaseUrl(ch.embeddedAudioUrl),
        mimeType: 'audio/mpeg',
        isEmbedded: true,
        durationSec: ch.embeddedDurationSec ?? ch.estimatedSeconds,
        sizeBytes: ch.embeddedSizeBytes ?? 0,
        sampleRate: 24000,
        voice: 'Charon',
        model: 'gemini-3.8-flash-lite-tts',
        generatedAt: volume.updatedAt || 0,
        peaks: ch.embeddedPeaks ?? [],
      };
    }
  }
  return map;
}

function triggerUrlDownload(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function loadInitialSettings(): VoiceSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return DEFAULT_VOICE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<VoiceSettings>;
    return {
      ...DEFAULT_VOICE_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_VOICE_SETTINGS;
  }
}

function loadInitialEdits(): Record<string, string[]> {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_EDITS_V2);
    if (rawV2) {
      return JSON.parse(rawV2) as Record<string, string[]>;
    }
    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY_EDITS);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy) as Record<string, string[]>;
      const migrated: Record<string, string[]> = {};
      for (const [chapterId, paras] of Object.entries(legacy)) {
        migrated[`1:${chapterId}`] = paras;
      }
      return migrated;
    }
  } catch {
    // Ignore storage read errors
  }
  return {};
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 60);
}

function isHighlightVolume(volume: VolumeRecord): boolean {
  return (
    volume.category === 'intisari-jilid' ||
    volume.category === 'intisari-topik' ||
    volume.id >= 100
  );
}

function getVolumeShortLabel(volume: VolumeRecord): string {
  if (volume.category === 'intisari-jilid') return 'Intisari Jilid';
  if (volume.category === 'intisari-topik') return 'Intisari Topik';
  return `Jilid ${volume.id}`;
}

function getVolumeFilePrefix(volume: VolumeRecord): string {
  if (volume.category === 'intisari-jilid') return 'Intisari_Jilid';
  if (volume.category === 'intisari-topik') return 'Intisari_Topik';
  return `Ringkasan_Jilid_${volume.id}`;
}

const STORAGE_KEY_THEME = 'listen_ihya_theme_v1';

type ReaderTheme = 'sepia' | 'dark';

function loadInitialTheme(): ReaderTheme {
  try {
    return localStorage.getItem(STORAGE_KEY_THEME) === 'dark' ? 'dark' : 'sepia';
  } catch {
    return 'sepia';
  }
}

export default function App() {
  const [theme, setTheme] = useState<ReaderTheme>(loadInitialTheme);
  const [volumesMap, setVolumesMap] =
    useState<Record<number, VolumeRecord>>(buildInitialVolumes);
  const [activeVolumeId, setActiveVolumeId] = useState<number>(
    RAHASIA_DZIKIR_VOLUME_ID
  );
  const [selectedChapterByVolume, setSelectedChapterByVolume] = useState<
    Record<number, number>
  >({
    1: 1,
    2: 1,
    3: 1,
    [KEAJAIBAN_KALBU_VOLUME_ID]: 1,
    5: 1,
    6: 1,
    7: 1,
    8: 1,
    9: 1,
    [RAHASIA_BERSUCI_VOLUME_ID]: 1,
    [RAHASIA_SHALAT_VOLUME_ID]: 1,
    [RAHASIA_ZAKAT_VOLUME_ID]: 1,
    [RAHASIA_PUASA_VOLUME_ID]: 1,
    [RAHASIA_HAJI_VOLUME_ID]: 1,
    [RAHASIA_QURAN_VOLUME_ID]: 1,
    [RAHASIA_DZIKIR_VOLUME_ID]: 1,
    [RAHASIA_WAKTU_VOLUME_ID]: 1,
    [TAKABUR_UJUB_VOLUME_ID]: 1,
    [TOBAT_VOLUME_ID]: 1,
  });

  const [voiceSettings, setVoiceSettings] =
    useState<VoiceSettings>(loadInitialSettings);
  const [scriptEdits, setScriptEdits] =
    useState<Record<string, string[]>>(loadInitialEdits);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(STORAGE_KEY_THEME, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  // Cache all embedded PDFs and playable chapter MP3s (including Keajaiban Kalbu) locally in Cache Storage for offline use.
  // Master "*-lengkap.mp3" bundles are cached on demand when downloaded to avoid doubling initial mobile data usage.
  useEffect(() => {
    if (typeof window === 'undefined' || !('caches' in window)) return;
    const pdfUrls = Array.from(
      new Set(
        Object.values(BUILT_IN_EMBEDDED_VOLUMES)
          .map((vol) => (vol.pdfUrl ? withBaseUrl(vol.pdfUrl) : ''))
          .filter(Boolean)
      )
    );
    const audioUrls = Array.from(
      new Set(
        Object.values(BUILT_IN_EMBEDDED_VOLUMES).flatMap((vol) =>
          vol.chapters
            .map((c) => (c.embeddedAudioUrl ? withBaseUrl(c.embeddedAudioUrl) : ''))
            .filter(Boolean)
        )
      )
    );
    let cancelled = false;
    Promise.all([
      caches.delete('embedded-audio-cache').catch(() => false),
      caches.delete('embedded-audio-cache-v2').catch(() => false),
      caches.delete('embedded-audio-cache-v3').catch(() => false),
      caches.delete('embedded-audio-cache-v4').catch(() => false),
      caches.delete('embedded-audio-cache-v5').catch(() => false),
      caches.delete('embedded-audio-cache-v6').catch(() => false),
      caches.delete('embedded-audio-cache-v7').catch(() => false),
      caches.delete('embedded-audio-cache-v8').catch(() => false),
      caches.delete('embedded-audio-cache-v9').catch(() => false),
      caches.delete('embedded-audio-cache-v10').catch(() => false),
      caches.delete('embedded-audio-cache-v11').catch(() => false),
      caches.delete('embedded-audio-cache-v12').catch(() => false),
    ])
      .then(async () => {
        const pdfCache = await caches.open('embedded-pdf-cache-v1');
        for (const url of pdfUrls) {
          if (cancelled) return;
          const existing = await pdfCache.match(url);
          if (!existing) {
            const res = await fetch(url).catch(() => null);
            if (res && res.ok) {
              await pdfCache.put(url, res);
            }
          }
        }
        const audioCache = await caches.open('embedded-audio-cache-v13');
        for (const url of audioUrls) {
          if (cancelled) return;
          const existing = await audioCache.match(url);
          if (!existing) {
            const res = await fetch(url).catch(() => null);
            if (res && res.ok) {
              await audioCache.put(url, res);
            }
          }
        }
      })
      .catch(() => {
        // Ignore cache storage errors in restricted contexts
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [allAudioMap, setAllAudioMap] = useState<
    Record<number, Record<number, GeneratedChapterAudio>>
  >(() => {
    const initial: Record<number, Record<number, GeneratedChapterAudio>> = {};
    for (const [idStr, vol] of Object.entries(BUILT_IN_EMBEDDED_VOLUMES)) {
      initial[Number(idStr)] = buildEmbeddedAudioForVolume(vol);
    }
    return initial;
  });
  const [allStatusMap, setAllStatusMap] = useState<
    Record<number, Record<number, ChapterStatus>>
  >(() => {
    const initial: Record<number, Record<number, ChapterStatus>> = {};
    for (const [idStr, vol] of Object.entries(BUILT_IN_EMBEDDED_VOLUMES)) {
      const embedded = buildEmbeddedAudioForVolume(vol);
      const statuses: Record<number, ChapterStatus> = {};
      for (const chId of Object.keys(embedded)) {
        statuses[Number(chId)] = 'ready';
      }
      initial[Number(idStr)] = statuses;
    }
    return initial;
  });
  const [allErrorMap, setAllErrorMap] = useState<
    Record<number, Record<number, string>>
  >({});
  const [dbLoaded, setDbLoaded] = useState(false);

  const [batchRunning, setBatchRunning] = useState(false);
  const [batchNotice, setBatchNotice] = useState<string | null>(null);
  const cancelBatchRef = useRef(false);

  const [exportState, setExportState] = useState<{
    mode: 'mp3' | 'wav' | 'chapter-mp3' | null;
    progress: number;
  }>({ mode: null, progress: 0 });

  const [confirmClearAudio, setConfirmClearAudio] = useState(false);
  const [confirmDeleteVolume, setConfirmDeleteVolume] = useState(false);
  const [showReplaceUpload, setShowReplaceUpload] = useState(false);
  const [creatingHighlight, setCreatingHighlight] = useState(false);

  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [draftVolumeTitle, setDraftVolumeTitle] = useState('');
  const [draftVolumeSubtitle, setDraftVolumeSubtitle] = useState('');

  const [isEditingScript, setIsEditingScript] = useState(false);
  const [draftChapterTitle, setDraftChapterTitle] = useState('');
  const [draftScriptText, setDraftScriptText] = useState('');
  const [editorDir, setEditorDir] = useState<'auto' | 'rtl'>('auto');
  const scriptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [continuousPlay, setContinuousPlay] = useState(true);
  const [autoPlaySignal, setAutoPlaySignal] = useState(0);
  const [playingInfo, setPlayingInfo] = useState<{
    volumeId: number;
    chapterId: number;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    Promise.all([loadAllVolumesFromDb(), loadAllVolumeAudioFromDb()]).then(
      ([savedVolumes, savedAudio]) => {
        if (!mounted) return;
        setVolumesMap((prev) => {
          const next = { ...prev };
          for (const [idStr, vol] of Object.entries(savedVolumes)) {
            const id = Number(idStr);
            if (id >= 1) {
              // Skip legacy built-in highlight entry (101) if it was saved before moving into Jilid 4
              if (id === 101 && vol.isBuiltIn && vol.title === 'Keajaiban Kalbu') {
                continue;
              }
              // Keep built-in Jilid 1, Jilid 2 & Jilid 4 embedded audio metadata intact unless replaced by user PDF upload
              const userReplacedBuiltIn =
                !vol.isBuiltIn && Boolean(vol.pdfBlob);
              const builtInEmbedded = userReplacedBuiltIn
                ? null
                : (BUILT_IN_EMBEDDED_VOLUMES[id] ?? null);
              const useBuiltInChapters =
                builtInEmbedded &&
                (!vol.embeddedMasterMp3Url ||
                  vol.chapters.length !== builtInEmbedded.chapters.length ||
                  vol.embeddedMasterSizeBytes !==
                    builtInEmbedded.embeddedMasterSizeBytes);
              next[id] = {
                ...vol,
                category:
                  vol.category ??
                  (id <= TOTAL_VOLUMES ? 'volume' : 'intisari-topik'),
                pdfUrl: vol.pdfBlob
                  ? null
                  : (builtInEmbedded?.pdfUrl ??
                    (id === 1 ? SOURCE_PDF_PATH : null)),
                embeddedMasterMp3Url:
                  builtInEmbedded?.embeddedMasterMp3Url ??
                  vol.embeddedMasterMp3Url ??
                  null,
                embeddedMasterDurationSec:
                  builtInEmbedded?.embeddedMasterDurationSec ??
                  vol.embeddedMasterDurationSec ??
                  null,
                embeddedMasterSizeBytes:
                  builtInEmbedded?.embeddedMasterSizeBytes ??
                  vol.embeddedMasterSizeBytes ??
                  null,
                chapters: builtInEmbedded
                  ? useBuiltInChapters
                    ? builtInEmbedded.chapters
                    : vol.chapters.map((ch) => {
                        const baseCh = builtInEmbedded.chapters.find(
                          (b) => b.id === ch.id
                        );
                        return baseCh
                          ? {
                              ...baseCh,
                              ...ch,
                              embeddedAudioUrl: baseCh.embeddedAudioUrl,
                              embeddedDurationSec: baseCh.embeddedDurationSec,
                              embeddedSizeBytes: baseCh.embeddedSizeBytes,
                              embeddedPeaks: baseCh.embeddedPeaks,
                            }
                          : ch;
                      })
                  : vol.chapters,
              };
            }
          }
          return next;
        });

        const mergedAudio: Record<
          number,
          Record<number, GeneratedChapterAudio>
        > = { ...savedAudio };
        for (const [idStr, builtInVol] of Object.entries(
          BUILT_IN_EMBEDDED_VOLUMES
        )) {
          const id = Number(idStr);
          const savedVol = savedVolumes[id];
          const userReplaced =
            savedVol && !savedVol.isBuiltIn && Boolean(savedVol.pdfBlob);
          if (userReplaced) continue;
          const embeddedBase = buildEmbeddedAudioForVolume(builtInVol);
          const validIds = new Set(builtInVol.chapters.map((c) => c.id));
          const filteredSaved: Record<number, GeneratedChapterAudio> = {};
          for (const [chStr, rec] of Object.entries(savedAudio[id] ?? {})) {
            const chId = Number(chStr);
            if (validIds.has(chId)) {
              filteredSaved[chId] = rec;
            }
          }
          mergedAudio[id] = {
            ...embeddedBase,
            ...filteredSaved,
          };
        }
        setAllAudioMap(mergedAudio);

        const statusInit: Record<number, Record<number, ChapterStatus>> = {};
        for (const [volStr, chMap] of Object.entries(mergedAudio)) {
          const vId = Number(volStr);
          statusInit[vId] = {};
          for (const chStr of Object.keys(chMap)) {
            statusInit[vId][Number(chStr)] = 'ready';
          }
        }
        setAllStatusMap(statusInit);
        setDbLoaded(true);
      }
    );
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_SETTINGS,
        JSON.stringify(voiceSettings)
      );
    } catch {
      // Ignore storage quota issues
    }
  }, [voiceSettings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_EDITS_V2, JSON.stringify(scriptEdits));
    } catch {
      // Ignore storage quota issues
    }
  }, [scriptEdits]);

  const volumesList = useMemo(() => {
    return Array.from({ length: TOTAL_VOLUMES }, (_, i) => volumesMap[i + 1]);
  }, [volumesMap]);

  const highlightsList = useMemo(() => {
    return Object.values(volumesMap)
      .filter((v) => v && isHighlightVolume(v) && v.chapters.length > 0)
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [volumesMap]);

  const activeVolume = volumesMap[activeVolumeId] ?? BUILT_IN_VOLUME_1;
  const activeIsHighlight = isHighlightVolume(activeVolume);
  const activeLabel = getVolumeShortLabel(activeVolume);
  const activeChapters = activeVolume.chapters;
  const hasActiveScript = activeChapters.length > 0;

  const selectedChapterId =
    selectedChapterByVolume[activeVolumeId] ??
    (activeChapters[0]?.id ?? 1);

  const activeChapter = useMemo(() => {
    if (!hasActiveScript) return null;
    return (
      activeChapters.find((ch) => ch.id === selectedChapterId) ??
      activeChapters[0]
    );
  }, [activeChapters, selectedChapterId, hasActiveScript]);

  const audioMap = allAudioMap[activeVolumeId] ?? {};
  const statusMap = allStatusMap[activeVolumeId] ?? {};
  const errorMap = allErrorMap[activeVolumeId] ?? {};

  const editKey = activeChapter
    ? `${activeVolumeId}:${activeChapter.id}`
    : '';
  const activeParagraphs = activeChapter
    ? (scriptEdits[editKey] ?? activeChapter.paragraphs)
    : [];
  const activeAudio = activeChapter ? audioMap[activeChapter.id] : undefined;
  const activeStatus: ChapterStatus = activeChapter
    ? (statusMap[activeChapter.id] ?? (activeAudio ? 'ready' : 'idle'))
    : 'idle';
  const activeError = activeChapter ? errorMap[activeChapter.id] : undefined;
  const isEdited = Boolean(editKey && scriptEdits[editKey]);

  const generatedIdsSorted = useMemo(() => {
    return activeChapters
      .filter((ch) => Boolean(audioMap[ch.id]))
      .map((ch) => ch.id);
  }, [activeChapters, audioMap]);

  const readyCount = generatedIdsSorted.length;
  const totalChapters = activeChapters.length;
  const missingCount = Math.max(0, totalChapters - readyCount);

  const totalEstimatedSeconds = useMemo(() => {
    return activeChapters.reduce((sum, ch) => sum + ch.estimatedSeconds, 0);
  }, [activeChapters]);

  const totalGeneratedSeconds = useMemo(() => {
    return generatedIdsSorted.reduce(
      (sum, id) => sum + (audioMap[id]?.durationSec ?? 0),
      0
    );
  }, [generatedIdsSorted, audioMap]);

  const totalGeneratedBytes = useMemo(() => {
    return generatedIdsSorted.reduce(
      (sum, id) => sum + (audioMap[id]?.sizeBytes ?? 0),
      0
    );
  }, [generatedIdsSorted, audioMap]);

  const progressPercent =
    totalChapters > 0 ? Math.round((readyCount / totalChapters) * 100) : 0;

  const isExporting = exportState.mode !== null;

  const handleSelectVolume = (volumeId: number) => {
    if (batchRunning) return;
    setActiveVolumeId(volumeId);
    setCreatingHighlight(false);
    setShowReplaceUpload(false);
    setIsEditingScript(false);
    setIsEditingTitle(false);
    setConfirmClearAudio(false);
    setConfirmDeleteVolume(false);
    setBatchNotice(null);
  };

  const handleStartUploadHighlight = () => {
    if (batchRunning) return;
    setCreatingHighlight(true);
    setShowReplaceUpload(false);
    setIsEditingScript(false);
    setIsEditingTitle(false);
    setConfirmClearAudio(false);
    setConfirmDeleteVolume(false);
    setBatchNotice(null);
  };

  const handleSelectChapter = (chapterId: number) => {
    setSelectedChapterByVolume((prev) => ({
      ...prev,
      [activeVolumeId]: chapterId,
    }));
    setIsEditingScript(false);
  };

  const handlePdfExtracted = async (result: ExtractedPdfResult) => {
    const isNewHighlight = creatingHighlight;
    let targetId = activeVolumeId;

    if (isNewHighlight) {
      const existingIds = Object.keys(volumesMap)
        .map(Number)
        .filter((n) => n >= 100);
      targetId =
        existingIds.length > 0 ? Math.max(...existingIds) + 1 : 101;
    }

    const newRecord: VolumeRecord = {
      id: targetId,
      category: isNewHighlight
        ? result.category
        : activeIsHighlight
          ? result.category
          : 'volume',
      topicTag:
        isNewHighlight || activeIsHighlight ? result.topicTag : null,
      hasArabic: result.hasArabic,
      title: result.volumeTitle,
      subtitle: result.volumeSubtitle,
      pdfName: result.pdfName,
      pdfUrl: null,
      pdfBlob: result.pdfBlob,
      pdfPageCount: null,
      chapters: result.chapters,
      isBuiltIn: false,
      updatedAt: Date.now(),
    };

    // Reset audio & script edits when replacing an existing PDF
    if (!isNewHighlight) {
      await clearVolumeAudioFromDb(targetId);
    }
    await saveVolumeRecordToDb(newRecord);

    setVolumesMap((prev) => ({ ...prev, [targetId]: newRecord }));
    setActiveVolumeId(targetId);
    setSelectedChapterByVolume((prev) => ({
      ...prev,
      [targetId]: result.chapters[0]?.id ?? 1,
    }));
    setAllAudioMap((prev) => ({ ...prev, [targetId]: {} }));
    setAllStatusMap((prev) => ({ ...prev, [targetId]: {} }));
    setAllErrorMap((prev) => ({ ...prev, [targetId]: {} }));
    if (!isNewHighlight) {
      setScriptEdits((prev) => {
        const next: Record<string, string[]> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (!k.startsWith(`${targetId}:`)) {
            next[k] = v;
          }
        }
        return next;
      });
    }

    setCreatingHighlight(false);
    setShowReplaceUpload(false);
    const label = getVolumeShortLabel(newRecord);
    setBatchNotice(
      `${label} (“${result.volumeTitle}”) berhasil dimuat dengan ${result.chapters.length} bagian naskah${
        result.hasArabic ? ' (termasuk teks Arab)' : ''
      }.`
    );
  };

  const handleSaveVolumeTitle = async () => {
    const trimmedTitle = draftVolumeTitle.trim();
    if (!trimmedTitle) return;
    const updated: VolumeRecord = {
      ...activeVolume,
      title: trimmedTitle,
      subtitle:
        draftVolumeSubtitle.trim() ||
        (activeIsHighlight
          ? `${activeLabel}`
          : `Ringkasan Ihya’ ‘Ulumiddin Jilid ${activeVolume.id}`),
      updatedAt: Date.now(),
    };
    setVolumesMap((prev) => ({ ...prev, [activeVolume.id]: updated }));
    await saveVolumeRecordToDb(updated);
    setIsEditingTitle(false);
  };

  const handleDeleteUploadedVolume = async () => {
    setConfirmDeleteVolume(false);
    const deletedId = activeVolumeId;
    const wasHighlight = activeIsHighlight;
    const deletedLabel = activeLabel;

    await clearVolumeAudioFromDb(deletedId);
    await deleteVolumeRecordFromDb(deletedId);

    const restoredBuiltIn = wasHighlight
      ? undefined
      : BUILT_IN_EMBEDDED_VOLUMES[deletedId];
    const restoredAudio = restoredBuiltIn
      ? buildEmbeddedAudioForVolume(restoredBuiltIn)
      : {};
    const restoredStatuses: Record<number, ChapterStatus> = {};
    for (const chId of Object.keys(restoredAudio)) {
      restoredStatuses[Number(chId)] = 'ready';
    }

    setVolumesMap((prev) => {
      const next = { ...prev };
      if (wasHighlight) {
        delete next[deletedId];
      } else {
        next[deletedId] = restoredBuiltIn ?? createEmptyVolume(deletedId);
      }
      return next;
    });
    setAllAudioMap((prev) => ({ ...prev, [deletedId]: restoredAudio }));
    setAllStatusMap((prev) => ({ ...prev, [deletedId]: restoredStatuses }));
    setAllErrorMap((prev) => ({ ...prev, [deletedId]: {} }));
    setSelectedChapterByVolume((prev) => ({ ...prev, [deletedId]: 1 }));

    if (wasHighlight) {
      setActiveVolumeId(1);
      setBatchNotice(`${deletedLabel} telah dihapus dari daftar narasi pilihan.`);
    } else {
      setBatchNotice(
        restoredBuiltIn
          ? `Jilid ${deletedId} dikembalikan ke naskah dan audio MP3 bawaan ${restoredBuiltIn.title}.`
          : `Naskah dan audio Jilid ${deletedId} telah dihapus.`
      );
    }
  };

  const synthesizeChapter = useCallback(
    async (volumeId: number, chapterId: number): Promise<boolean> => {
      const volume = volumesMap[volumeId];
      const chapter = volume?.chapters.find((c) => c.id === chapterId);
      if (!volume || !chapter) return false;

      const key = `${volumeId}:${chapterId}`;
      const paragraphs = scriptEdits[key] ?? chapter.paragraphs;

      setAllStatusMap((prev) => ({
        ...prev,
        [volumeId]: { ...(prev[volumeId] ?? {}), [chapterId]: 'generating' },
      }));
      setAllErrorMap((prev) => {
        const nextVol = { ...(prev[volumeId] ?? {}) };
        delete nextVol[chapterId];
        return { ...prev, [volumeId]: nextVol };
      });

      try {
        const response = await fetch('/api/tts/synthesize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            paragraphs,
            model: voiceSettings.model,
            voice: voiceSettings.voice,
            stylePrompt: voiceSettings.stylePrompt,
            paragraphPauseMs: voiceSettings.paragraphPauseMs,
            includeTitle: voiceSettings.includeChapterTitle,
            title: chapter.title,
            numberLabel: chapter.numberLabel,
          }),
        });

        if (!response.ok) {
          const payload = (await response.json().catch(() => null)) as {
            error?: string;
          } | null;
          throw new Error(
            payload?.error ||
              `Gagal membuat audio ${getVolumeShortLabel(volume)} bagian ${chapter.numberLabel}.`
          );
        }

        const blob = await response.blob();
        const arrayBuffer = await blob.arrayBuffer();
        const parsed = parseWavBuffer(arrayBuffer);
        const peaks = extractWaveformPeaks(
          parsed.pcmData,
          parsed.bitsPerSample,
          92
        );

        const headerDuration = Number(response.headers.get('X-Audio-Duration'));
        const durationSec =
          Number.isFinite(headerDuration) && headerDuration > 0
            ? headerDuration
            : parsed.durationSec;

        const record: GeneratedChapterAudio = {
          key,
          volumeId,
          chapterId,
          blob,
          durationSec,
          sizeBytes: blob.size,
          sampleRate: parsed.sampleRate,
          voice: voiceSettings.voice,
          model: voiceSettings.model,
          generatedAt: Date.now(),
          peaks,
        };

        setAllAudioMap((prev) => ({
          ...prev,
          [volumeId]: { ...(prev[volumeId] ?? {}), [chapterId]: record },
        }));
        setAllStatusMap((prev) => ({
          ...prev,
          [volumeId]: { ...(prev[volumeId] ?? {}), [chapterId]: 'ready' },
        }));
        await saveVolumeAudioToDb(volumeId, record);
        return true;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat menghasilkan suara.';
        setAllStatusMap((prev) => ({
          ...prev,
          [volumeId]: { ...(prev[volumeId] ?? {}), [chapterId]: 'error' },
        }));
        setAllErrorMap((prev) => ({
          ...prev,
          [volumeId]: { ...(prev[volumeId] ?? {}), [chapterId]: message },
        }));
        return false;
      }
    },
    [volumesMap, scriptEdits, voiceSettings]
  );

  const handleGenerateAll = async (onlyMissing = true) => {
    if (!hasActiveScript) return;
    const targetVolumeId = activeVolumeId;
    const targetLabel = activeLabel;
    const queue = activeChapters.filter((ch) =>
      onlyMissing ? !audioMap[ch.id] : true
    );
    if (queue.length === 0) {
      setBatchNotice(
        `Seluruh ${totalChapters} bagian ${targetLabel} sudah siap diputar dan diunduh.`
      );
      return;
    }

    cancelBatchRef.current = false;
    setBatchRunning(true);
    setBatchNotice(null);

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < queue.length; i++) {
      if (cancelBatchRef.current) {
        setBatchNotice(
          `Proses ${targetLabel} dihentikan setelah ${successCount} bagian berhasil dibuat.`
        );
        break;
      }
      const ch = queue[i];
      setSelectedChapterByVolume((prev) => ({
        ...prev,
        [targetVolumeId]: ch.id,
      }));
      setIsEditingScript(false);
      setBatchNotice(
        `${targetLabel} — Menghasilkan Bagian ${ch.numberLabel}: ${ch.title} (${i + 1} dari ${queue.length})...`
      );
      const ok = await synthesizeChapter(targetVolumeId, ch.id);
      if (ok) {
        successCount++;
      } else {
        failCount++;
      }
    }

    setBatchRunning(false);
    if (!cancelBatchRef.current) {
      if (failCount === 0) {
        setBatchNotice(
          `Selesai. ${successCount} bagian ${targetLabel} berhasil dibuat dengan suara ${voiceSettings.voice}.`
        );
      } else {
        setBatchNotice(
          `${targetLabel}: ${successCount} bagian berhasil, ${failCount} gagal. Periksa pesan galat pada bagian terkait.`
        );
      }
    }
  };

  const handleStopBatch = () => {
    cancelBatchRef.current = true;
  };

  const handleQuickPlay = (chapterId: number) => {
    handleSelectChapter(chapterId);
    setAutoPlaySignal((n) => n + 1);
  };

  const handlePlayAllSequential = () => {
    if (generatedIdsSorted.length === 0) return;
    setContinuousPlay(true);
    const startId = audioMap[selectedChapterId]
      ? selectedChapterId
      : generatedIdsSorted[0];
    handleSelectChapter(startId);
    setAutoPlaySignal((n) => n + 1);
  };

  const handlePlaybackEnded = useCallback(() => {
    const idx = generatedIdsSorted.indexOf(selectedChapterId);
    if (idx >= 0 && idx < generatedIdsSorted.length - 1) {
      const nextId = generatedIdsSorted[idx + 1];
      setSelectedChapterByVolume((prev) => ({
        ...prev,
        [activeVolumeId]: nextId,
      }));
      setAutoPlaySignal((n) => n + 1);
    }
  }, [generatedIdsSorted, selectedChapterId, activeVolumeId]);

  const allActiveAudioEmbedded =
    totalChapters > 0 &&
    generatedIdsSorted.length === totalChapters &&
    generatedIdsSorted.every((id) => Boolean(audioMap[id]?.isEmbedded));
  const hasCustomAudioOverride = generatedIdsSorted.some(
    (id) => !audioMap[id]?.isEmbedded
  );

  const handleDownloadChapterWav = (chapterId: number) => {
    const record = audioMap[chapterId];
    const chapter = activeChapters.find((c) => c.id === chapterId);
    if (!record || !chapter || !record.blob) return;
    triggerDownload(
      record.blob,
      `${getVolumeFilePrefix(activeVolume)}_${chapter.numberLabel}_${slugifyTitle(chapter.title)}.wav`
    );
  };

  const handleDownloadChapterMp3 = async (chapterId: number) => {
    const record = audioMap[chapterId];
    const chapter = activeChapters.find((c) => c.id === chapterId);
    if (!record || !chapter) return;

    if (record.audioUrl && record.mimeType === 'audio/mpeg') {
      triggerUrlDownload(
        record.audioUrl,
        `${getVolumeFilePrefix(activeVolume)}_${slugifyTitle(activeVolume.title)}_${chapter.numberLabel}_${slugifyTitle(chapter.title)}.mp3`
      );
      setBatchNotice(
        `Bagian ${chapter.numberLabel} (${formatFileSize(record.sizeBytes)}) sedang diunduh dalam format MP3.`
      );
      return;
    }

    if (!record.blob) return;

    setExportState({ mode: 'chapter-mp3', progress: 1 });
    setBatchNotice(
      `Mengonversi Bagian ${chapter.numberLabel} (${chapter.title}) ke format MP3...`
    );
    try {
      const mp3Blob = await convertWavBlobToMp3(record.blob, 128, (pct) => {
        setExportState({ mode: 'chapter-mp3', progress: pct });
      });
      triggerDownload(
        mp3Blob,
        `${getVolumeFilePrefix(activeVolume)}_${chapter.numberLabel}_${slugifyTitle(chapter.title)}.mp3`
      );
      setBatchNotice(
        `Bagian ${chapter.numberLabel} berhasil diunduh dalam format MP3 (${formatFileSize(mp3Blob.size)}).`
      );
    } catch (err) {
      setBatchNotice(
        err instanceof Error
          ? err.message
          : 'Gagal mengonversi bagian ini ke MP3.'
      );
    } finally {
      setExportState({ mode: null, progress: 0 });
    }
  };

  const handleExportMasterMp3 = async () => {
    if (!hasActiveScript || generatedIdsSorted.length === 0) {
      const el = document.getElementById('studio');
      el?.scrollIntoView({ behavior: 'smooth' });
      setBatchNotice(
        hasActiveScript
          ? `Belum ada audio ${activeLabel} yang siap. Klik “Buat Semua Narasi” terlebih dahulu.`
          : `Silakan unggah PDF untuk ${activeLabel} terlebih dahulu.`
      );
      return;
    }

    // Fast path: direct download of pre-rendered embedded master MP3
    if (activeVolume.embeddedMasterMp3Url && allActiveAudioEmbedded) {
      const fileSizeLabel = activeVolume.embeddedMasterSizeBytes
        ? ` · ${formatFileSize(activeVolume.embeddedMasterSizeBytes)}`
        : '';
      triggerUrlDownload(
        withBaseUrl(activeVolume.embeddedMasterMp3Url),
        `${getVolumeFilePrefix(activeVolume)}_${slugifyTitle(activeVolume.title)}_Lengkap_${totalChapters}_Bagian.mp3`
      );
      setBatchNotice(
        `Master MP3 ${activeVolume.title} (lengkap ${totalChapters} bagian${fileSizeLabel}) sedang diunduh.`
      );
      return;
    }

    const wavBlobs = generatedIdsSorted
      .map((id) => audioMap[id].blob)
      .filter((b): b is Blob => Boolean(b));
    if (wavBlobs.length !== generatedIdsSorted.length) {
      if (activeVolume.embeddedMasterMp3Url) {
        triggerUrlDownload(
          withBaseUrl(activeVolume.embeddedMasterMp3Url),
          `${getVolumeFilePrefix(activeVolume)}_${slugifyTitle(activeVolume.title)}_Lengkap_${totalChapters}_Bagian.mp3`
        );
        setBatchNotice(
          `Master MP3 ${activeVolume.title} sedang diunduh.`
        );
      } else {
        const firstReady = generatedIdsSorted
          .map((id) => ({
            chapter: activeChapters.find((c) => c.id === id),
            record: audioMap[id],
          }))
          .find((item) => item.chapter && item.record?.audioUrl);
        if (firstReady?.chapter && firstReady.record?.audioUrl) {
          triggerUrlDownload(
            firstReady.record.audioUrl,
            `${getVolumeFilePrefix(activeVolume)}_${slugifyTitle(activeVolume.title)}_${firstReady.chapter.numberLabel}_${slugifyTitle(firstReady.chapter.title)}.mp3`
          );
          setBatchNotice(
            `Mengunduh Bagian ${firstReady.chapter.numberLabel} (${formatFileSize(firstReady.record.sizeBytes)}). Bagian lainnya dapat dibuat setelah kuota harian tersedia.`
          );
        }
      }
      return;
    }

    setExportState({ mode: 'mp3', progress: 1 });
    setBatchNotice(
      `Menggabungkan ${generatedIdsSorted.length} bagian ${activeLabel} dan mengonversi ke MP3 (128 kbps)...`
    );

    try {
      const { blob } = await mergeWavBlobsToMp3(
        wavBlobs,
        voiceSettings.interChapterPauseSec,
        128,
        (pct) => setExportState({ mode: 'mp3', progress: pct })
      );
      const completeness =
        generatedIdsSorted.length === totalChapters
          ? `Lengkap_${totalChapters}_Bagian`
          : `${generatedIdsSorted.length}_Bagian`;
      triggerDownload(
        blob,
        `${getVolumeFilePrefix(activeVolume)}_${slugifyTitle(activeVolume.title)}_${completeness}.mp3`
      );
      setBatchNotice(
        `Master MP3 ${activeLabel} (${generatedIdsSorted.length} bagian · ${formatFileSize(blob.size)}) berhasil diunduh.`
      );
    } catch (err) {
      setBatchNotice(
        err instanceof Error
          ? err.message
          : 'Gagal menggabungkan dan mengonversi ke MP3.'
      );
    } finally {
      setExportState({ mode: null, progress: 0 });
    }
  };

  const handleExportMasterWav = async () => {
    if (!hasActiveScript || generatedIdsSorted.length === 0) {
      setBatchNotice(
        hasActiveScript
          ? `Belum ada audio ${activeLabel} yang siap.`
          : `Silakan unggah PDF untuk ${activeLabel} terlebih dahulu.`
      );
      return;
    }

    const blobs = generatedIdsSorted
      .map((id) => audioMap[id].blob)
      .filter((b): b is Blob => Boolean(b));
    if (blobs.length !== generatedIdsSorted.length) {
      setBatchNotice(
        `Audio ${activeVolume.title} tertanam langsung dalam format MP3 (128 kbps). Gunakan tombol Unduh MP3.`
      );
      return;
    }

    setExportState({ mode: 'wav', progress: 50 });
    setBatchNotice(
      `Menggabungkan ${generatedIdsSorted.length} bagian ${activeLabel} ke format WAV...`
    );
    try {
      const { blob } = await mergeWavBlobs(
        blobs,
        voiceSettings.interChapterPauseSec
      );
      const completeness =
        generatedIdsSorted.length === totalChapters
          ? `Lengkap_${totalChapters}_Bagian`
          : `${generatedIdsSorted.length}_Bagian`;
      triggerDownload(
        blob,
        `${getVolumeFilePrefix(activeVolume)}_${slugifyTitle(activeVolume.title)}_${completeness}.wav`
      );
      setBatchNotice(
        `Master WAV ${activeLabel} (${generatedIdsSorted.length} bagian · ${formatFileSize(blob.size)}) berhasil diunduh.`
      );
    } catch (err) {
      setBatchNotice(
        err instanceof Error
          ? err.message
          : 'Gagal menggabungkan berkas audio WAV.'
      );
    } finally {
      setExportState({ mode: null, progress: 0 });
    }
  };

  const handleClearVolumeAudio = async () => {
    setConfirmClearAudio(false);
    await clearVolumeAudioFromDb(activeVolumeId);
    const restoredEmbedded = buildEmbeddedAudioForVolume(activeVolume);
    const restoredStatuses: Record<number, ChapterStatus> = {};
    for (const chId of Object.keys(restoredEmbedded)) {
      restoredStatuses[Number(chId)] = 'ready';
    }
    setAllAudioMap((prev) => ({ ...prev, [activeVolumeId]: restoredEmbedded }));
    setAllStatusMap((prev) => ({
      ...prev,
      [activeVolumeId]: restoredStatuses,
    }));
    setAllErrorMap((prev) => ({ ...prev, [activeVolumeId]: {} }));
    if (playingInfo?.volumeId === activeVolumeId) {
      setPlayingInfo(null);
    }
    setBatchNotice(
      Object.keys(restoredEmbedded).length > 0
        ? `Audio ${activeVolume.title} dikembalikan ke rekaman MP3 bawaan.`
        : `Semua rekaman audio ${activeLabel} telah dibersihkan.`
    );
  };

  const startEditingScript = () => {
    if (!activeChapter) return;
    setDraftChapterTitle(activeChapter.title);
    setDraftScriptText(activeParagraphs.join('\n\n'));
    setEditorDir('auto');
    setIsEditingScript(true);
  };

  const insertAtCursor = (snippet: string, wrapBlankLines = false) => {
    const el = scriptTextareaRef.current;
    if (!el) {
      setDraftScriptText((prev) =>
        wrapBlankLines ? `${prev.trimEnd()}\n\n${snippet}` : `${prev}${snippet}`
      );
      return;
    }
    const start = el.selectionStart ?? draftScriptText.length;
    const end = el.selectionEnd ?? draftScriptText.length;
    const before = draftScriptText.slice(0, start);
    const after = draftScriptText.slice(end);
    const inserted = wrapBlankLines
      ? `${before.endsWith('\n\n') || before.length === 0 ? '' : before.endsWith('\n') ? '\n' : '\n\n'}${snippet}${after.startsWith('\n\n') || after.length === 0 ? '' : '\n\n'}`
      : snippet;
    const nextText = `${before}${inserted}${after}`;
    setDraftScriptText(nextText);
    window.setTimeout(() => {
      el.focus();
      const pos = before.length + inserted.length;
      el.setSelectionRange(pos, pos);
    }, 0);
  };

  const saveScriptEdit = async () => {
    if (!activeChapter || !editKey) return;
    const cleaned = draftScriptText
      .split(/\n{2,}/)
      .map((p) => p.replace(/\n+/g, ' ').trim())
      .filter((p) => p.length > 0);
    if (cleaned.length === 0) return;

    const trimmedTitle = draftChapterTitle.trim() || activeChapter.title;
    setScriptEdits((prev) => ({ ...prev, [editKey]: cleaned }));

    const nextHasArabic =
      Boolean(activeVolume.hasArabic) ||
      hasArabicChars(trimmedTitle) ||
      cleaned.some((p) => hasArabicChars(p));

    // Persist chapter title edits or newly detected Arabic text into the active volume record
    if (
      trimmedTitle !== activeChapter.title ||
      nextHasArabic !== Boolean(activeVolume.hasArabic)
    ) {
      const updatedVolume: VolumeRecord = {
        ...activeVolume,
        hasArabic: nextHasArabic,
        chapters: activeVolume.chapters.map((ch) =>
          ch.id === activeChapter.id ? { ...ch, title: trimmedTitle } : ch
        ),
        updatedAt: Date.now(),
      };
      setVolumesMap((prev) => ({ ...prev, [activeVolume.id]: updatedVolume }));
      await saveVolumeRecordToDb(updatedVolume);
    }

    setIsEditingScript(false);
    setBatchNotice(
      `Perubahan teks bagian ${activeChapter.numberLabel} disimpan.`
    );
  };

  const handleAddChapter = async () => {
    const nextId =
      activeVolume.chapters.reduce((max, c) => Math.max(max, c.id), 0) + 1;
    const newNumber = String(activeVolume.chapters.length + 1).padStart(2, '0');
    const newChapter = {
      id: nextId,
      numberLabel: newNumber,
      title: `Bagian Baru ${activeVolume.chapters.length + 1}`,
      timeRange: '0:00–1:00',
      estimatedSeconds: 60,
      paragraphs: ['Ketik atau tempel teks narasi Indonesia dan huruf Arab di sini.'],
    };

    const updatedVolume: VolumeRecord = {
      ...activeVolume,
      chapters: [...activeVolume.chapters, newChapter],
      updatedAt: Date.now(),
    };
    setVolumesMap((prev) => ({ ...prev, [activeVolume.id]: updatedVolume }));
    await saveVolumeRecordToDb(updatedVolume);
    setSelectedChapterByVolume((prev) => ({
      ...prev,
      [activeVolume.id]: nextId,
    }));
    setDraftChapterTitle(newChapter.title);
    setDraftScriptText('');
    setEditorDir('auto');
    setIsEditingScript(true);
  };

  const restoreOriginalScript = () => {
    if (!editKey) return;
    setScriptEdits((prev) => {
      const next = { ...prev };
      delete next[editKey];
      return next;
    });
    setIsEditingScript(false);
  };

  const activeChapterIndex = activeChapter
    ? activeChapters.findIndex((c) => c.id === activeChapter.id)
    : -1;

  const handlePrevChapter = () => {
    if (activeChapterIndex > 0) {
      handleSelectChapter(activeChapters[activeChapterIndex - 1].id);
    }
  };

  const handleNextChapter = () => {
    if (
      activeChapterIndex >= 0 &&
      activeChapterIndex < activeChapters.length - 1
    ) {
      handleSelectChapter(activeChapters[activeChapterIndex + 1].id);
    }
  };

  const activeWordCount = countWords(activeParagraphs.join(' '));
  const playingChapterIdForRail =
    playingInfo?.volumeId === activeVolumeId ? playingInfo.chapterId : null;

  return (
    <div className="min-h-screen bg-[var(--color-paper)] text-[var(--color-ink)]">
      {/* Top Bar Contract: 3 zones, gap-8, single row, single-line controls */}
      <header className="sticky top-0 z-30 bg-[var(--color-paper)]/95 backdrop-blur-sm border-b border-[var(--color-hairline)]">
        <div className="max-w-[1320px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-6">
          <a
            href="#studio"
            className="inline-flex items-center gap-2.5 font-serif text-lg sm:text-2xl font-semibold tracking-tight text-[var(--color-ink)] whitespace-nowrap shrink-0"
          >
            <img
              src="/pwa-192x192.png"
              alt=""
              width={28}
              height={28}
              className="w-7 h-7 rounded-md border border-[var(--color-hairline)] object-cover shrink-0"
            />
            <span>Listen to Ihya Ulumuddin</span>
          </a>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--color-ink-muted)]">
            <a
              href="#koleksi-jilid"
              className="hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
            >
              Koleksi Jilid
            </a>
            <a
              href="#daftar-bab"
              className="hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
            >
              Daftar Bagian
            </a>
            <a
              href="#pengaturan-suara"
              className="hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
            >
              Pengaturan Suara
            </a>
            <a
              href="#naskah-sumber"
              className="hover:text-[var(--color-ink)] transition-colors whitespace-nowrap shrink-0"
            >
              Naskah Sumber
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />

            <button
              type="button"
              onClick={() =>
                setTheme((prev) => (prev === 'dark' ? 'sepia' : 'dark'))
              }
              role="switch"
              aria-checked={theme === 'dark'}
              aria-label={
                theme === 'dark'
                  ? 'Beralih ke tema kertas klasik (Sepia)'
                  : 'Beralih ke mode gelap (Dark Mode)'
              }
              title={
                theme === 'dark'
                  ? 'Beralih ke Nuansa Kertas Klasik (Sepia)'
                  : 'Beralih ke Mode Gelap (Baca Malam)'
              }
              className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-parchment)] text-xs font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[var(--color-bronze)]" />
                  <span>Sepia</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--color-ink-muted)]" />
                  <span>Gelap</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleExportMasterMp3()}
              disabled={isExporting}
              className="h-9 px-4 inline-flex items-center gap-2 rounded-lg bg-[var(--color-forest)] text-white text-xs sm:text-sm font-medium hover:bg-[var(--color-forest-hover)] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {exportState.mode === 'mp3' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>
                {exportState.mode === 'mp3'
                  ? `MP3 ${exportState.progress}%`
                  : creatingHighlight
                    ? 'Unduh MP3'
                    : activeIsHighlight
                      ? 'Unduh MP3'
                      : `Unduh Jilid ${activeVolumeId} MP3`}
              </span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1320px] mx-auto px-6 lg:px-10">
        {/* 9-Volume & Custom Highlight Library Switcher */}
        <VolumeLibraryBar
          volumes={volumesList}
          highlights={highlightsList}
          activeVolumeId={activeVolumeId}
          creatingHighlight={creatingHighlight}
          allAudioMap={allAudioMap}
          onSelectVolume={handleSelectVolume}
          onStartUploadHighlight={handleStartUploadHighlight}
          disabled={batchRunning || isExporting}
        />

        {/* Editorial Masthead & Master Batch Toolbar */}
        {!creatingHighlight && (
        <section
          id="studio"
          className="pt-8 pb-10 border-b border-[var(--color-hairline)] scroll-mt-16"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-3xl min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium tracking-wider uppercase text-[var(--color-ink-subtle)] mb-3">
                <span>
                  {activeIsHighlight
                    ? `Narasi Pilihan · ${activeLabel}${
                        activeVolume.topicTag
                          ? ` · ${activeVolume.topicTag}`
                          : ''
                      }`
                    : `Ihya’ ‘Ulumiddin · Jilid ${activeVolume.id} dari ${TOTAL_VOLUMES}`}
                </span>
                {activeVolume.hasArabic && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[var(--color-bronze)] normal-case tracking-normal">
                      Mendukung Huruf Arab
                    </span>
                  </>
                )}
                {hasActiveScript && !isEditingTitle && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftVolumeTitle(activeVolume.title);
                        setDraftVolumeSubtitle(activeVolume.subtitle);
                        setIsEditingTitle(true);
                      }}
                      className="normal-case tracking-normal text-[var(--color-forest-text)] hover:underline cursor-pointer"
                    >
                      Ubah Judul
                    </button>
                  </>
                )}
              </div>

              {isEditingTitle ? (
                <div className="space-y-3 max-w-xl">
                  <input
                    type="text"
                    dir="auto"
                    value={draftVolumeTitle}
                    onChange={(e) => setDraftVolumeTitle(e.target.value)}
                    placeholder="Judul Narasi"
                    className="w-full rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] px-3.5 py-2 font-serif text-2xl font-semibold text-[var(--color-ink)] focus:border-[var(--color-forest)] focus:outline-none"
                  />
                  <input
                    type="text"
                    dir="auto"
                    value={draftVolumeSubtitle}
                    onChange={(e) => setDraftVolumeSubtitle(e.target.value)}
                    placeholder="Subjudul / Keterangan"
                    className="w-full rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] px-3.5 py-2 text-sm text-[var(--color-ink)] focus:border-[var(--color-forest)] focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveVolumeTitle()}
                      className="h-9 px-4 rounded-lg bg-[var(--color-forest)] text-white text-xs font-medium hover:bg-[var(--color-forest-hover)] cursor-pointer"
                    >
                      Simpan Judul
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingTitle(false)}
                      className="h-9 px-4 rounded-lg border border-[var(--color-hairline-strong)] text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              ) : (
                <h1
                  dir="auto"
                  className="font-serif text-4xl sm:text-5xl lg:text-[3.35rem] leading-[1.08] font-semibold text-[var(--color-ink)] text-balance"
                >
                  {hasActiveScript
                    ? activeIsHighlight
                      ? `${activeLabel}: ${activeVolume.title}`
                      : `Ringkasan Jilid ${activeVolume.id}: ${activeVolume.title}`
                    : `Ringkasan Jilid ${activeVolume.id}`}
                </h1>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-[var(--color-ink-muted)]">
                <span>Penutur pria dewasa ({voiceSettings.voice})</span>
                <span aria-hidden="true">·</span>
                <span>
                  {activeVolume.hasArabic
                    ? 'Arab & Bahasa Indonesia'
                    : 'Bahasa Indonesia'}
                </span>
                {hasActiveScript && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{totalChapters} bagian</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      Estimasi {formatTime(totalEstimatedSeconds)}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs">MP3 / WAV</span>
              </div>
            </div>

            {hasActiveScript && (
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {batchRunning ? (
                  <button
                    type="button"
                    onClick={handleStopBatch}
                    className="h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-[#991B1B] text-white text-sm font-medium hover:bg-[#7F1D1D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Square className="w-4 h-4" />
                    <span>Hentikan Proses</span>
                  </button>
                ) : missingCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => void handleGenerateAll(true)}
                    disabled={isExporting}
                    className="h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-[var(--color-forest)] text-white text-sm font-medium hover:bg-[var(--color-forest-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Mic className="w-4 h-4" />
                    <span>
                      {readyCount === 0
                        ? `Buat Semua Narasi (${totalChapters})`
                        : `Lanjutkan (${missingCount} Sisa)`}
                    </span>
                  </button>
                ) : null}

                {readyCount > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleExportMasterMp3()}
                      disabled={isExporting || batchRunning}
                      className="h-11 px-4 inline-flex items-center gap-2 rounded-lg border border-[var(--color-forest)] bg-[var(--color-forest-soft)] text-sm font-medium text-[var(--color-forest-text)] hover:bg-[var(--color-forest)] hover:text-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {exportState.mode === 'mp3' ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      <span>
                        {exportState.mode === 'mp3'
                          ? `Konversi MP3 ${exportState.progress}%`
                          : 'Unduh MP3'}
                      </span>
                    </button>

                    {!allActiveAudioEmbedded && (
                      <button
                        type="button"
                        onClick={() => void handleExportMasterWav()}
                        disabled={isExporting || batchRunning}
                        className="h-11 px-4 inline-flex items-center gap-2 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {exportState.mode === 'wav' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Download className="w-4 h-4" />
                        )}
                        <span>WAV</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={handlePlayAllSequential}
                      className="h-11 px-4 inline-flex items-center gap-2 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper-soft)] text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Play className="w-4 h-4" />
                      <span>Putar</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Quiet Progress & Volume Management Strip */}
          {hasActiveScript && (
            <div className="mt-8 pt-6 border-t border-[var(--color-hairline)]">
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm mb-2.5">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--color-ink-muted)]">
                  <span className="font-medium text-[var(--color-ink)] tabular-nums">
                    {dbLoaded
                      ? `${activeLabel}: ${readyCount} dari ${totalChapters} bagian siap (${progressPercent}%)`
                      : 'Memuat koleksi audio...'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums font-mono text-xs">
                    Durasi terkumpul: {formatTime(totalGeneratedSeconds)}
                  </span>
                  {totalGeneratedBytes > 0 && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums font-mono text-xs">
                        Ukuran {allActiveAudioEmbedded ? 'MP3' : 'WAV'}:{' '}
                        {formatFileSize(totalGeneratedBytes)}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <label className="inline-flex items-center gap-2 text-xs text-[var(--color-ink-muted)] cursor-pointer select-none whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={continuousPlay}
                      onChange={(e) => setContinuousPlay(e.target.checked)}
                      className="h-3.5 w-3.5 accent-[var(--color-forest)]"
                    />
                    <span>Lanjut putar otomatis</span>
                  </label>

                  {!batchRunning &&
                    !(
                      activeVolume.isBuiltIn &&
                      activeVolume.embeddedMasterMp3Url
                    ) && (
                      <button
                        type="button"
                        onClick={() => setShowReplaceUpload((prev) => !prev)}
                        className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileUp className="w-3.5 h-3.5" />
                        <span>Ganti PDF</span>
                      </button>
                    )}

                  {readyCount > 0 &&
                    !batchRunning &&
                    (!activeVolume.embeddedMasterMp3Url ||
                      hasCustomAudioOverride) &&
                    (confirmClearAudio ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[var(--color-danger)]">
                          {activeVolume.embeddedMasterMp3Url
                            ? 'Kembalikan ke MP3 bawaan?'
                            : `Hapus audio ${activeLabel}?`}
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleClearVolumeAudio()}
                          className="font-semibold text-[var(--color-danger)] hover:underline cursor-pointer"
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAudio(false)}
                          className="text-[var(--color-ink-muted)] hover:underline cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAudio(true)}
                        className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Bersihkan Audio</span>
                      </button>
                    ))}

                  {!activeVolume.isBuiltIn &&
                    !batchRunning &&
                    (confirmDeleteVolume ? (
                      <div className="flex items-center gap-2 text-xs">
                        <span className="text-[var(--color-danger)]">
                          Hapus PDF &amp; naskah?
                        </span>
                        <button
                          type="button"
                          onClick={() => void handleDeleteUploadedVolume()}
                          className="font-semibold text-[var(--color-danger)] hover:underline cursor-pointer"
                        >
                          Ya
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteVolume(false)}
                          className="text-[var(--color-ink-muted)] hover:underline cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteVolume(true)}
                        className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-subtle)] hover:text-[var(--color-danger)] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {activeIsHighlight ? 'Hapus Pilihan' : 'Hapus Jilid'}
                        </span>
                      </button>
                    ))}
                </div>
              </div>

              <div className="w-full h-1.5 rounded-full bg-[var(--color-parchment)] overflow-hidden">
                <div
                  style={{
                    width: `${
                      exportState.mode === 'mp3' ||
                      exportState.mode === 'chapter-mp3'
                        ? exportState.progress
                        : progressPercent
                    }%`,
                  }}
                  className={`h-full transition-all duration-300 ${
                    exportState.mode === 'mp3' ||
                    exportState.mode === 'chapter-mp3'
                      ? 'bg-[var(--color-bronze)]'
                      : 'bg-[var(--color-forest)]'
                  }`}
                />
              </div>

              {batchNotice && (
                <p className="mt-3 text-xs sm:text-sm text-[var(--color-ink-muted)] flex items-center gap-2">
                  {batchRunning || isExporting ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--color-bronze)] shrink-0" />
                  ) : (
                    <Check className="w-4 h-4 text-[var(--color-forest-text)] shrink-0" />
                  )}
                  <span>{batchNotice}</span>
                </p>
              )}
            </div>
          )}
        </section>
        )}

        {/* New Custom Highlight Upload OR Empty Slot Upload OR Replace PDF OR 2-Column Studio Canvas */}
        {creatingHighlight || !hasActiveScript || showReplaceUpload ? (
          <section className="py-10">
            <VolumeUploadCard
              volumeId={creatingHighlight ? null : activeVolumeId}
              mode={
                creatingHighlight || activeIsHighlight ? 'highlight' : 'volume'
              }
              defaultCategory={
                activeIsHighlight && !creatingHighlight
                  ? activeVolume.category === 'intisari-topik'
                    ? 'intisari-topik'
                    : 'intisari-jilid'
                  : 'intisari-jilid'
              }
              defaultTopicTag={
                activeIsHighlight && !creatingHighlight
                  ? (activeVolume.topicTag ?? '')
                  : ''
              }
              defaultTitle={
                activeIsHighlight && !creatingHighlight && showReplaceUpload
                  ? activeVolume.title
                  : ''
              }
              isReplacing={
                !creatingHighlight && hasActiveScript && showReplaceUpload
              }
              onExtracted={handlePdfExtracted}
              onCancel={
                creatingHighlight
                  ? () => setCreatingHighlight(false)
                  : hasActiveScript
                    ? () => setShowReplaceUpload(false)
                    : undefined
              }
            />
          </section>
        ) : (
          <section className="py-10 grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-8 lg:gap-10 items-start">
            <ChapterListRail
              chapters={activeChapters}
              selectedChapterId={activeChapter?.id ?? 1}
              audioMap={audioMap}
              statusMap={statusMap}
              playingChapterId={playingChapterIdForRail}
              onSelectChapter={handleSelectChapter}
              onQuickPlay={handleQuickPlay}
              onGenerateOne={(id) => {
                handleSelectChapter(id);
                void synthesizeChapter(activeVolumeId, id);
              }}
              onAddChapter={() => void handleAddChapter()}
              batchRunning={batchRunning}
            />

            {activeChapter && (
              <article className="bg-[var(--color-paper-soft)] border border-[var(--color-hairline)] rounded-xl p-6 sm:p-8 lg:p-10 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[var(--color-hairline)]">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-muted)]">
                    <span className="font-mono tabular-nums text-[var(--color-forest-text)] font-medium">
                      {activeLabel} · Bagian {activeChapter.numberLabel} dari{' '}
                      {totalChapters}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {activeChapter.timeRange}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{activeWordCount} kata</span>
                    {isEdited && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[var(--color-bronze)]">
                          Disunting
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrevChapter}
                      disabled={activeChapterIndex <= 0}
                      className="h-9 px-3 inline-flex items-center gap-1 rounded-lg border border-[var(--color-hairline)] text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:border-[var(--color-hairline-strong)] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Sebelumnya</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleNextChapter}
                      disabled={
                        activeChapterIndex < 0 ||
                        activeChapterIndex >= totalChapters - 1
                      }
                      className="h-9 px-3 inline-flex items-center gap-1 rounded-lg border border-[var(--color-hairline)] text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:border-[var(--color-hairline-strong)] disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Berikutnya</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--color-ink)] text-balance">
                    {activeChapter.numberLabel}. {activeChapter.title}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {(!activeAudio || activeStatus === 'generating') && (
                      <button
                        type="button"
                        disabled={activeStatus === 'generating' || batchRunning}
                        onClick={() =>
                          void synthesizeChapter(
                            activeVolumeId,
                            activeChapter.id
                          )
                        }
                        className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[var(--color-forest)] text-white text-sm font-medium hover:bg-[var(--color-forest-hover)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {activeStatus === 'generating' ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Membuat Audio...</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-4 h-4" />
                            <span>Buat Audio Bagian Ini</span>
                          </>
                        )}
                      </button>
                    )}

                    {activeAudio && (
                      <>
                        <button
                          type="button"
                          disabled={isExporting}
                          onClick={() =>
                            void handleDownloadChapterMp3(activeChapter.id)
                          }
                          className="h-10 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-forest)] bg-[var(--color-forest-soft)] text-sm font-medium text-[var(--color-forest-text)] hover:bg-[var(--color-forest)] hover:text-white disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {exportState.mode === 'chapter-mp3' ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Download className="w-4 h-4" />
                          )}
                          <span>MP3</span>
                        </button>

                        {!activeAudio.isEmbedded && activeAudio.blob && (
                          <button
                            type="button"
                            onClick={() =>
                              handleDownloadChapterWav(activeChapter.id)
                            }
                            className="h-10 px-3.5 inline-flex items-center gap-1.5 rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper)] text-sm font-medium text-[var(--color-ink)] hover:border-[var(--color-ink-muted)] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <Download className="w-4 h-4" />
                            <span>WAV</span>
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </div>

                {/* Active Audio Area */}
                <div className="mt-7">
                  {activeError && (
                    <div className="mb-4 flex items-start gap-3 rounded-lg border border-[var(--color-danger-border)] bg-[var(--color-danger-bg)] px-4 py-3 text-sm text-[var(--color-danger)]">
                      <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-medium">Gagal menghasilkan suara</p>
                        <p className="text-xs mt-0.5 opacity-90">
                          {activeError}
                        </p>
                      </div>
                    </div>
                  )}

                  {activeAudio ? (
                    <WaveformPlayer
                      audioRecord={activeAudio}
                      chapterTitle={`${activeLabel} · ${activeChapter.numberLabel}. ${activeChapter.title}`}
                      autoPlaySignal={autoPlaySignal}
                      continuousPlay={continuousPlay}
                      onPlaybackEnded={handlePlaybackEnded}
                      onPlayingChange={(playing) => {
                        setPlayingInfo((prev) => {
                          if (!playing) return prev === null ? prev : null;
                          if (
                            prev?.volumeId === activeVolumeId &&
                            prev?.chapterId === activeChapter.id
                          ) {
                            return prev;
                          }
                          return {
                            volumeId: activeVolumeId,
                            chapterId: activeChapter.id,
                          };
                        });
                      }}
                    />
                  ) : activeStatus === 'generating' ? (
                    <div className="bg-[var(--color-parchment)] border border-[var(--color-hairline)] rounded-xl px-6 py-8 flex items-center gap-4">
                      <Loader2 className="w-5 h-5 animate-spin text-[var(--color-forest-text)] shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-[var(--color-ink)]">
                          Menyintesis narasi suara {voiceSettings.voice}...
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                          Naskah {activeLabel} sedang direkam dalam potongan
                          paragraf alami dengan jeda{' '}
                          {voiceSettings.paragraphPauseMs} ms agar terdengar
                          tenang dan penuh penghayatan.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[var(--color-parchment)] border border-dashed border-[var(--color-hairline-strong)] rounded-xl px-6 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium text-[var(--color-ink)]">
                          Audio untuk bagian ini belum dibuat
                        </p>
                        <p className="text-xs text-[var(--color-ink-muted)] mt-1">
                          Menggunakan model{' '}
                          <span className="font-mono">
                            {voiceSettings.model}
                          </span>{' '}
                          dengan suara pria dewasa{' '}
                          <span className="font-medium">
                            {voiceSettings.voice}
                          </span>
                          .
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={batchRunning}
                        onClick={() =>
                          void synthesizeChapter(
                            activeVolumeId,
                            activeChapter.id
                          )
                        }
                        className="h-9 px-4 inline-flex items-center gap-2 rounded-lg border border-[var(--color-forest)] text-[var(--color-forest-text)] text-xs sm:text-sm font-medium hover:bg-[var(--color-forest-soft)] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Mulai Rekam</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Editable Verbatim Script Folio */}
                <div className="mt-10 pt-8 border-t border-[var(--color-hairline)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <h3 className="text-xs font-medium uppercase tracking-wider text-[var(--color-ink-subtle)]">
                      Teks Narasi
                    </h3>
                    <div className="flex items-center gap-3">
                      {isEdited && !isEditingScript && (
                        <button
                          type="button"
                          onClick={restoreOriginalScript}
                          className="inline-flex items-center gap-1.5 text-xs text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>Kembalikan Naskah Asli</span>
                        </button>
                      )}
                      {!isEditingScript ? (
                        <button
                          type="button"
                          onClick={startEditingScript}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-forest-text)] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Sunting Teks</span>
                        </button>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setIsEditingScript(false)}
                            className="h-8 px-3 rounded-md border border-[var(--color-hairline-strong)] text-xs font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={saveScriptEdit}
                            className="h-8 px-3 rounded-md bg-[var(--color-forest)] text-white text-xs font-medium hover:bg-[var(--color-forest-hover)] cursor-pointer"
                          >
                            Simpan Teks
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

              {isEditingScript ? (
                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="edit-chapter-title"
                      className="block text-xs font-medium text-[var(--color-ink-muted)] mb-1.5"
                    >
                      Judul Bagian
                    </label>
                    <input
                      id="edit-chapter-title"
                      type="text"
                      dir="auto"
                      value={draftChapterTitle}
                      onChange={(e) => setDraftChapterTitle(e.target.value)}
                      className="w-full rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper)] px-3.5 py-2 text-sm font-medium text-[var(--color-ink)] focus:border-[var(--color-forest)] focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          insertAtCursor(
                            'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
                            true
                          )
                        }
                        className="h-7 px-2.5 rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-parchment)] text-xs text-[var(--color-ink)] hover:border-[var(--color-forest)] cursor-pointer whitespace-nowrap"
                      >
                        + Basmalah
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertAtCursor(
                            'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
                            false
                          )
                        }
                        className="h-7 px-2.5 rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-parchment)] text-xs text-[var(--color-ink)] hover:border-[var(--color-forest)] cursor-pointer whitespace-nowrap"
                      >
                        + Salam Arab
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertAtCursor('صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ', false)
                        }
                        className="h-7 px-2.5 rounded-md border border-[var(--color-hairline-strong)] bg-[var(--color-parchment)] text-xs text-[var(--color-ink)] hover:border-[var(--color-forest)] cursor-pointer whitespace-nowrap"
                      >
                        + Shalawat ﷺ
                      </button>
                    </div>

                    <div className="flex items-center gap-1 p-0.5 rounded-md border border-[var(--color-hairline)] bg-[var(--color-parchment)] text-xs">
                      <button
                        type="button"
                        onClick={() => setEditorDir('auto')}
                        className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                          editorDir === 'auto'
                            ? 'bg-[var(--color-paper-soft)] text-[var(--color-ink)] font-medium'
                            : 'text-[var(--color-ink-muted)]'
                        }`}
                      >
                        Otomatis
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorDir('rtl')}
                        className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                          editorDir === 'rtl'
                            ? 'bg-[var(--color-paper-soft)] text-[var(--color-ink)] font-medium'
                            : 'text-[var(--color-ink-muted)]'
                        }`}
                      >
                        RTL Arab
                      </button>
                    </div>
                  </div>

                  <textarea
                    ref={scriptTextareaRef}
                    rows={12}
                    dir={editorDir}
                    value={draftScriptText}
                    onChange={(e) => setDraftScriptText(e.target.value)}
                    placeholder="Ketik atau tempel naskah Indonesia beserta huruf Arab (ayat Al-Qur’an / hadits)..."
                    className={`w-full rounded-lg border border-[var(--color-hairline-strong)] bg-[var(--color-paper)] px-4 py-3 text-[16px] leading-[1.9] text-[var(--color-ink)] focus:border-[var(--color-forest)] focus:outline-none ${
                      editorDir === 'rtl' ? 'font-arabic text-xl text-right' : ''
                    }`}
                    style={
                      editorDir === 'rtl'
                        ? { fontFamily: 'var(--font-arabic)' }
                        : undefined
                    }
                    aria-label="Sunting naskah bagian ini"
                  />
                  <p className="text-xs text-[var(--color-ink-subtle)]">
                    Pisahkan antar paragraf atau ayat Al-Qur’an / hadits Arab
                    dengan satu baris kosong. Penutur akan membacakan huruf Arab
                    secara langsung dengan makhraj dan tartil ringan.
                  </p>
                </div>
              ) : (
                <div className="max-w-[66ch] space-y-5 text-[16px] leading-[1.82] text-[var(--color-ink)]">
                  {activeParagraphs.map((paragraph, idx) => (
                    <BidiParagraph
                      key={idx}
                      text={paragraph}
                      isFirstParagraph={idx === 0}
                    />
                  ))}
                </div>
              )}
                </div>
              </article>
            )}
          </section>
        )}

        {/* Dedicated Voice Persona Configuration Panel */}
        <VoiceSettingsPanel
          settings={voiceSettings}
          onChange={setVoiceSettings}
          disabled={batchRunning}
        />

        {/* Embedded Original PDF Reference for the active volume */}
        <SourcePdfSection volume={activeVolume} />
      </main>

      <footer className="border-t border-[var(--color-hairline)] bg-[var(--color-paper)]">
        <div className="border-b border-[var(--color-hairline)] bg-[var(--color-parchment)]/60 py-2.5 footer-marquee-viewport">
          <div className="footer-marquee-track items-center text-xs sm:text-sm font-serif italic font-semibold tracking-wide text-[#39B54A] dark:text-[#6EEB83]">
            <span className="px-10 sm:px-16">
              Mohon do&#39;akan Kebaikan Dunia dan Akhirat serta Ampunan Allahul Ghafururrahiim untuk pembuat aplikasi ini dan keluarganya... Aamiin.
            </span>
            <span className="text-[#39B54A]/70 dark:text-[#6EEB83]/70" aria-hidden="true">
              ✦
            </span>
            <span className="px-10 sm:px-16" aria-hidden="true">
              Mohon do&#39;akan Kebaikan Dunia dan Akhirat serta Ampunan Allahul Ghafururrahiim untuk pembuat aplikasi ini dan keluarganya... Aamiin.
            </span>
            <span className="text-[#39B54A]/70 dark:text-[#6EEB83]/70" aria-hidden="true">
              ✦
            </span>
          </div>
        </div>

        <div className="max-w-[1320px] mx-auto px-6 lg:px-10 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--color-ink-subtle)]">
          <span>
            Listen to Ihya Ulumuddin — Koleksi 9 Jilid Ringkasan Ihya’
            ‘Ulumiddin
          </span>
          <span>
            Mendukung huruf Arab (Al-Qur’an &amp; Hadits) · MP3 (128 kbps) &amp;
            WAV 24 kHz
          </span>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}
