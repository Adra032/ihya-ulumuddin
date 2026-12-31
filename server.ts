import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MODELS = new Set([
  'gemini-3.8-flash-tts',
  'gemini-3.8-flash-lite-tts',
]);
const ALLOWED_VOICES = new Set(['Charon', 'Fenrir', 'Puck', 'Kore', 'Zephyr']);

const DEFAULT_STYLE_PROMPT =
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk pembacaan materi keislaman. Apabila menemui tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

// Shared default client for multimodal PDF extraction and text tasks.
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated module-scope audioAi client (v1beta required for Gemini 3.8 TTS models).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

interface ParsedWav {
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
  pcm: Buffer;
}

function readAscii(buf: Buffer, start: number, len: number): string {
  return buf.toString('ascii', start, start + len);
}

function parseWav(wavBuffer: Buffer): ParsedWav {
  if (
    wavBuffer.length >= 12 &&
    readAscii(wavBuffer, 0, 4) === 'RIFF' &&
    readAscii(wavBuffer, 8, 4) === 'WAVE'
  ) {
    let offset = 12;
    let sampleRate = 24000;
    let numChannels = 1;
    let bitsPerSample = 16;
    let dataStart = 44;
    let dataSize = Math.max(0, wavBuffer.length - 44);

    while (offset + 8 <= wavBuffer.length) {
      const id = readAscii(wavBuffer, offset, 4);
      const size = wavBuffer.readUInt32LE(offset + 4);
      const payload = offset + 8;

      if (id === 'fmt ' && payload + 16 <= wavBuffer.length) {
        numChannels = wavBuffer.readUInt16LE(payload + 2);
        sampleRate = wavBuffer.readUInt32LE(payload + 4);
        bitsPerSample = wavBuffer.readUInt16LE(payload + 14);
      } else if (id === 'data') {
        dataStart = payload;
        dataSize = Math.min(size, wavBuffer.length - payload);
        break;
      }

      offset = payload + size + (size % 2);
    }

    return {
      sampleRate,
      numChannels,
      bitsPerSample,
      pcm: wavBuffer.subarray(dataStart, dataStart + dataSize),
    };
  }

  // Fallback for raw L16 PCM (24kHz, mono, 16-bit LE)
  return {
    sampleRate: 24000,
    numChannels: 1,
    bitsPerSample: 16,
    pcm: wavBuffer,
  };
}

function buildWav(
  pcmBuffers: Buffer[],
  sampleRate: number,
  numChannels: number,
  bitsPerSample: number
): Buffer {
  const dataLength = pcmBuffers.reduce((sum, b) => sum + b.length, 0);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const byteRate = sampleRate * blockAlign;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataLength, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataLength, 40);

  return Buffer.concat([header, ...pcmBuffers]);
}

/**
 * Splits text into clean TTS-friendly chunks without breaking mid-sentence.
 */
function chunkParagraphsForTts(paragraphs: string[], maxChars = 650): string[] {
  const chunks: string[] = [];

  for (const raw of paragraphs) {
    const clean = raw.replace(/\s+/g, ' ').trim();
    if (!clean) continue;

    if (clean.length <= maxChars) {
      chunks.push(clean);
      continue;
    }

    const sentences =
      clean.match(/[^.!?؟۝]+[.!?؟۝…]+["”’»)﴾]*|[^.!?؟۝]+$/g) ?? [clean];
    let current = '';

    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (!sentence) continue;

      if (!current) {
        current = sentence;
      } else if (current.length + 1 + sentence.length <= maxChars) {
        current = `${current} ${sentence}`;
      } else {
        chunks.push(current);
        current = sentence;
      }
    }

    if (current) {
      chunks.push(current);
    }
  }

  return chunks;
}

function extractAudioBase64(interaction: unknown): string | null {
  const typed = interaction as {
    output_audio?: { data?: string; mime_type?: string };
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; data?: string; mime_type?: string }>;
    }>;
  };

  if (typed?.output_audio?.data) {
    return typed.output_audio.data;
  }

  if (Array.isArray(typed?.steps)) {
    for (let i = typed.steps.length - 1; i >= 0; i--) {
      const step = typed.steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'audio' && block.data) {
            return block.data;
          }
        }
      }
    }
  }

  return null;
}

