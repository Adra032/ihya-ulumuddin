import { Mp3Encoder } from '@breezystack/lamejs';
import type { GeneratedChapterAudio, VolumeRecord } from '../types';

export interface ParsedWav {
  sampleRate: number;
  numChannels: number;
  bitsPerSample: number;
  pcmData: Uint8Array;
  durationSec: number;
}

export function parseWavBuffer(arrayBuffer: ArrayBuffer): ParsedWav {
  const view = new DataView(arrayBuffer);
  const bytes = new Uint8Array(arrayBuffer);

  const riff = readAscii(view, 0, 4);
  const wave = readAscii(view, 8, 4);
  if (riff !== 'RIFF' || wave !== 'WAVE') {
    throw new Error('Format berkas audio bukan WAV RIFF yang valid.');
  }

  let offset = 12;
  let sampleRate = 24000;
  let numChannels = 1;
  let bitsPerSample = 16;
  let dataStart = 44;
  let dataLength = Math.max(0, bytes.byteLength - 44);

  while (offset + 8 <= bytes.byteLength) {
    const chunkId = readAscii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const payloadStart = offset + 8;

    if (chunkId === 'fmt ' && payloadStart + 16 <= bytes.byteLength) {
      numChannels = view.getUint16(payloadStart + 2, true);
      sampleRate = view.getUint32(payloadStart + 4, true);
      bitsPerSample = view.getUint16(payloadStart + 14, true);
    } else if (chunkId === 'data') {
      dataStart = payloadStart;
      dataLength = Math.min(chunkSize, bytes.byteLength - payloadStart);
      break;
    }

    offset = payloadStart + chunkSize + (chunkSize % 2);
  }

  const pcmData = bytes.subarray(dataStart, dataStart + dataLength);
  const bytesPerSecond = sampleRate * numChannels * (bitsPerSample / 8);
  const durationSec = bytesPerSecond > 0 ? pcmData.byteLength / bytesPerSecond : 0;

  return { sampleRate, numChannels, bitsPerSample, pcmData, durationSec };
}

function readAscii(view: DataView, start: number, length: number): string {
  let out = '';
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(view.getUint8(start + i));
  }
  return out;
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

export function buildWavBlob(
  pcmChunks: Uint8Array[],
  sampleRate: number,
  numChannels: number,
  bitsPerSample: number
): Blob {
  let totalDataLength = 0;
  for (const chunk of pcmChunks) {
    totalDataLength += chunk.byteLength;
  }

  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const blockAlign = numChannels * (bitsPerSample / 8);
  const byteRate = sampleRate * blockAlign;

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + totalDataLength, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, totalDataLength, true);

  const parts: BlobPart[] = [header];
  for (const chunk of pcmChunks) {
    parts.push(
      chunk.buffer.slice(
        chunk.byteOffset,
        chunk.byteOffset + chunk.byteLength
      ) as ArrayBuffer
    );
  }
  return new Blob(parts, { type: 'audio/wav' });
}

export async function mergeWavBlobs(
  blobs: Blob[],
  pauseSeconds: number
): Promise<{ blob: Blob; durationSec: number }> {
  if (blobs.length === 0) {
    throw new Error('Belum ada audio bab yang dapat digabungkan.');
  }

  const parsedList: ParsedWav[] = [];
  for (const blob of blobs) {
    const ab = await blob.arrayBuffer();
    parsedList.push(parseWavBuffer(ab));
  }

  const { sampleRate, numChannels, bitsPerSample } = parsedList[0];
  const blockAlign = numChannels * (bitsPerSample / 8);
  const silenceFrames = Math.max(0, Math.round(sampleRate * pauseSeconds));
  const silenceChunk = new Uint8Array(silenceFrames * blockAlign);

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  for (let i = 0; i < parsedList.length; i++) {
    const item = parsedList[i];
    chunks.push(item.pcmData);
    totalBytes += item.pcmData.byteLength;
    if (i < parsedList.length - 1 && silenceChunk.byteLength > 0) {
      chunks.push(silenceChunk);
      totalBytes += silenceChunk.byteLength;
    }
  }

  const bytesPerSecond = sampleRate * blockAlign;
  const durationSec = bytesPerSecond > 0 ? totalBytes / bytesPerSecond : 0;
  const blob = buildWavBlob(chunks, sampleRate, numChannels, bitsPerSample);

  return { blob, durationSec };
}

