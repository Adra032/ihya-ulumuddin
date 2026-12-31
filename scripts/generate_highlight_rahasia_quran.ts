import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;
if (!API_KEY) {
  console.error('Missing GEMINI_API_KEY');
  process.exit(1);
}

const audioAi = new GoogleGenAI({
  apiKey: API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const MODEL = process.env.TTS_MODEL || 'gemini-3.8-flash-tts';
const VOICE = 'Charon';
const STYLE_PROMPT =
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk membaca materi keislaman. Apabila menemukan tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, beri jeda sekitar 550 ms di setiap paragraf baru untuk ruang bernapas dan perenungan, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);
const INTER_PART_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 22000;

const CACHE_DIR = '/tmp/pilihan_quran_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/2i_Rahasia_Al-Qur_an__Ihya__Ulumiddin__50da4456.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const RAHASIA_QURAN_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Rahasia Al-Qur’an: Keutamaan, Adab Lahir, Sepuluh Adab Batin, dan Penutup',
    displayParagraphs: [
      'Rahasia Al-Qur’an (أَسْرَارُ الْقُرْآنِ)',
      'Terjemahan Ihya’ ‘Ulumiddin jilid 2, Bagian Kedelapan: Adab Membaca Al-Qur’an.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah,',
      'Kalau ada surat dari orang yang sangat kita cintai, kita membacanya pelan-pelan, mengulangnya, dan memikirkan maksud tiap kalimat. Imam Al-Ghazali menukil sebuah teguran yang menyentuh: Allah seakan bertanya, mengapa surat dari temanmu engkau baca sungguh-sungguh, sedangkan kitab-Ku engkau lewati begitu saja?',
      'Al-Qur’an adalah Kalāmullāh (كَلَامُ اللَّهِ), firman Allah, cahaya (an-nūr) (النُّورُ), obat (asy-syifā’) (الشِّفَاءُ), dan tali yang kokoh (al-ḥablul matīn) (الْحَبْلُ الْمَتِينُ). Allah sendiri menjaganya:',
      'إِنَّا نَحْنُ نَزَّلْنَا الذِّكْرَ وَإِنَّا لَهُ لَحَافِظُونَ',
      '“Sesungguhnya Kami yang menurunkan Al-Qur’an, dan Kami pula yang menjaganya” (QS. Al-Hijr: 9).',
      'Keutamaan dan peringatan',
      'Nabi ﷺ bersabda:',
      'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
      '“Sebaik-baik kalian adalah yang mempelajari Al-Qur’an dan mengajarkannya.” Setiap huruf bernilai sepuluh kebaikan. Alif lām mīm bukan satu huruf, melainkan tiga.',
      'Namun ada peringatan. Anas bin Malik berkata, betapa banyak pembaca Al-Qur’an yang justru dilaknat oleh Al-Qur’an. Misalnya orang yang membaca larangan berbuat zalim, sementara ia sendiri menzalimi. Ibnu Mas’ud mengingatkan bahwa Al-Qur’an diturunkan untuk diamalkan, tetapi sebagian orang menjadikan membacanya saja sebagai amalan. Ibarat menerima surat perintah raja untuk membangun, lalu surat itu hanya dibaca berulang-ulang, sementara bangunannya tidak pernah dikerjakan.',
      'Adab lahir',
      'Adab lahir, al-ādāb azh-zhāhirah (الْآدَابُ الظَّاهِرَةُ), antara lain: berwudu, menghadap kiblat, duduk dengan sopan, dan membaca ta‘awwudz. Bacalah dengan tartil (تَرْتِيل), perlahan dan jelas. Perindah suara, taḥsīnush shaut (تَحْسِينُ الصَّوْتِ). Sujudlah pada ayat sajdah (سَجْدَة). Keraskan atau lirihkan sesuai maslahat: lirih bila khawatir riyā’, keras bila membangkitkan semangat tanpa mengganggu orang lain.',
      'Tentang khatam, Nabi ﷺ bersabda:',
      'مَنْ قَرَأَ الْقُرْآنَ فِي أَقَلِّ مِنْ ثَلَاثٍ لَمْ يَفْقَهْهُ',
      '“Siapa yang mengkhatamkan Al-Qur’an kurang dari tiga hari, ia tidak akan memahaminya.” Satu juz sehari sudah baik. Yang penting istikamah dan paham.',
      'Sepuluh adab batin',
      'Inilah jantung pembahasan, a‘mālul bāthin (أَعْمَالُ الْبَاطِنِ).',
      'Pertama, memahami keagungan firman, fahmu ‘azhamatil kalām (فَهْمُ عَظَمَةِ الْكَلَامِ). Kalam Allah Mahaagung, tetapi dengan kasih-Nya disampaikan lewat huruf dan suara yang bisa kita pahami. Seperti matahari: kita tidak sanggup menatapnya, tetapi cahayanya menuntun jalan kita.',
      'Kedua, mengagungkan Yang berfirman, at-ta‘zhīm (التَّعْظِيمُ). Sebelum membuka mushaf, sadari siapa yang sedang berbicara. Mushaf tidak disentuh sembarangan, maka maknanya pun tidak masuk ke hati yang kotor.',
      'Ketiga, menghadirkan hati, huḍhūrul qalb (حُضُورُ الْقَلْبِ). Tinggalkan bisikan dan lamunan. Jauhkan ponsel. Allah berfirman:',
      'يَا يَحْيَىٰ خُذِ الْكِتَابَ بِقُوَّةٍ',
      '“Wahai Yahya, ambillah Kitab itu dengan sungguh-sungguh” (QS. Maryam: 12).',
      'Keempat, merenungkan, at-tadabbur (التَّدَبُّرُ). Sayyidina ‘Ali berkata bahwa tidak ada kebaikan pada bacaan tanpa tadabur. Rasulullah ﷺ pernah salat malam sambil mengulang-ulang satu ayat:',
      'إِنْ تُعَذِّبْهُمْ فَإِنَّهُمْ عِبَادُكَ وَإِنْ تَغْفِرْ لَهُمْ فَإِنَّكَ أَنْتَ الْعَزِيزُ الْحَكِيمُ',
      '“Jika Engkau menyiksa mereka, mereka adalah hamba-Mu. Jika Engkau mengampuni mereka, sungguh Engkau Mahaperkasa, Mahabijaksana” (QS. Al-Ma’idah: 118). Satu halaman yang direnungi bisa lebih mengubah daripada banyak halaman yang dikejar.',
      'Kelima, menggali pemahaman, at-tafahhum (التَّفَهُّمُ). Pada ayat tentang sifat Allah, kenali Dia. Pada ayat tentang ciptaan, saksikan perbuatan-Nya. Pada kisah para nabi, ambil keteguhannya. Pada kisah kaum yang dibinasakan, ambil peringatannya.',
      'Keenam, menyingkirkan penghalang, at-takhallī ‘an mawāni‘il fahm (التَّخَلِّي عَنْ مَوَانِعِ الْفَهْمِ). Penghalangnya disebut hijāb (حِجَاب), ada empat. Sibuk hanya dengan bunyi huruf sampai lupa makna. Fanatik dan taqlīd (تَقْلِيد) buta. Terus berbuat dosa, sombong, dan rakus dunia. Menyangka tidak ada lagi yang bisa digali di luar apa yang pernah didengar. Hati itu seperti cermin. Debu dosa membuat cahaya tidak memantul.',
      'Ketujuh, merasa diri yang dituju, at-takhshīsh (التَّخْصِيصُ). Saat mendengar perintah, itu perintah untuk saya. Saat mendengar larangan, itu untuk saya. Muhammad bin Ka‘ab berkata, siapa yang Al-Qur’an telah sampai kepadanya, seakan Allah berbicara kepadanya. Jangan sibuk mencari ayat yang cocok untuk menegur orang lain.',
      'Kedelapan, membiarkan hati tersentuh, at-ta’atstsur (التَّأَثُّرُ). Ayat rahmat melahirkan harap. Ayat azab melahirkan takut.',
      'إِنَّمَا الْمُؤْمِنُونَ الَّذِينَ إِذَا ذُكِرَ اللَّهُ وَجِلَتْ قُلُوبُهُمْ',
      '“Orang beriman adalah mereka yang bila disebut nama Allah, bergetar hatinya” (QS. Al-Anfal: 2). Ibnu Mas’ud pernah diminta membaca di hadapan Nabi ﷺ. Ketika sampai pada QS. An-Nisa’: 41, tentang Nabi yang menjadi saksi atas umatnya, beliau berkata, “Cukup,” dan air matanya mengalir.',
      'Kesembilan, meningkat, at-taraqqī (التَّرَقِّي). Ada tiga tingkatan. Terendah, membaca seakan-akan berdiri di hadapan Allah dan membaca kepada-Nya. Menengah, merasakan seakan-akan Allah sedang berbicara kepadanya. Tertinggi, tenggelam menyaksikan al-Mutakallim (الْمُتَكَلِّم), Yang berfirman, sampai lupa pada diri dan bacaannya. Inilah derajat al-muqarrabīn (الْمُقَرَّبِينَ).',
      'Kesepuluh, berlepas diri dari merasa suci, at-tabarri (التَّبَرِّي). Ketika membaca pujian bagi orang saleh, jangan merasa itu pasti kita. Berharaplah termasuk di dalamnya. Ketika membaca celaan bagi orang zalim dan lalai, periksalah diri.',
      'Menjaga batas dalam memahami',
      'Al-Qur’an memiliki makna lahir (azh-zhāhir) (الظَّاهِر) dan batin (al-bāthin) (الْبَاطِن) yang sangat luas. Namun ada peringatan tentang tafsīr bir-ra’yi (تَفْسِيرٌ بِالرَّأْيِ), menafsirkan menurut hawa nafsu:',
      'مَنْ قَالَ فِي الْقُرْآنِ بِرَأْيِهِ فَلْيَتَبَوَّأْ مَقْعَدَهُ مِنَ النَّارِ',
      '“Siapa berbicara tentang Al-Qur’an dengan pendapatnya sendiri, hendaklah ia bersiap menempati tempatnya di neraka.”',
      'Imam Al-Ghazali menjelaskan bahwa ini bukan larangan berpikir. Yang tercela adalah memaksakan ayat agar mendukung keinginan sendiri, atau berbicara tanpa menguasai makna lahir, bahasa, dan riwayat. Tadabur terbuka bagi semua. Menetapkan tafsir dan hukum perlu ilmu. Maka bacalah tafsir yang tepercaya dan bertanyalah kepada guru.',
      'Hadirin yang dimuliakan Allah, mulai malam ini cobalah satu latihan. Pilih lima ayat saja. Baca dengan tartil, baca terjemahnya, tanyakan “apa yang Allah minta dari saya?”, lalu amalkan satu hal esok hari.',
      'اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ، وَاجْعَلْهُ لِي إِمَامًا وَنُورًا وَهُدًى وَرَحْمَةً',
      '“Ya Allah, rahmatilah aku dengan Al-Qur’an, jadikanlah ia bagiku pemimpin, cahaya, petunjuk, dan rahmat.” Amin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Jilid 2 Bagian Keenam: Rahasia Al-Qur’an.',
      'Terjemahan Ihya’ ‘Ulumiddin jilid 2, Bagian Kedelapan: Adab Membaca Al-Qur’an.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah,',
      'Kalau ada surat dari orang yang sangat kita cintai, kita membacanya pelan-pelan, mengulangnya, dan memikirkan maksud tiap kalimat. Imam Al-Ghazali menukil sebuah teguran yang menyentuh: Allah seakan bertanya, mengapa surat dari temanmu engkau baca sungguh-sungguh, sedangkan kitab-Ku engkau lewati begitu saja?',
      'Al-Qur’an adalah Kalamullah, firman Allah, cahaya, an-nur, obat, asy-syifa’, dan tali yang kokoh, al-hablul matin. Allah sendiri menjaganya:',
      'إِنَّا نَحْنُ نَزَّلْنَا الذِّكْرَ وَإِنَّا لَهُ لَحَافِظُونَ',
      '“Sesungguhnya Kami yang menurunkan Al-Qur’an, dan Kami pula yang menjaganya” (Surah Al-Hijr ayat 9).',
      'Keutamaan dan peringatan.',
      'Nabi shallallahu ‘alaihi wasallam bersabda:',
      'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
      '“Sebaik-baik kalian adalah yang mempelajari Al-Qur’an dan mengajarkannya.” Setiap huruf bernilai sepuluh kebaikan. Alif lam mim bukan satu huruf, melainkan tiga.',
      'Namun ada peringatan. Anas bin Malik berkata, betapa banyak pembaca Al-Qur’an yang justru dilaknat oleh Al-Qur’an. Misalnya orang yang membaca larangan berbuat zalim, sementara ia sendiri menzalimi. Ibnu Mas’ud mengingatkan bahwa Al-Qur’an diturunkan untuk diamalkan, tetapi sebagian orang menjadikan membacanya saja sebagai amalan. Ibarat menerima surat perintah raja untuk membangun, lalu surat itu hanya dibaca berulang-ulang, sementara bangunannya tidak pernah dikerjakan.',
      'Adab lahir.',
      'Adab lahir, al-adab azh-zhahirah, antara lain: berwudu, menghadap kiblat, duduk dengan sopan, dan membaca ta‘awwudz. Bacalah dengan tartil, perlahan dan jelas. Perindah suara, tahsinush shaut. Sujudlah pada ayat sajdah. Keraskan atau lirihkan sesuai maslahat: lirih bila khawatir riya’, keras bila membangkitkan semangat tanpa mengganggu orang lain.',
      'Tentang khatam, Nabi shallallahu ‘alaihi wasallam bersabda:',
      'مَنْ قَرَأَ الْقُرْآنَ فِي أَقَلِّ مِنْ ثَلَاثٍ لَمْ يَفْقَهْهُ',
      '“Siapa yang mengkhatamkan Al-Qur’an kurang dari tiga hari, ia tidak akan memahaminya.” Satu juz sehari sudah baik. Yang penting istikamah dan paham.',
      'Sepuluh adab batin.',
      'Inilah jantung pembahasan, a‘malul bathin.',
      'Pertama, memahami keagungan firman, fahmu ‘azhamatil kalam. Kalam Allah Mahaagung, tetapi dengan kasih-Nya disampaikan lewat huruf dan suara yang bisa kita pahami. Seperti matahari: kita tidak sanggup menatapnya, tetapi cahayanya menuntun jalan kita.',
      'Kedua, mengagungkan Yang berfirman, at-ta‘zhim. Sebelum membuka mushaf, sadari siapa yang sedang berbicara. Mushaf tidak disentuh sembarangan, maka maknanya pun tidak masuk ke hati yang kotor.',
      'Ketiga, menghadirkan hati, hudhurul qalb. Tinggalkan bisikan dan lamunan. Jauhkan ponsel. Allah berfirman:',
      'يَا يَحْيَىٰ خُذِ الْكِتَابَ بِقُوَّةٍ',
      '“Wahai Yahya, ambillah Kitab itu dengan sungguh-sungguh” (Surah Maryam ayat 12).',
      'Keempat, merenungkan, at-tadabbur. Sayyidina ‘Ali berkata bahwa tidak ada kebaikan pada bacaan tanpa tadabur. Rasulullah shallallahu ‘alaihi wasallam pernah salat malam sambil mengulang-ulang satu ayat:',
      'إِنْ تُعَذِّبْهُمْ فَإِنَّهُمْ عِبَادُكَ وَإِنْ تَغْفِرْ لَهُمْ فَإِنَّكَ أَنْتَ الْعَزِيزُ الْحَكِيمُ',
      '“Jika Engkau menyiksa mereka, mereka adalah hamba-Mu. Jika Engkau mengampuni mereka, sungguh Engkau Mahaperkasa, Mahabijaksana” (Surah Al-Ma’idah ayat 118). Satu halaman yang direnungi bisa lebih mengubah daripada banyak halaman yang dikejar.',
      'Kelima, menggali pemahaman, at-tafahhum. Pada ayat tentang sifat Allah, kenali Dia. Pada ayat tentang ciptaan, saksikan perbuatan-Nya. Pada kisah para nabi, ambil keteguhannya. Pada kisah kaum yang dibinasakan, ambil peringatannya.',
      'Keenam, menyingkirkan penghalang, at-takhalli ‘an mawani‘il fahm. Penghalangnya disebut hijab, ada empat. Sibuk hanya dengan bunyi huruf sampai lupa makna. Fanatik dan taqlid buta. Terus berbuat dosa, sombong, dan rakus dunia. Menyangka tidak ada lagi yang bisa digali di luar apa yang pernah didengar. Hati itu seperti cermin. Debu dosa membuat cahaya tidak memantul.',
      'Ketujuh, merasa diri yang dituju, at-takhshish. Saat mendengar perintah, itu perintah untuk saya. Saat mendengar larangan, itu untuk saya. Muhammad bin Ka‘ab berkata, siapa yang Al-Qur’an telah sampai kepadanya, seakan Allah berbicara kepadanya. Jangan sibuk mencari ayat yang cocok untuk menegur orang lain.',
      'Kedelapan, membiarkan hati tersentuh, at-ta’atstsur. Ayat rahmat melahirkan harap. Ayat azab melahirkan takut.',
      'إِنَّمَا الْمُؤْمِنُونَ الَّذِينَ إِذَا ذُكِرَ اللَّهُ وَجِلَتْ قُلُوبُهُمْ',
      '“Orang beriman adalah mereka yang bila disebut nama Allah, bergetar hatinya” (Surah Al-Anfal ayat 2). Ibnu Mas’ud pernah diminta membaca di hadapan Nabi shallallahu ‘alaihi wasallam. Ketika sampai pada Surah An-Nisa’ ayat 41, tentang Nabi yang menjadi saksi atas umatnya, beliau berkata, “Cukup,” dan air matanya mengalir.',
      'Kesembilan, meningkat, at-taraqqi. Ada tiga tingkatan. Terendah, membaca seakan-akan berdiri di hadapan Allah dan membaca kepada-Nya. Menengah, merasakan seakan-akan Allah sedang berbicara kepadanya. Tertinggi, tenggelam menyaksikan al-Mutakallim, Yang berfirman, sampai lupa pada diri dan bacaannya. Inilah derajat al-muqarrabin.',
      'Kesepuluh, berlepas diri dari merasa suci, at-tabarri. Ketika membaca pujian bagi orang saleh, jangan merasa itu pasti kita. Berharaplah termasuk di dalamnya. Ketika membaca celaan bagi orang zalim dan lalai, periksalah diri.',
      'Menjaga batas dalam memahami.',
      'Al-Qur’an memiliki makna lahir, azh-zhahir, dan batin, al-bathin, yang sangat luas. Namun ada peringatan tentang tafsir bir-ra’yi, menafsirkan menurut hawa nafsu:',
      'مَنْ قَالَ فِي الْقُرْآنِ بِرَأْيِهِ فَلْيَتَبَوَّأْ مَقْعَدَهُ مِنَ النَّارِ',
      '“Siapa berbicara tentang Al-Qur’an dengan pendapatnya sendiri, hendaklah ia bersiap menempati tempatnya di neraka.”',
      'Imam Al-Ghazali menjelaskan bahwa ini bukan larangan berpikir. Yang tercela adalah memaksakan ayat agar mendukung keinginan sendiri, atau berbicara tanpa menguasai makna lahir, bahasa, dan riwayat. Tadabur terbuka bagi semua. Menetapkan tafsir dan hukum perlu ilmu. Maka bacalah tafsir yang tepercaya dan bertanyalah kepada guru.',
      'Hadirin yang dimuliakan Allah, mulai malam ini cobalah satu latihan. Pilih lima ayat saja. Baca dengan tartil, baca terjemahnya, tanyakan “apa yang Allah minta dari saya?”, lalu amalkan satu hal esok hari.',
      'اللَّهُمَّ ارْحَمْنِي بِالْقُرْآنِ، وَاجْعَلْهُ لِي إِمَامًا وَنُورًا وَهُدًى وَرَحْمَةً',
      '“Ya Allah, rahmatilah aku dengan Al-Qur’an, jadikanlah ia bagiku pemimpin, cahaya, petunjuk, dan rahmat.” Amin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
  },
];