function formatFriendlyError(err: unknown): {
  status: number;
  message: string;
} {
  const rawMessage =
    err instanceof Error ? err.message : String(err ?? 'Terjadi kesalahan');
  const statusMatch =
    (err as { status?: number; code?: number })?.status ??
    (err as { status?: number; code?: number })?.code;
  const upper = rawMessage.toUpperCase();

  if (
    upper.includes('API_KEY_INVALID') ||
    upper.includes('PERMISSION_DENIED') ||
    statusMatch === 403
  ) {
    return {
      status: 403,
      message:
        'Akses API ditolak atau kunci API tidak valid. Silakan periksa pengaturan GEMINI_API_KEY di panel Settings > Secrets.',
    };
  }

  if (upper.includes('RESOURCE_EXHAUSTED') || statusMatch === 429) {
    return {
      status: 429,
      message:
        'Batas kuota permintaan sementara tercapai. Tunggu beberapa saat lalu coba buat ulang audio bab ini.',
    };
  }

  if (upper.includes('NOT_FOUND') || statusMatch === 404) {
    return {
      status: 404,
      message:
        'Model audio tidak ditemukan pada endpoint ini. Coba ganti ke model gemini-3.8-flash-lite-tts di Pengaturan Suara.',
    };
  }

  return {
    status: 500,
    message: `Gagal membuat audio narasi: ${rawMessage}`,
  };
}