function pcmBytesToInt16(pcmData: Uint8Array): Int16Array {
  const sampleCount = Math.floor(pcmData.byteLength / 2);
  const aligned = new Int16Array(sampleCount);
  const view = new DataView(
    pcmData.buffer,
    pcmData.byteOffset,
    sampleCount * 2
  );
  for (let i = 0; i < sampleCount; i++) {
    aligned[i] = view.getInt16(i * 2, true);
  }
  return aligned;
}

/**
 * Merges one or more WAV blobs with silence between segments and encodes to genuine MP3
 * using pure-JS LAME encoder in non-blocking slices with progress callback.
 */
export async function mergeWavBlobsToMp3(
  blobs: Blob[],
  pauseSeconds: number,
  kbps = 128,
  onProgress?: (percent: number) => void
): Promise<{ blob: Blob; durationSec: number }> {
  if (blobs.length === 0) {
    throw new Error('Belum ada audio yang dapat dikonversi ke MP3.');
  }

  onProgress?.(2);
  const parsedList: ParsedWav[] = [];
  for (const blob of blobs) {
    const ab = await blob.arrayBuffer();
    parsedList.push(parseWavBuffer(ab));
  }

  const { sampleRate, numChannels, bitsPerSample } = parsedList[0];
  if (bitsPerSample !== 16) {
    throw new Error('Konversi MP3 saat ini mendukung sumber PCM 16-bit.');
  }

  const silenceSamplesCount =
    pauseSeconds > 0 ? Math.round(sampleRate * pauseSeconds) * numChannels : 0;
  const segmentSamples: Int16Array[] = [];
  let totalInterleavedSamples = 0;

  for (let i = 0; i < parsedList.length; i++) {
    const samples = pcmBytesToInt16(parsedList[i].pcmData);
    segmentSamples.push(samples);
    totalInterleavedSamples += samples.length;
    if (i < parsedList.length - 1 && silenceSamplesCount > 0) {
      segmentSamples.push(new Int16Array(silenceSamplesCount));
      totalInterleavedSamples += silenceSamplesCount;
    }
  }

  const durationSec =
    sampleRate * numChannels > 0
      ? totalInterleavedSamples / (sampleRate * numChannels)
      : 0;

  const encoder = new Mp3Encoder(numChannels, sampleRate, kbps);
  const mp3Parts: BlobPart[] = [];
  const blockSize = 1152 * 16; // 18432 samples per yield chunk
  let encodedSamples = 0;

  for (let s = 0; s < segmentSamples.length; s++) {
    const seg = segmentSamples[s];
    if (numChannels === 1) {
      for (let i = 0; i < seg.length; i += blockSize) {
        const slice = seg.subarray(i, Math.min(seg.length, i + blockSize));
        const mp3Buf = encoder.encodeBuffer(slice);
        if (mp3Buf.length > 0) {
          mp3Parts.push(new Uint8Array(mp3Buf));
        }
        encodedSamples += slice.length;
        if (onProgress && totalInterleavedSamples > 0) {
          const pct = Math.min(
            98,
            Math.max(5, Math.round((encodedSamples / totalInterleavedSamples) * 95) + 3)
          );
          onProgress(pct);
        }
        // Yield periodically so the UI stays responsive on long 20-minute volumes.
        if ((i / blockSize) % 4 === 0) {
          await new Promise((r) => window.setTimeout(r, 0));
        }
      }
    } else {
      const frameLen = Math.floor(seg.length / 2);
      const left = new Int16Array(frameLen);
      const right = new Int16Array(frameLen);
      for (let f = 0; f < frameLen; f++) {
        left[f] = seg[f * 2];
        right[f] = seg[f * 2 + 1];
      }
      for (let i = 0; i < frameLen; i += blockSize) {
        const end = Math.min(frameLen, i + blockSize);
        const mp3Buf = encoder.encodeBuffer(
          left.subarray(i, end),
          right.subarray(i, end)
        );
        if (mp3Buf.length > 0) {
          mp3Parts.push(new Uint8Array(mp3Buf));
        }
        encodedSamples += (end - i) * 2;
        if (onProgress && totalInterleavedSamples > 0) {
          const pct = Math.min(
            98,
            Math.max(5, Math.round((encodedSamples / totalInterleavedSamples) * 95) + 3)
          );
          onProgress(pct);
        }
        if ((i / blockSize) % 4 === 0) {
          await new Promise((r) => window.setTimeout(r, 0));
        }
      }
    }
  }

  const endBuf = encoder.flush();
  if (endBuf.length > 0) {
    mp3Parts.push(new Uint8Array(endBuf));
  }

  onProgress?.(100);
  return {
    blob: new Blob(mp3Parts, { type: 'audio/mpeg' }),
    durationSec,
  };
}