function readAscii(buf: Buffer, start: number, len: number): string {
  return buf.toString('ascii', start, start + len);
}

function parseWavPcm(wavBuffer: Buffer): Buffer {
  if (
    wavBuffer.length >= 12 &&
    readAscii(wavBuffer, 0, 4) === 'RIFF' &&
    readAscii(wavBuffer, 8, 4) === 'WAVE'
  ) {
    let offset = 12;
    let dataStart = 44;
    let dataSize = Math.max(0, wavBuffer.length - 44);
    while (offset + 8 <= wavBuffer.length) {
      const id = readAscii(wavBuffer, offset, 4);
      const size = wavBuffer.readUInt32LE(offset + 4);
      const payload = offset + 8;
      if (id === 'data') {
        dataStart = payload;
        dataSize = Math.min(size, wavBuffer.length - payload);
        break;
      }
      offset = payload + size + (size % 2);
    }
    return wavBuffer.subarray(dataStart, dataStart + dataSize);
  }
  return wavBuffer;
}

function buildWav(pcmBuffers: Buffer[]): Buffer {
  const dataLength = pcmBuffers.reduce((sum, b) => sum + b.length, 0);
  const blockAlign = CHANNELS * (BITS_PER_SAMPLE / 8);
  const byteRate = SAMPLE_RATE * blockAlign;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + dataLength, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(CHANNELS, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(BITS_PER_SAMPLE, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(dataLength, 40);
  return Buffer.concat([header, ...pcmBuffers]);
}

function silenceBuffer(ms: number): Buffer {
  const samples = Math.round((SAMPLE_RATE * ms) / 1000);
  return Buffer.alloc(samples * 2);
}

function extractWaveformPeaks(pcm: Buffer, barCount = 92): number[] {
  const totalSamples = Math.floor(pcm.length / 2);
  if (totalSamples === 0) return Array.from({ length: barCount }, () => 0.15);
  const blockSize = Math.max(1, Math.floor(totalSamples / barCount));
  const raw: number[] = [];
  let maxVal = 0.01;
  for (let i = 0; i < barCount; i++) {
    const start = i * blockSize;
    const end = Math.min(totalSamples, start + blockSize);
    let sumSq = 0;
    let count = 0;
    for (let s = start; s < end; s += 2) {
      const sample = pcm.readInt16LE(s * 2) / 32768;
      sumSq += sample * sample;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    raw.push(rms);
    if (rms > maxVal) maxVal = rms;
  }
  return raw.map((v) =>
    Number(Math.min(1, Math.max(0.08, v / maxVal)).toFixed(3))
  );
}

function extractAudioBase64(interaction: unknown): string | null {
  const typed = interaction as {
    output_audio?: { data?: string; mime_type?: string };
    steps?: Array<{
      type?: string;
      content?: Array<{ type?: string; data?: string; mime_type?: string }>;
    }>;
  };
  if (typed?.output_audio?.data) return typed.output_audio.data;
  if (Array.isArray(typed?.steps)) {
    for (let i = typed.steps.length - 1; i >= 0; i--) {
      const step = typed.steps[i];
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block?.type === 'audio' && block.data) return block.data;
        }
      }
    }
  }
  return null;
}

