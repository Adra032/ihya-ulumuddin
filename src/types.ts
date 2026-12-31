export interface ScriptChapter {
  id: number;
  numberLabel: string;
  title: string;
  timeRange: string;
  estimatedSeconds: number;
  paragraphs: string[];
  embeddedAudioUrl?: string;
  embeddedDurationSec?: number;
  embeddedSizeBytes?: number;
  embeddedPeaks?: number[];
}

export type VolumeCategory = 'volume' | 'intisari-jilid' | 'intisari-topik';

export interface VolumeRecord {
  id: number;
  category?: VolumeCategory;
  topicTag?: string | null;
  hasArabic?: boolean;
  title: string;
  subtitle: string;
  pdfName: string | null;
  pdfUrl?: string | null;
  pdfBlob?: Blob | null;
  pdfPageCount?: number | null;
  embeddedMasterMp3Url?: string | null;
  embeddedMasterDurationSec?: number | null;
  embeddedMasterSizeBytes?: number | null;
  chapters: ScriptChapter[];
  isBuiltIn: boolean;
  updatedAt: number;
}

export type TtsModelId = 'gemini-3.8-flash-tts' | 'gemini-3.8-flash-lite-tts';

export type GeminiVoiceId = 'Charon' | 'Fenrir' | 'Puck' | 'Kore' | 'Zephyr';

export interface VoiceProfile {
  id: GeminiVoiceId;
  name: string;
  character: string;
  recommended?: boolean;
}

export interface StylePreset {
  id: string;
  label: string;
  description: string;
  prompt: string;
}

export interface VoiceSettings {
  model: TtsModelId;
  voice: GeminiVoiceId;
  stylePrompt: string;
  includeChapterTitle: boolean;
  interChapterPauseSec: number;
  paragraphPauseMs: number;
}

export interface GeneratedChapterAudio {
  key?: string;
  volumeId?: number;
  chapterId: number;
  blob?: Blob | null;
  audioUrl?: string;
  mimeType?: string;
  isEmbedded?: boolean;
  durationSec: number;
  sizeBytes: number;
  sampleRate: number;
  voice: GeminiVoiceId;
  model: TtsModelId;
  generatedAt: number;
  peaks: number[];
}

export type ChapterStatus = 'idle' | 'generating' | 'ready' | 'error';

export const TOTAL_VOLUMES = 9;

export const SOURCE_PDF_PATH =
  '/assets/aistudio/Bab_1_Ilmu_dan_Keyakinan_d1171150.pdf';

export const SOURCE_PDF_TITLE =
  'Ringkasan Jilid 1: Ilmu dan Keyakinan — Ihya’ ‘Ulumiddin';

export const DEFAULT_STYLE_PROMPT =
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk pembacaan materi keislaman. Apabila menemui tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

export const VOICE_PROFILES: VoiceProfile[] = [
  {
    id: 'Charon',
    name: 'Charon',
    character: 'Pria dewasa bariton · Tenang, berat, berwibawa',
    recommended: true,
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    character: 'Pria dewasa tegas · Dalam, kharismatik, retoris',
  },
  {
    id: 'Puck',
    name: 'Puck',
    character: 'Pria hangat · Jelas, lugas, komunikatif',
  },
  {
    id: 'Kore',
    name: 'Kore',
    character: 'Jernih dan seimbang · Tenang, teratur',
  },
  {
    id: 'Zephyr',
    name: 'Zephyr',
    character: 'Halus dan teduh · Lembut, kontemplatif',
  },
];

export const STYLE_PRESETS: StylePreset[] = [
  {
    id: 'kajian-berwibawa',
    label: 'Kajian Kitab Berwibawa',
    description:
      'Nada pria dewasa tenang, mantap, fasih membaca ayat Al-Qur’an dan hadits Arab.',
    prompt: DEFAULT_STYLE_PROMPT,
  },
  {
    id: 'renungan-teduh',
    label: 'Renungan Teduh & Khusyuk',
    description:
      'Lebih pelan, lembut, mendalam, dengan bacaan Arab yang khidmat dan jeda kontemplatif.',
    prompt:
      'Berbahasa Indonesia baku dengan artikulasi lembut dan fasih. Penutur pria dewasa bersuara hangat, rendah, tenang, dan khusyuk seperti pengisi kajian tasawuf malam hari. Ketika membaca teks huruf Arab seperti ayat Al-Qur’an, hadits, atau doa, bacakan dengan tartil lembut, makhraj jelas, panjang mad terjaga, dan rasa takzim. Tempo bicara lambat dan teduh dengan jeda perenungan yang cukup.',
  },
  {
    id: 'dokumenter-sejarah',
    label: 'Dokumenter Sejarah Islam',
    description: 'Artikulasi tegas, jernih, ritme penceritaan klasik.',
    prompt:
      'Berbahasa Indonesia standar layaknya narator dokumenter sejarah dan peradaban Islam kelas utama. Suara pria dewasa matang, jernih, berwibawa, tetap hangat dan menghayati makna setiap kisah ulama. Saat muncul lafaz Arab, ayat Al-Qur’an, atau hadits, lafalkan dalam bahasa Arab yang fasih dan tepat makhrajnya, lalu kembali mengalir dalam narasi Indonesia yang rapi.',
  },
  {
    id: 'arab-dan-terjemahan',
    label: 'Arab Fasih & Terjemahan',
    description:
      'Diutamakan untuk intisari yang sarat teks Arab, ayat Al-Qur’an, hadits, atau kitab berbahasa Arab.',
    prompt:
      'Penutur pria dewasa berusia 40 sampai 50 tahun dengan suara bariton rendah yang khidmat, tenang, dan berwibawa. Membaca penuh penghayatan baik teks berbahasa Arab murni maupun campuran Arab dan Indonesia. Saat membaca huruf Arab (ayat Al-Qur’an, hadits, doa, atau syarah kitab), gunakan fushah Arab yang sangat fasih, makharijul huruf tepat, panjang mad jelas, dan irama tartil yang syahdu. Saat beralih ke bahasa Indonesia, gunakan artikulasi baku yang lembut, jernih, dan penuh keteduhan dengan jeda singkat di antara kutipan Arab dan penjelasan Indonesia.',
  },
];

export const DEFAULT_VOICE_SETTINGS: VoiceSettings = {
  model: 'gemini-3.8-flash-tts',
  voice: 'Charon',
  stylePrompt: DEFAULT_STYLE_PROMPT,
  includeChapterTitle: true,
  interChapterPauseSec: 1.4,
  paragraphPauseMs: 550,
};