async function synthesizeChunk(
  text: string,
  model: string,
  voice: string,
  stylePrompt: string
): Promise<Buffer> {
  const maxAttempts = 3;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const interaction = await audioAi.interactions.create({
        model,
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: stylePrompt,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'id-ID',
              voice,
            },
          ],
        },
        store: false,
      });

      const base64Audio = extractAudioBase64(interaction);
      if (!base64Audio) {
        throw new Error('Respons model tidak menyertakan data audio.');
      }

      return Buffer.from(base64Audio, 'base64');
    } catch (err) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const msg = err instanceof Error ? err.message.toUpperCase() : '';
      const retryable =
        status === 429 ||
        (typeof status === 'number' && status >= 500) ||
        msg.includes('RESOURCE_EXHAUSTED') ||
        msg.includes('UNAVAILABLE') ||
        msg.includes('TIMEOUT');

      if (!retryable || attempt === maxAttempts) {
        throw err;
      }

      const delayMs = 1200 * Math.pow(2, attempt - 1);
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }

  throw lastError;
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '30mb' }));

  app.post('/api/pdf/extract', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum tersedia di lingkungan server. Silakan periksa panel Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      pdfBase64?: unknown;
      fileName?: unknown;
      volumeId?: unknown;
      category?: unknown;
      topicTag?: unknown;
    };

    const rawBase64 =
      typeof body.pdfBase64 === 'string'
        ? body.pdfBase64.replace(/^data:application\/pdf;base64,/i, '').trim()
        : '';

    if (!rawBase64) {
      res.status(400).json({ error: 'Berkas PDF tidak boleh kosong.' });
      return;
    }

    // Approximate decoded size limit: 20 MB
    if (rawBase64.length > 28 * 1024 * 1024) {
      res.status(413).json({
        error: 'Ukuran berkas PDF terlalu besar. Maksimal 20 MB per berkas.',
      });
      return;
    }

    const volumeNum =
      typeof body.volumeId === 'number' &&
      Number.isInteger(body.volumeId) &&
      body.volumeId >= 1 &&
      body.volumeId <= 9
        ? body.volumeId
        : null;
    const category =
      body.category === 'intisari-jilid' || body.category === 'intisari-topik'
        ? body.category
        : 'volume';
    const topicTag =
      typeof body.topicTag === 'string' ? body.topicTag.trim() : '';
    const fileName =
      typeof body.fileName === 'string' ? body.fileName.trim() : 'dokumen.pdf';

    const contextLabel =
      category === 'intisari-jilid'
        ? `intisari dari jilid-jilid${topicTag ? ` (${topicTag})` : ''}`
        : category === 'intisari-topik'
          ? `intisari dari topik${topicTag ? ` "${topicTag}"` : ''}`
          : volumeNum
            ? `Jilid ${volumeNum}`
            : 'naskah';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'Anda adalah editor naskah narasi audio kajian Islam berbahasa Indonesia dan Arab. Tugas Anda adalah menyalin seluruh isi teks dari dokumen PDF yang dilampirkan secara UTUH, LENGKAP, dan KATA DEMI KATA (verbatim) ke dalam struktur JSON per bagian/bab untuk dibacakan oleh narator suara. SANGAT PENTING: dokumen PDF bisa sepenuhnya berbahasa Arab, campuran Arab-Indonesia, atau berbahasa Indonesia dengan kutipan Arab. Apabila di dalam PDF terdapat huruf Arab (ayat Al-Qur’an, hadits, doa, syair, atau teks kitab beserta harakat/tashkil-nya), salin huruf Arab tersebut secara PERSIS menggunakan karakter Unicode Arab asli — jangan ditransliterasikan ke Latin, jangan diterjemahkan jika tidak tertulis di PDF, dan jangan dihapus. Jangan meringkas, jangan memotong paragraf, dan jangan menambahkan komentar di luar isi PDF. Pisahkan setiap ayat/hadits Arab atau paragraf secara alami agar nyaman dibacakan. Abaikan nomor halaman di footer/header (seperti "1/7" atau "2/7"). Jika dokumen mencantumkan estimasi waktu per bagian (misalnya "(0:00–1:30)"), simpan pada field timeRange dan hitung estimatedSeconds; jika tidak ada, perkirakan waktu baca tenang (~125 kata per menit).',
        input: [
          {
            type: 'document',
            mime_type: 'application/pdf',
            data: rawBase64,
          },
          {
            type: 'text',
            text: `Ekstrak seluruh naskah PDF "${fileName}" untuk ${contextLabel} menjadi JSON terstruktur berisi volumeTitle, volumeSubtitle, dan seluruh chapters secara utuh kata demi kata (pertahankan seluruh huruf Arab beserta harakat bila ada).`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              volumeTitle: {
                type: 'string',
                description:
                  'Judul utama materi dari dokumen PDF tanpa awalan seperti "Skrip 20 Menit:".',
              },
              volumeSubtitle: {
                type: 'string',
                description:
                  'Subjudul atau keterangan kitab/jilid dari dokumen PDF.',
              },
              chapters: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: {
                      type: 'string',
                      description:
                        'Judul bagian atau bab tanpa nomor urut atau timestamp.',
                    },
                    timeRange: {
                      type: 'string',
                      description:
                        'Rentang waktu jika tertulis di PDF (contoh: 0:00–1:30), atau string kosong jika tidak tertulis.',
                    },
                    estimatedSeconds: {
                      type: 'integer',
                      description: 'Perkiraan durasi baca dalam detik.',
                    },
                    paragraphs: {
                      type: 'array',
                      items: { type: 'string' },
                      description:
                        'Daftar paragraf naskah lengkap verbatim dari bagian ini.',
                    },
                  },
                  required: ['title', 'paragraphs'],
                },
              },
            },
            required: ['volumeTitle', 'chapters'],
          },
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim() ?? '';
      if (!rawText) {
        throw new Error('Model tidak mengembalikan hasil ekstraksi teks.');
      }

      let parsed: {
        volumeTitle?: string;
        volumeSubtitle?: string;
        chapters?: Array<{
          title?: string;
          timeRange?: string;
          estimatedSeconds?: number;
          paragraphs?: string[];
        }>;
      };

      try {
        parsed = JSON.parse(rawText);
      } catch {
        const match =
          rawText.match(/```json\s*([\s\S]*?)\s*```/) ||
          rawText.match(/(\{[\s\S]*\})/);
        if (!match) {
          throw new Error('Format JSON hasil ekstraksi PDF tidak valid.');
        }
        parsed = JSON.parse(match[1]);
      }

      const cleanChapters = (Array.isArray(parsed.chapters) ? parsed.chapters : [])
        .map((ch) => ({
          title: (ch.title ?? '').trim() || 'Bagian',
          timeRange: (ch.timeRange ?? '').trim(),
          estimatedSeconds:
            typeof ch.estimatedSeconds === 'number' && ch.estimatedSeconds > 0
              ? Math.round(ch.estimatedSeconds)
              : 0,
          paragraphs: (Array.isArray(ch.paragraphs) ? ch.paragraphs : [])
            .map((p) => String(p).replace(/\s+/g, ' ').trim())
            .filter((p) => p.length > 0),
        }))
        .filter((ch) => ch.paragraphs.length > 0);

      if (cleanChapters.length === 0) {
        res.status(422).json({
          error:
            'Tidak ditemukan teks yang dapat dinarasikan di dalam berkas PDF tersebut.',
        });
        return;
      }

      // Compute fallback time ranges for any PDF that didn't include timestamps.
      let runningSec = 0;
      const fmtClock = (sec: number) => {
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${String(s).padStart(2, '0')}`;
      };

      const normalizedChapters = cleanChapters.map((ch, idx) => {
        const wordCount = ch.paragraphs
          .join(' ')
          .split(/\s+/)
          .filter(Boolean).length;
        const est =
          ch.estimatedSeconds > 0
            ? ch.estimatedSeconds
            : Math.max(20, Math.round((wordCount / 130) * 60));
        const start = runningSec;
        const end = runningSec + est;
        runningSec = end;
        return {
          id: idx + 1,
          numberLabel: String(idx + 1).padStart(2, '0'),
          title: ch.title,
          timeRange: ch.timeRange || `${fmtClock(start)}–${fmtClock(end)}`,
          estimatedSeconds: est,
          paragraphs: ch.paragraphs,
        };
      });

      const arabicRegex =
        /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
      const hasArabic = normalizedChapters.some(
        (ch) =>
          arabicRegex.test(ch.title) ||
          ch.paragraphs.some((p) => arabicRegex.test(p))
      );

      const fallbackTitle = fileName
        .replace(/\.pdf$/i, '')
        .replace(/[_-]+/g, ' ')
        .trim();

      const defaultSubtitle =
        category === 'intisari-jilid'
          ? topicTag
            ? `Intisari Jilid · ${topicTag}`
            : 'Intisari Jilid-Jilid Ihya’ ‘Ulumiddin'
          : category === 'intisari-topik'
            ? topicTag
              ? `Intisari Topik · ${topicTag}`
              : 'Intisari Topik Pilihan'
            : volumeNum
              ? `Ringkasan Ihya’ ‘Ulumiddin Jilid ${volumeNum}`
              : 'Naskah hasil ekstraksi PDF';

      res.json({
        volumeTitle: (parsed.volumeTitle ?? '').trim() || fallbackTitle,
        volumeSubtitle: (parsed.volumeSubtitle ?? '').trim() || defaultSubtitle,
        chapters: normalizedChapters,
        hasArabic,
      });
    } catch (err) {
      const { status, message } = formatFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/tts/synthesize', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum tersedia di lingkungan server. Silakan periksa panel Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      paragraphs?: unknown;
      model?: unknown;
      voice?: unknown;
      stylePrompt?: unknown;
      paragraphPauseMs?: unknown;
      includeTitle?: unknown;
      title?: unknown;
      numberLabel?: unknown;
    };

    const rawParagraphs = Array.isArray(body.paragraphs)
      ? body.paragraphs.filter(
          (p): p is string => typeof p === 'string' && p.trim().length > 0
        )
      : [];

    if (rawParagraphs.length === 0) {
      res.status(400).json({ error: 'Teks narasi tidak boleh kosong.' });
      return;
    }

    const totalLength = rawParagraphs.reduce((sum, p) => sum + p.length, 0);
    if (totalLength > 12000) {
      res.status(400).json({
        error: 'Panjang teks satu bagian melebihi batas maksimal 12.000 karakter.',
      });
      return;
    }

    const model =
      typeof body.model === 'string' && ALLOWED_MODELS.has(body.model)
        ? body.model
        : 'gemini-3.8-flash-tts';
    const voice =
      typeof body.voice === 'string' && ALLOWED_VOICES.has(body.voice)
        ? body.voice
        : 'Charon';
    const stylePrompt =
      typeof body.stylePrompt === 'string' && body.stylePrompt.trim().length > 0
        ? body.stylePrompt.trim().slice(0, 1200)
        : DEFAULT_STYLE_PROMPT;
    const paragraphPauseMs =
      typeof body.paragraphPauseMs === 'number' &&
      Number.isFinite(body.paragraphPauseMs)
        ? Math.max(0, Math.min(2500, Math.round(body.paragraphPauseMs)))
        : 550;

    const narrationBlocks: string[] = [];
    if (
      body.includeTitle === true &&
      typeof body.title === 'string' &&
      body.title.trim().length > 0
    ) {
      const label =
        typeof body.numberLabel === 'string' && body.numberLabel.trim()
          ? `Bagian ${Number.parseInt(body.numberLabel, 10) || body.numberLabel.trim()}. `
          : '';
      narrationBlocks.push(`${label}${body.title.trim()}.`);
    }
    narrationBlocks.push(...rawParagraphs);

    const chunks = chunkParagraphsForTts(narrationBlocks, 650);

    try {
      const parsedChunks: ParsedWav[] = [];
      for (const chunk of chunks) {
        const wavBuf = await synthesizeChunk(chunk, model, voice, stylePrompt);
        parsedChunks.push(parseWav(wavBuf));
      }

      const { sampleRate, numChannels, bitsPerSample } = parsedChunks[0];
      const blockAlign = numChannels * (bitsPerSample / 8);
      const silenceFrames = Math.round((sampleRate * paragraphPauseMs) / 1000);
      const silenceBuf = Buffer.alloc(silenceFrames * blockAlign);

      const pcmParts: Buffer[] = [];
      let totalPcmBytes = 0;

      for (let i = 0; i < parsedChunks.length; i++) {
        const pcm = parsedChunks[i].pcm;
        pcmParts.push(pcm);
        totalPcmBytes += pcm.length;

        if (i < parsedChunks.length - 1 && silenceBuf.length > 0) {
          pcmParts.push(silenceBuf);
          totalPcmBytes += silenceBuf.length;
        }
      }

      const finalWav = buildWav(pcmParts, sampleRate, numChannels, bitsPerSample);
      const bytesPerSec = sampleRate * blockAlign;
      const durationSec = bytesPerSec > 0 ? totalPcmBytes / bytesPerSec : 0;

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-Audio-Duration', durationSec.toFixed(3));
      res.setHeader('X-Audio-Sample-Rate', String(sampleRate));
      res.setHeader('X-Audio-Chunks', String(chunks.length));
      res.setHeader('X-Audio-Voice', voice);
      res.setHeader('X-Audio-Model', model);
      res.setHeader('Cache-Control', 'no-store');
      res.send(finalWav);
    } catch (err) {
      const { status, message } = formatFriendlyError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      plugins: [
        {
          name: 'disable-hmr-client-ws',
          enforce: 'post',
          transform(code, id) {
            if (
              id.includes('vite/dist/client/client.mjs') ||
              id.includes('@vite/client')
            ) {
              return code.replace(
                /const transport = normalizeModuleRunnerTransport\(\(\(\) => \{[\s\S]*?\}\)\(\)\);/,
                'const transport = { async connect() {}, async disconnect() {}, async send() {}, async invoke() {} };'
              );
            }
          },
        },
      ],
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(
        express.static(distPath, {
          setHeaders: (res, filePath) => {
            if (filePath.endsWith('.webmanifest')) {
              res.setHeader(
                'Content-Type',
                'application/manifest+json; charset=utf-8'
              );
              res.setHeader('Cache-Control', 'no-cache');
            } else if (filePath.endsWith('sw.js')) {
              res.setHeader('Cache-Control', 'no-cache');
            }
          },
        })
      );
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