function cachePathFor(text: string): string {
  const hash = crypto
    .createHash('sha1')
    .update(`quran:${MODEL}:${VOICE}:${text}`)
    .digest('hex')
    .slice(0, 14);
  return path.join(CACHE_DIR, `${hash}.pcm`);
}

let lastRequestTime = 0;

async function synthesizeText(text: string, label: string): Promise<Buffer> {
  const cPath = cachePathFor(text);
  if (fs.existsSync(cPath)) {
    const cached = fs.readFileSync(cPath);
    if (cached.length > 2000) {
      console.log(
        `  [CACHE] ${label} (${(cached.length / BYTES_PER_SEC).toFixed(2)}s)`
      );
      return cached;
    }
  }

  const maxAttempts = 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const waitGap = Math.max(
      0,
      lastRequestTime + MIN_REQUEST_INTERVAL_MS - Date.now()
    );
    if (waitGap > 0) {
      console.log(`  [WAIT] ${(waitGap / 1000).toFixed(1)}s before ${label}`);
      await new Promise((r) => setTimeout(r, waitGap));
    }
    try {
      lastRequestTime = Date.now();
      const interaction = await audioAi.interactions.create({
        model: MODEL,
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: STYLE_PROMPT,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: 'id-ID',
              voice: VOICE,
            },
          ],
        },
        store: false,
      });

      const base64Audio = extractAudioBase64(interaction);
      if (!base64Audio) throw new Error('No audio returned');
      const pcm = parseWavPcm(Buffer.from(base64Audio, 'base64'));
      if (pcm.length < 1000) {
        throw new Error(`PCM too short (${pcm.length} bytes)`);
      }
      fs.writeFileSync(cPath, pcm);
      console.log(
        `  [OK:${MODEL}] ${label} (${(pcm.length / BYTES_PER_SEC).toFixed(2)}s, ${text.length} chars)`
      );
      return pcm;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`  [ERR ${attempt}/${maxAttempts}] ${label}: ${msg}`);
      if (msg.toLowerCase().includes('per day')) {
        throw err;
      }
      const m = msg.match(/retry in\s+([\d.]+)\s*s/i);
      const delay = m ? Math.ceil(Number(m[1]) * 1000) + 2500 : 10000;
      if (attempt === maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw new Error(`Failed: ${label}`);
}