export async function convertWavBlobToMp3(
  blob: Blob,
  kbps = 128,
  onProgress?: (percent: number) => void
): Promise<Blob> {
  const { blob: mp3Blob } = await mergeWavBlobsToMp3([blob], 0, kbps, onProgress);
  return mp3Blob;
}

export function extractWaveformPeaks(
  pcmData: Uint8Array,
  bitsPerSample: number,
  barCount = 96
): number[] {
  if (pcmData.byteLength === 0 || bitsPerSample !== 16) {
    return Array.from({ length: barCount }, () => 0.15);
  }

  const sampleCount = Math.floor(pcmData.byteLength / 2);
  const view = new DataView(
    pcmData.buffer,
    pcmData.byteOffset,
    pcmData.byteLength
  );
  const samplesPerBar = Math.max(1, Math.floor(sampleCount / barCount));
  const rawPeaks: number[] = [];
  let maxPeak = 0.001;

  for (let i = 0; i < barCount; i++) {
    const start = i * samplesPerBar;
    const end = Math.min(sampleCount, start + samplesPerBar);
    const step = Math.max(1, Math.floor((end - start) / 180));
    let sumSq = 0;
    let count = 0;
    for (let s = start; s < end; s += step) {
      const sample = view.getInt16(s * 2, true) / 32768;
      sumSq += sample * sample;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    rawPeaks.push(rms);
    if (rms > maxPeak) maxPeak = rms;
  }

  return rawPeaks.map((val) => {
    const normalized = val / maxPeak;
    return Math.max(0.08, Math.min(1, Math.pow(normalized, 0.72)));
  });
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
  const total = Math.round(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const mm = String(mins).padStart(2, '0');
  const ss = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(1)} MB`;
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).length;
}

export function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 2500);
}

export function makeAudioKey(volumeId: number, chapterId: number): string {
  return `${volumeId}:${chapterId}`;
}

// IndexedDB v2: stores 9-volume metadata/PDF blobs and per-volume chapter WAV audio.
const DB_NAME = 'ilmu_keyakinan_audio_db';
const DB_VERSION = 2;
const LEGACY_AUDIO_STORE = 'chapter_audio';
const VOLUME_AUDIO_STORE = 'volume_audio';
const VOLUMES_STORE = 'volumes';

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(LEGACY_AUDIO_STORE)) {
        db.createObjectStore(LEGACY_AUDIO_STORE, { keyPath: 'chapterId' });
      }
      if (!db.objectStoreNames.contains(VOLUME_AUDIO_STORE)) {
        db.createObjectStore(VOLUME_AUDIO_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(VOLUMES_STORE)) {
        db.createObjectStore(VOLUMES_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveVolumeAudioToDb(
  volumeId: number,
  record: GeneratedChapterAudio
): Promise<void> {
  try {
    const db = await openAudioDb();
    const keyed: GeneratedChapterAudio = {
      ...record,
      volumeId,
      key: makeAudioKey(volumeId, record.chapterId),
    };
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(VOLUME_AUDIO_STORE, 'readwrite');
      tx.objectStore(VOLUME_AUDIO_STORE).put(keyed);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-fatal if browser storage is restricted
  }
}

export async function loadAllVolumeAudioFromDb(): Promise<
  Record<number, Record<number, GeneratedChapterAudio>>
> {
  const result: Record<number, Record<number, GeneratedChapterAudio>> = {};
  try {
    const db = await openAudioDb();

    // Load v2 keyed audio records
    const v2Items = await new Promise<GeneratedChapterAudio[]>(
      (resolve, reject) => {
        const tx = db.transaction(VOLUME_AUDIO_STORE, 'readonly');
        const req = tx.objectStore(VOLUME_AUDIO_STORE).getAll();
        req.onsuccess = () =>
          resolve((req.result as GeneratedChapterAudio[]) ?? []);
        req.onerror = () => reject(req.error);
      }
    );

    for (const item of v2Items) {
      const volId = item.volumeId ?? 1;
      if (!result[volId]) result[volId] = {};
      result[volId][item.chapterId] = item;
    }

    // Seamlessly read any legacy v1 Jilid 1 records if not superseded by v2
    const legacyItems = await new Promise<GeneratedChapterAudio[]>(
      (resolve, reject) => {
        const tx = db.transaction(LEGACY_AUDIO_STORE, 'readonly');
        const req = tx.objectStore(LEGACY_AUDIO_STORE).getAll();
        req.onsuccess = () =>
          resolve((req.result as GeneratedChapterAudio[]) ?? []);
        req.onerror = () => reject(req.error);
      }
    );

    for (const item of legacyItems) {
      if (!result[1]) result[1] = {};
      if (!result[1][item.chapterId]) {
        result[1][item.chapterId] = {
          ...item,
          volumeId: 1,
          key: makeAudioKey(1, item.chapterId),
        };
      }
    }
  } catch {
    // Non-fatal
  }
  return result;
}

export async function clearVolumeAudioFromDb(volumeId: number): Promise<void> {
  try {
    const db = await openAudioDb();
    const allItems = await new Promise<GeneratedChapterAudio[]>(
      (resolve, reject) => {
        const tx = db.transaction(VOLUME_AUDIO_STORE, 'readonly');
        const req = tx.objectStore(VOLUME_AUDIO_STORE).getAll();
        req.onsuccess = () =>
          resolve((req.result as GeneratedChapterAudio[]) ?? []);
        req.onerror = () => reject(req.error);
      }
    );

    await new Promise<void>((resolve, reject) => {
      const stores =
        volumeId === 1
          ? [VOLUME_AUDIO_STORE, LEGACY_AUDIO_STORE]
          : [VOLUME_AUDIO_STORE];
      const tx = db.transaction(stores, 'readwrite');
      const vStore = tx.objectStore(VOLUME_AUDIO_STORE);
      for (const item of allItems) {
        if ((item.volumeId ?? 1) === volumeId && item.key) {
          vStore.delete(item.key);
        }
      }
      if (volumeId === 1) {
        tx.objectStore(LEGACY_AUDIO_STORE).clear();
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-fatal
  }
}

export async function saveVolumeRecordToDb(
  volume: VolumeRecord
): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(VOLUMES_STORE, 'readwrite');
      tx.objectStore(VOLUMES_STORE).put(volume);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-fatal
  }
}

export async function loadAllVolumesFromDb(): Promise<
  Record<number, VolumeRecord>
> {
  const map: Record<number, VolumeRecord> = {};
  try {
    const db = await openAudioDb();
    const items = await new Promise<VolumeRecord[]>((resolve, reject) => {
      const tx = db.transaction(VOLUMES_STORE, 'readonly');
      const req = tx.objectStore(VOLUMES_STORE).getAll();
      req.onsuccess = () => resolve((req.result as VolumeRecord[]) ?? []);
      req.onerror = () => reject(req.error);
    });
    for (const item of items) {
      map[item.id] = item;
    }
  } catch {
    // Non-fatal
  }
  return map;
}

export async function deleteVolumeRecordFromDb(
  volumeId: number
): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(VOLUMES_STORE, 'readwrite');
      tx.objectStore(VOLUMES_STORE).delete(volumeId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Non-fatal
  }
}