function encodeMp3(wavPath: string, mp3Path: string): void {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      wavPath,
      '-ac',
      '1',
      '-ar',
      String(SAMPLE_RATE),
      '-b:a',
      '128k',
      '-codec:a',
      'libmp3lame',
      '-id3v2_version',
      '3',
      mp3Path,
    ],
    { stdio: 'pipe' }
  );
}

async function main() {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const pcmList: Buffer[] = [];
  for (const part of RAHASIA_QURAN_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Quran_Part${part.numberLabel}`);
    pcmList.push(pcm);
  }

  const masterPcmParts: Buffer[] = [];
  const metaSummary: Array<{
    id: number;
    numberLabel: string;
    title: string;
    timeRange: string;
    estimatedSeconds: number;
    paragraphs: string[];
    embeddedAudioUrl: string;
    embeddedDurationSec: number;
    embeddedSizeBytes: number;
    embeddedPeaks: number[];
  }> = [];

  let cursorSec = 0;

  for (let pIdx = 0; pIdx < RAHASIA_QURAN_PARTS.length; pIdx++) {
    const part = RAHASIA_QURAN_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `quran_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-quran-${part.numberLabel}.mp3`;
    const mp3Path = path.join(OUT_DIR, mp3Name);
    fs.writeFileSync(wavPath, buildWav([pcm]));
    encodeMp3(wavPath, mp3Path);

    const durSec = Number((pcm.length / BYTES_PER_SEC).toFixed(2));
    const stat = fs.statSync(mp3Path);
    const fmt = (s: number) => {
      const total = Math.round(s);
      const m = Math.floor(total / 60);
      const sec = total % 60;
      return `${m}:${String(sec).padStart(2, '0')}`;
    };
    const startSec = cursorSec;
    const endSec = startSec + durSec;
    cursorSec = endSec + INTER_PART_PAUSE_MS / 1000;

    metaSummary.push({
      id: part.id,
      numberLabel: part.numberLabel,
      title: part.title,
      timeRange: `${fmt(startSec)}–${fmt(endSec)}`,
      estimatedSeconds: Math.round(durSec),
      paragraphs: part.displayParagraphs,
      embeddedAudioUrl: `/assets/audio/${mp3Name}`,
      embeddedDurationSec: durSec,
      embeddedSizeBytes: stat.size,
      embeddedPeaks: extractWaveformPeaks(pcm, 92),
    });

    if (pIdx > 0) {
      masterPcmParts.push(silenceBuffer(INTER_PART_PAUSE_MS));
    }
    masterPcmParts.push(pcm);
    console.log(
      `-> Saved ${mp3Name}: ${durSec.toFixed(1)}s, ${(stat.size / 1024).toFixed(0)} KB`
    );
  }

  const masterPcm = Buffer.concat(masterPcmParts);
  const masterWavPath = path.join(CACHE_DIR, 'quran_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-quran-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== RAHASIA QURAN MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/rahasiaQuranData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const RAHASIA_QURAN_VOLUME_ID = 107;
export const RAHASIA_QURAN_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const RAHASIA_QURAN_MASTER_MP3_URL = '/assets/audio/pilihan-quran-lengkap.mp3';
export const RAHASIA_QURAN_MASTER_DURATION_SEC = ${masterDurSec};
export const RAHASIA_QURAN_MASTER_SIZE_BYTES = ${masterStat.size};

export const RAHASIA_QURAN_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const RAHASIA_QURAN_VOLUME: VolumeRecord = {
  id: RAHASIA_QURAN_VOLUME_ID,
  category: 'intisari-jilid',
  topicTag: 'Jilid 2',
  hasArabic: true,
  title: 'Jilid 2 Bagian Keenam: Rahasia Al-Qur’an',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: '2i_Rahasia_Al-Quran_Ihya_Ulumiddin.pdf',
  pdfUrl: RAHASIA_QURAN_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 3,
  embeddedMasterMp3Url: RAHASIA_QURAN_MASTER_MP3_URL,
  embeddedMasterDurationSec: RAHASIA_QURAN_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: RAHASIA_QURAN_MASTER_SIZE_BYTES,
  chapters: RAHASIA_QURAN_EMBEDDED_CHAPTERS,
  isBuiltIn: true,
  updatedAt: ${Date.now()},
};
`;
  fs.writeFileSync(tsOutPath, tsContent);
  console.log(`Embedded TS module written to ${tsOutPath}`);
}

main().catch((err) => {
  console.error('FATAL:', err instanceof Error ? err.message : err);
  process.exit(1);
});
