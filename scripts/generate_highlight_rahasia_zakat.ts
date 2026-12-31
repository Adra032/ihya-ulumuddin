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
// Exact same style prompt & pause settings as Jilid 7
const STYLE_PROMPT =
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk membaca materi keislaman. Apabila menemukan tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, beri jeda sekitar 550 ms di setiap paragraf baru untuk ruang bernapas dan perenungan, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);
const INTER_PART_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 22000;

const CACHE_DIR = '/tmp/pilihan_zakat_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/2h_Rahasia_Zakat__Ihya__Ulumiddin__209830cb.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const RAHASIA_ZAKAT_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Pembuka dan Rahasia Pertama sampai Keempat',
    displayParagraphs: [
      'Rahasia Zakat (أَسْرَارُ الزَّكَاةِ)',
      'Terjemahan Ihya’ ‘Ulumiddin jilid 2, Bagian Kelima.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah,',
      'Kalau mendengar kata zakat, yang sering terbayang adalah hitungan: berapa nishāb-nya, berapa persennya, kapan dibayar. Semua itu penting. Tetapi Imam al-Ghazali mengajak kita bertanya lebih dalam: ketika harta keluar dari tangan kita, apakah cinta dunia juga keluar dari hati kita?',
      'Az-zakāh (الزَّكَاةُ) secara bahasa bermakna suci dan tumbuh. Zakat adalah salah satu dari lima rukun Islam, arkānul Islām (أَرْكَانُ الْإِسْلَامِ). Al-Qur’an berulang kali menggandengkannya dengan salat:',
      'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ',
      '“Dirikanlah salat dan tunaikanlah zakat” (QS. Al-Baqarah: 43).',
      'Allah juga memberi ancaman keras kepada mereka yang menimbun emas dan perak tanpa menunaikan haknya (QS. At-Taubah: 34). Harta yang wajib dizakati antara lain ternak, hasil tanaman, emas dan perak, perniagaan, barang temuan (rikāz, رِكَاز) dan tambang, serta zakat fitrah. Rincian hitungannya ada di kitab fikih. Malam ini kita menyelami rahasianya.',
      'Rahasia pertama: mengapa harta diminta',
      'Ada tiga alasan.',
      'Pertama, ujian tauhid dan cinta, imtiḥānul maḥabbah (إِمْتِحَانُ الْمَحَبَّةِ). Kita sudah bersyahadat bahwa tidak ada yang berhak disembah selain Allah. Pengakuan cinta perlu bukti, dan buktinya adalah kerelaan melepas sesuatu yang kita sayangi. Bagi kebanyakan manusia, itu adalah harta, al-māl (الْمَالُ). Allah berfirman:',
      'إِنَّ اللَّهَ اشْتَرَىٰ مِنَ الْمُؤْمِنِينَ أَنْفُسَهُمْ وَأَمْوَالَهُمْ بِأَنَّ لَهُمُ الْجَنَّةَ',
      '“Sesungguhnya Allah membeli dari orang-orang mukmin diri dan harta mereka dengan surga sebagai balasannya” (QS. At-Taubah: 111).',
      'Dalam hal ini manusia terbagi tiga. Golongan tertinggi rela menyerahkan sebagian besar bahkan seluruh hartanya. Abu Bakar radhiyallahu ‘anhu pernah membawa semua hartanya, dan ketika ditanya apa yang ditinggalkan untuk keluarganya, beliau menjawab: Allah dan Rasul-Nya. Umar membawa setengahnya. Golongan menengah mengambil harta sekadar kebutuhan, lalu kelebihannya untuk kebaikan, tidak berhenti pada zakat. Golongan terendah mengeluarkan persis sebesar yang wajib, tidak lebih dan tidak kurang. Kewajibannya gugur, tetapi hatinya masih condong kepada harta. Kita ada di golongan mana?',
      'Kedua, membersihkan diri dari sifat kikir, asy-syuḥḥ (الشُّحُّ) atau al-bukhl (الْبُخْلُ). Allah berfirman:',
      'وَمَنْ يُوقَ شُحَّ نَفْسِهِ فَأُولَٰئِكَ هُمُ الْمُفْلِحُونَ',
      '“Siapa yang dijaga dari kekikiran dirinya, merekalah orang yang beruntung” (QS. Al-Hasyr: 9).',
      'Nabi ﷺ menyebut tiga perkara yang membinasakan, al-muhlikāt (الْمُهْلِكَاتُ): kikir yang ditaati, hawa nafsu yang diikuti, dan bangga kepada diri sendiri. Kikir diobati dengan membiasakan memberi. Itulah tazkiyah (تَزْكِيَة), penyucian.',
      'Ketiga, mensyukuri nikmat, syukrun ni‘mah (شُكْرُ النِّعْمَةِ). Ibadah badan adalah syukur atas nikmat badan. Ibadah harta adalah syukur atas nikmat harta. Maka betapa tidak pantas bila orang yang dicukupkan melihat saudaranya terpaksa meminta, lalu ia berpaling.',
      'Para ulama tabi’in seperti asy-Sya’bi bahkan mengingatkan bahwa pada harta ada hak selain zakat, dengan dalil:',
      'وَآتَى الْمَالَ عَلَىٰ حُبِّهِ ذَوِي الْقُرْبَىٰ وَالْيَتَامَىٰ وَالْمَسَاكِينَ',
      '“Dan memberikan harta yang dicintainya kepada kerabat, anak yatim, dan orang miskin” (QS. Al-Baqarah: 177).',
      'Rahasia kedua sampai keempat: waktu dan cara',
      'Kedua, bersegera, at-ta‘jīl (التَّعْجِيلُ). Jangan menunggu ditagih atau sampai batas akhir. Ketika hati tergerak untuk memberi, itu ilham kebaikan. Segera laksanakan, sebab hati mudah berbolak-balik, dan setan akan membisikkan rasa takut miskin, al-faqr (الْفَقْرُ). Pilih pula waktu yang mulia, seperti bulan Muharram, Ramadan, dan awal Dzulhijjah. Rasulullah ﷺ paling dermawan pada bulan Ramadan. Ingat, memilih waktu mulia bukan alasan menunda zakat yang sudah jatuh tempo.',
      'Ketiga, merahasiakan, al-isrār (الْإِسْرَارُ). Ini menjauhkan kita dari riyā’ (الرِّيَاءُ), ingin dilihat, dan sum‘ah (السُّمْعَةُ), ingin didengar. Ia juga menjaga kehormatan penerima. Di antara tujuh golongan yang dinaungi Allah pada hari tiada naungan selain naungan-Nya adalah orang yang bersedekah dengan sembunyi:',
      'حَتَّىٰ لَا تَعْلَمَ شِمَالُهُ مَا تُنْفِقُ يَمِينُهُ',
      '“Sampai tangan kirinya tidak tahu apa yang diberikan tangan kanannya.”',
      'Sebagian orang saleh dahulu menaruh pemberian di jalan yang biasa dilalui orang fakir, agar penerima tidak tahu siapa pemberinya.',
      'Keempat, menampakkan bila ada maslahat, al-iẓhār (الْإِظْهَارُ). Allah menggabungkan keduanya:',
      'إِنْ تُبْدُوا الصَّدَقَاتِ فَنِعِمَّا هِيَ ۖ وَإِنْ تُخْفُوهَا وَتُؤْتُوهَا الْفُقَرَاءَ فَهُوَ خَيْرٌ لَكُمْ',
      '“Jika kamu menampakkan sedekahmu, itu baik. Dan jika kamu menyembunyikannya serta memberikannya kepada orang fakir, itu lebih baik bagimu” (QS. Al-Baqarah: 271).',
      'Menampakkan boleh bila tujuannya mengajak orang lain, dengan syarat hati bersih dari pamer dan penerima tidak dipermalukan. Sebelum mengunggah foto penyerahan bantuan, tanyakan: ini untuk menggerakkan orang, atau untuk menaikkan nama saya?',
    ],
    spokenParagraphs: [
      'Jilid 2 Bagian Ketiga: Rahasia Zakat.',
      'Terjemahan Ihya’ ‘Ulumiddin jilid 2, Bagian Kelima.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah,',
      'Kalau mendengar kata zakat, yang sering terbayang adalah hitungan: berapa nishab-nya, berapa persennya, kapan dibayar. Semua itu penting. Tetapi Imam al-Ghazali mengajak kita bertanya lebih dalam: ketika harta keluar dari tangan kita, apakah cinta dunia juga keluar dari hati kita?',
      'Az-zakah secara bahasa bermakna suci dan tumbuh. Zakat adalah salah satu dari lima rukun Islam, arkanul Islam. Al-Qur’an berulang kali menggandengkannya dengan salat:',
      'وَأَقِيمُوا الصَّلَاةَ وَآتُوا الزَّكَاةَ',
      '“Dirikanlah salat dan tunaikanlah zakat” (Surah Al-Baqarah ayat 43).',
      'Allah juga memberi ancaman keras kepada mereka yang menimbun emas dan perak tanpa menunaikan haknya (Surah At-Taubah ayat 34). Harta yang wajib dizakati antara lain ternak, hasil tanaman, emas dan perak, perniagaan, barang temuan atau rikaz dan tambang, serta zakat fitrah. Rincian hitungannya ada di kitab fikih. Malam ini kita menyelami rahasianya.',
      'Rahasia pertama: mengapa harta diminta.',
      'Ada tiga alasan.',
      'Pertama, ujian tauhid dan cinta, imtihanul mahabbah. Kita sudah bersyahadat bahwa tidak ada yang berhak disembah selain Allah. Pengakuan cinta perlu bukti, dan buktinya adalah kerelaan melepas sesuatu yang kita sayangi. Bagi kebanyakan manusia, itu adalah harta, al-mal. Allah berfirman:',
      'إِنَّ اللَّهَ اشْتَرَىٰ مِنَ الْمُؤْمِنِينَ أَنْفُسَهُمْ وَأَمْوَالَهُمْ بِأَنَّ لَهُمُ الْجَنَّةَ',
      '“Sesungguhnya Allah membeli dari orang-orang mukmin diri dan harta mereka dengan surga sebagai balasannya” (Surah At-Taubah ayat 111).',
      'Dalam hal ini manusia terbagi tiga. Golongan tertinggi rela menyerahkan sebagian besar bahkan seluruh hartanya. Abu Bakar radhiyallahu ‘anhu pernah membawa semua hartanya, dan ketika ditanya apa yang ditinggalkan untuk keluarganya, beliau menjawab: Allah dan Rasul-Nya. Umar membawa setengahnya. Golongan menengah mengambil harta sekadar kebutuhan, lalu kelebihannya untuk kebaikan, tidak berhenti pada zakat. Golongan terendah mengeluarkan persis sebesar yang wajib, tidak lebih dan tidak kurang. Kewajibannya gugur, tetapi hatinya masih condong kepada harta. Kita ada di golongan mana?',
      'Kedua, membersihkan diri dari sifat kikir, asy-syuhh atau al-bukhl. Allah berfirman:',
      'وَمَنْ يُوقَ شُحَّ نَفْسِهِ فَأُولَٰئِكَ هُمُ الْمُفْلِحُونَ',
      '“Siapa yang dijaga dari kekikiran dirinya, merekalah orang yang beruntung” (Surah Al-Hasyr ayat 9).',
      'Nabi shallallahu ‘alaihi wasallam menyebut tiga perkara yang membinasakan, al-muhlikat: kikir yang ditaati, hawa nafsu yang diikuti, dan bangga kepada diri sendiri. Kikir diobati dengan membiasakan memberi. Itulah tazkiyah, penyucian.',
      'Ketiga, mensyukuri nikmat, syukrun ni‘mah. Ibadah badan adalah syukur atas nikmat badan. Ibadah harta adalah syukur atas nikmat harta. Maka betapa tidak pantas bila orang yang dicukupkan melihat saudaranya terpaksa meminta, lalu ia berpaling.',
      'Para ulama tabi’in seperti asy-Sya’bi bahkan mengingatkan bahwa pada harta ada hak selain zakat, dengan dalil:',
      'وَآتَى الْمَالَ عَلَىٰ حُبِّهِ ذَوِي الْقُرْبَىٰ وَالْيَتَامَىٰ وَالْمَسَاكِينَ',
      '“Dan memberikan harta yang dicintainya kepada kerabat, anak yatim, dan orang miskin” (Surah Al-Baqarah ayat 177).',
      'Rahasia kedua sampai keempat: waktu dan cara.',
      'Kedua, bersegera, at-ta‘jil. Jangan menunggu ditagih atau sampai batas akhir. Ketika hati tergerak untuk memberi, itu ilham kebaikan. Segera laksanakan, sebab hati mudah berbolak-balik, dan setan akan membisikkan rasa takut miskin, al-faqr. Pilih pula waktu yang mulia, seperti bulan Muharram, Ramadan, dan awal Dzulhijjah. Rasulullah shallallahu ‘alaihi wasallam paling dermawan pada bulan Ramadan. Ingat, memilih waktu mulia bukan alasan menunda zakat yang sudah jatuh tempo.',
      'Ketiga, merahasiakan, al-israr. Ini menjauhkan kita dari riya’, ingin dilihat, dan sum‘ah, ingin didengar. Ia juga menjaga kehormatan penerima. Di antara tujuh golongan yang dinaungi Allah pada hari tiada naungan selain naungan-Nya adalah orang yang bersedekah dengan sembunyi:',
      'حَتَّىٰ لَا تَعْلَمَ شِمَالُهُ مَا تُنْفِقُ يَمِينُهُ',
      '“Sampai tangan kirinya tidak tahu apa yang diberikan tangan kanannya.”',
      'Sebagian orang saleh dahulu menaruh pemberian di jalan yang biasa dilalui orang fakir, agar penerima tidak tahu siapa pemberinya.',
      'Keempat, menampakkan bila ada maslahat, al-izhhar. Allah menggabungkan keduanya:',
      'إِنْ تُبْدُوا الصَّدَقَاتِ فَنِعِمَّا هِيَ ۖ وَإِنْ تُخْفُوهَا وَتُؤْتُوهَا الْفُقَرَاءَ فَهُوَ خَيْرٌ لَكُمْ',
      '“Jika kamu menampakkan sedekahmu, itu baik. Dan jika kamu menyembunyikannya serta memberikannya kepada orang fakir, itu lebih baik bagimu” (Surah Al-Baqarah ayat 271).',
      'Menampakkan boleh bila tujuannya mengajak orang lain, dengan syarat hati bersih dari pamer dan penerima tidak dipermalukan. Sebelum mengunggah foto penyerahan bantuan, tanyakan: ini untuk menggerakkan orang, atau untuk menaikkan nama saya?',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Rahasia Kelima sampai Kedelapan, Sedekah Sunah, dan Penutup',
    displayParagraphs: [
      'Rahasia kelima: jangan mengungkit dan menyakiti',
      'لَا تُبْطِلُوا صَدَقَاتِكُمْ بِالْمَنِّ وَالْأَذَىٰ',
      '“Jangan kamu batalkan sedekahmu dengan mengungkit-ungkit dan menyakiti” (QS. Al-Baqarah: 264).',
      'Apa itu al-mann (الْمَنُّ)? Menurut Imam al-Ghazali, akarnya ada di hati: merasa diri telah berjasa kepada penerima. Dari akar itu tumbuh cabang-cabangnya: menceritakan pemberian, menunggu ucapan terima kasih, ingin dihormati, ingin dibantu dan diikuti kemauannya.',
      'Padahal yang berjasa justru penerima. Dialah yang bersedia menerima hak Allah dari tangan kita, sehingga kita tersucikan dan terbebas dari tanggungan. Ibarat orang berobat, apakah pantas pasien merasa berjasa karena mau disembuhkan?',
      'Lalu al-adzā (الْأَذَى), menyakiti: menghina, membentak, bermuka masam, mempermalukan. Akarnya dua. Pertama, berat melepas harta. Kedua, merasa lebih mulia daripada si miskin. Obatnya adalah menyadari bahwa orang fakir bisa jadi lebih dahulu masuk surga, dan bahwa kemajuan usaha orang kaya pun ditopang kerja orang-orang kecil.',
      'Maka berikan dengan wajah ramah. Jangan jadikan antrean zakat sebagai tontonan. Jangan membuat orang berdesakan demi selembar amplop.',
      'Rahasia keenam dan ketujuh: hati dan harta yang terbaik',
      'Keenam, menganggap kecil pemberian sendiri, istishghārul ‘athiyyah (اِسْتِصْغَارُ الْعَطِيَّةِ). Amal yang dibesar-besarkan melahirkan ‘ujub (الْعُجْبُ), kagum pada diri sendiri. Allah mengingatkan pasukan Muslim tentang Hunain:',
      'وَيَوْمَ حُنَيْنٍ ۙ إِذْ أَعْجَبَتْكُمْ كَثْرَتُكُمْ فَلَمْ تُغْنِ عَنْكُمْ شَيْئًا',
      '“Dan pada hari Hunain, ketika jumlahmu yang banyak membuatmu bangga, tetapi itu tidak berguna sedikit pun” (QS. At-Taubah: 25).',
      'Kebaikan menjadi sempurna dengan tiga hal: dipandang kecil, disegerakan, dan dirahasiakan. Ingatlah bahwa harta itu milik Allah, dan kemampuan memberi pun taufīq (تَوْفِيقٌ) dari-Nya.',
      'Ketujuh, memilih harta yang baik, ath-thayyib (الطَّيِّبُ): halal, bukan syubhat (الشُّبْهَةُ), dan yang kita sendiri menyukainya. Nabi ﷺ bersabda:',
      'إِنَّ اللَّهَ طَيِّبٌ لَا يَقْبَلُ إِلَّا طَيِّبًا',
      '“Sesungguhnya Allah Mahabaik, tidak menerima kecuali yang baik.” Dan Allah berfirman:',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا أَنْفِقُوا مِنْ طَيِّبَاتِ مَا كَسَبْتُمْ وَمِمَّا أَخْرَجْنَا لَكُمْ مِنَ الْأَرْضِ ۖ وَلَا تَيَمَّمُوا الْخَبِيثَ مِنْهُ تُنْفِقُونَ',
      '“Wahai orang-orang beriman, infakkanlah yang baik-baik dari usahamu dan dari apa yang Kami keluarkan dari bumi untukmu. Jangan sengaja memilih yang buruk untuk diinfakkan” (QS. Al-Baqarah: 267).',
      'Kalau tamu kita suguhi makanan basi, ia tentu tersinggung. Lalu bagaimana kita mempersembahkan kepada Allah beras yang berkutu atau pakaian yang sudah tidak layak? Yang kita makan akan habis. Yang kita sedekahkan itulah yang kekal.',
      'Rahasia kedelapan: penerima yang tepat',
      'Zakat hanya untuk delapan golongan, al-ashnāf ats-tsamāniyah (الْأَصْنَافُ الثَّمَانِيَةُ), menurut QS. At-Taubah: 60: fakir (al-fuqarā’, الْفُقَرَاءُ), miskin (al-masākīn, الْمَسَاكِينُ), amil (al-‘āmilīn, الْعَامِلِينَ), mualaf (al-mu’allafah qulūbuhum, الْمُؤَلَّفَةُ قُلُوبُهُمْ), pembebasan budak (ar-riqāb, الرِّقَابُ), orang berutang (al-ghārimīn, الْغَارِمِينَ), di jalan Allah (fī sabīlillāh, فِي سَبِيلِ اللَّهِ), dan musafir yang kehabisan bekal (ibnus sabīl, ابْنُ السَّبِيلِ).',
      'Di antara yang berhak, Al Imam al-Ghazali menganjurkan kita mencari yang paling utama: orang yang bertakwa, penuntut dan ahli ilmu, orang yang lurus tauhidnya, orang yang menyembunyikan kebutuhannya, orang yang terhimpit tanggungan keluarga atau sakit, dan kerabat. Tentang yang menjaga diri, Allah berfirman:',
      'يَحْسَبُهُمُ الْجَاهِلُ أَغْنِيَاءَ مِنَ التَّعَفُّفِ',
      '“Orang yang tidak tahu menyangka mereka kaya, karena mereka menjaga diri dari meminta-minta” (QS. Al-Baqarah: 273).',
      'Penerima pun memiliki adab. Ia memandang pemberian itu sebagai karunia Allah, berterima kasih dan mendoakan pemberinya, menolak harta yang jelas haram, menjauhi yang syubhat, serta mengambil tidak melebihi haknya. Nabi ﷺ bersabda:',
      'لَا يَشْكُرُ اللَّهَ مَنْ لَا يَشْكُرُ النَّاسَ',
      '“Tidak bersyukur kepada Allah orang yang tidak berterima kasih kepada manusia.”',
      'Sedekah sunah',
      'Zakat adalah batas minimal. Di luarnya terbentang shadaqatut tathawwu‘ (صَدَقَةُ التَّطَوُّعِ), sedekah sunah. Nabi ﷺ bersabda:',
      'اتَّقُوا النَّارَ وَلَوْ بِشِقِّ تَمْرَةٍ، فَإِنْ لَمْ تَجِدُوا فَبِكَلِمَةٍ طَيِّبَةٍ',
      '“Jagalah diri kalian dari neraka walau dengan separuh kurma. Jika tidak punya, dengan perkataan yang baik.”',
      'Sedekah yang paling utama adalah ketika kita masih sehat, masih sayang kepada harta, berharap kaya, dan takut miskin. Jangan menunggu nyawa sampai di kerongkongan. Mulailah dari diri dan keluarga yang menjadi tanggungan, lalu kerabat, tetangga, dan yang lainnya.',
      'Hadirin yang dimuliakan Allah, mari bawa pulang tiga hal. Pertama, zakat adalah bukti cinta kepada Allah dan obat bagi kekikiran. Kedua, segerakan, jaga keikhlasan, dan jangan lukai hati penerima. Ketiga, berikan yang halal dan terbaik kepada yang paling membutuhkan.',
      'Pekan ini, coba hitung kembali adakah zakat yang belum tertunaikan. Lalu keluarkan satu sedekah yang hanya Allah yang tahu.',
      'رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ',
      '“Ya Tuhan kami, terimalah dari kami. Sesungguhnya Engkau Maha Mendengar, Maha Mengetahui” (QS. Al-Baqarah: 127).',
      'اللَّهُمَّ طَهِّرْ قُلُوبَنَا مِنَ الشُّحِّ وَالرِّيَاءِ، وَبَارِكْ لَنَا فِيمَا رَزَقْتَنَا',
      '“Ya Allah, sucikan hati kami dari kikir dan riya, dan berkahilah rezeki yang Engkau berikan.” Amin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Rahasia kelima: jangan mengungkit dan menyakiti.',
      'لَا تُبْطِلُوا صَدَقَاتِكُمْ بِالْمَنِّ وَالْأَذَىٰ',
      '“Jangan kamu batalkan sedekahmu dengan mengungkit-ungkit dan menyakiti” (Surah Al-Baqarah ayat 264).',
      'Apa itu al-mann? Menurut Imam al-Ghazali, akarnya ada di hati: merasa diri telah berjasa kepada penerima. Dari akar itu tumbuh cabang-cabangnya: menceritakan pemberian, menunggu ucapan terima kasih, ingin dihormati, ingin dibantu dan diikuti kemauannya.',
      'Padahal yang berjasa justru penerima. Dialah yang bersedia menerima hak Allah dari tangan kita, sehingga kita tersucikan dan terbebas dari tanggungan. Ibarat orang berobat, apakah pantas pasien merasa berjasa karena mau disembuhkan?',
      'Lalu al-adza, menyakiti: menghina, membentak, bermuka masam, mempermalukan. Akarnya dua. Pertama, berat melepas harta. Kedua, merasa lebih mulia daripada si miskin. Obatnya adalah menyadari bahwa orang fakir bisa jadi lebih dahulu masuk surga, dan bahwa kemajuan usaha orang kaya pun ditopang kerja orang-orang kecil.',
      'Maka berikan dengan wajah ramah. Jangan jadikan antrean zakat sebagai tontonan. Jangan membuat orang berdesakan demi selembar amplop.',
      'Rahasia keenam dan ketujuh: hati dan harta yang terbaik.',
      'Keenam, menganggap kecil pemberian sendiri, istishgharul ‘athiyyah. Amal yang dibesar-besarkan melahirkan ‘ujub, kagum pada diri sendiri. Allah mengingatkan pasukan Muslim tentang Hunain:',
      'وَيَوْمَ حُنَيْنٍ ۙ إِذْ أَعْجَبَتْكُمْ كَثْرَتُكُمْ فَلَمْ تُغْنِ عَنْكُمْ شَيْئًا',
      '“Dan pada hari Hunain, ketika jumlahmu yang banyak membuatmu bangga, tetapi itu tidak berguna sedikit pun” (Surah At-Taubah ayat 25).',
      'Kebaikan menjadi sempurna dengan tiga hal: dipandang kecil, disegerakan, dan dirahasiakan. Ingatlah bahwa harta itu milik Allah, dan kemampuan memberi pun taufiq dari-Nya.',
      'Ketujuh, memilih harta yang baik, ath-thayyib: halal, bukan syubhat, dan yang kita sendiri menyukainya. Nabi shallallahu ‘alaihi wasallam bersabda:',
      'إِنَّ اللَّهَ طَيِّبٌ لَا يَقْبَلُ إِلَّا طَيِّبًا',
      '“Sesungguhnya Allah Mahabaik, tidak menerima kecuali yang baik.” Dan Allah berfirman:',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا أَنْفِقُوا مِنْ طَيِّبَاتِ مَا كَسَبْتُمْ وَمِمَّا أَخْرَجْنَا لَكُمْ مِنَ الْأَرْضِ ۖ وَلَا تَيَمَّمُوا الْخَبِيثَ مِنْهُ تُنْفِقُونَ',
      '“Wahai orang-orang beriman, infakkanlah yang baik-baik dari usahamu dan dari apa yang Kami keluarkan dari bumi untukmu. Jangan sengaja memilih yang buruk untuk diinfakkan” (Surah Al-Baqarah ayat 267).',
      'Kalau tamu kita suguhi makanan basi, ia tentu tersinggung. Lalu bagaimana kita mempersembahkan kepada Allah beras yang berkutu atau pakaian yang sudah tidak layak? Yang kita makan akan habis. Yang kita sedekahkan itulah yang kekal.',
      'Rahasia kedelapan: penerima yang tepat.',
      'Zakat hanya untuk delapan golongan, al-ashnaf ats-tsamaniyah, menurut Surah At-Taubah ayat 60: fakir atau al-fuqara’, miskin atau al-masakin, amil atau al-‘amilin, mualaf atau al-mu’allafah qulubuhum, pembebasan budak atau ar-riqab, orang berutang atau al-gharimin, di jalan Allah atau fi sabilillah, dan musafir yang kehabisan bekal atau ibnus sabil.',
      'Di antara yang berhak, Al Imam al-Ghazali menganjurkan kita mencari yang paling utama: orang yang bertakwa, penuntut dan ahli ilmu, orang yang lurus tauhidnya, orang yang menyembunyikan kebutuhannya, orang yang terhimpit tanggungan keluarga atau sakit, dan kerabat. Tentang yang menjaga diri, Allah berfirman:',
      'يَحْسَبُهُمُ الْجَاهِلُ أَغْنِيَاءَ مِنَ التَّعَفُّفِ',
      '“Orang yang tidak tahu menyangka mereka kaya, karena mereka menjaga diri dari meminta-minta” (Surah Al-Baqarah ayat 273).',
      'Penerima pun memiliki adab. Ia memandang pemberian itu sebagai karunia Allah, berterima kasih dan mendoakan pemberinya, menolak harta yang jelas haram, menjauhi yang syubhat, serta mengambil tidak melebihi haknya. Nabi shallallahu ‘alaihi wasallam bersabda:',
      'لَا يَشْكُرُ اللَّهَ مَنْ لَا يَشْكُرُ النَّاسَ',
      '“Tidak bersyukur kepada Allah orang yang tidak berterima kasih kepada manusia.”',
      'Sedekah sunah.',
      'Zakat adalah batas minimal. Di luarnya terbentang shadaqatut tathawwu‘, sedekah sunah. Nabi shallallahu ‘alaihi wasallam bersabda:',
      'اتَّقُوا النَّارَ وَلَوْ بِشِقِّ تَمْرَةٍ، فَإِنْ لَمْ تَجِدُوا فَبِكَلِمَةٍ طَيِّبَةٍ',
      '“Jagalah diri kalian dari neraka walau dengan separuh kurma. Jika tidak punya, dengan perkataan yang baik.”',
      'Sedekah yang paling utama adalah ketika kita masih sehat, masih sayang kepada harta, berharap kaya, dan takut miskin. Jangan menunggu nyawa sampai di kerongkongan. Mulailah dari diri dan keluarga yang menjadi tanggungan, lalu kerabat, tetangga, dan yang lainnya.',
      'Hadirin yang dimuliakan Allah, mari bawa pulang tiga hal. Pertama, zakat adalah bukti cinta kepada Allah dan obat bagi kekikiran. Kedua, segerakan, jaga keikhlasan, dan jangan lukai hati penerima. Ketiga, berikan yang halal dan terbaik kepada yang paling membutuhkan.',
      'Pekan ini, coba hitung kembali adakah zakat yang belum tertunaikan. Lalu keluarkan satu sedekah yang hanya Allah yang tahu.',
      'رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنْتَ السَّمِيعُ الْعَلِيمُ',
      '“Ya Tuhan kami, terimalah dari kami. Sesungguhnya Engkau Maha Mendengar, Maha Mengetahui” (Surah Al-Baqarah ayat 127).',
      'اللَّهُمَّ طَهِّرْ قُلُوبَنَا مِنَ الشُّحِّ وَالرِّيَاءِ، وَبَارِكْ لَنَا فِيمَا رَزَقْتَنَا',
      '“Ya Allah, sucikan hati kami dari kikir dan riya, dan berkahilah rezeki yang Engkau berikan.” Amin.',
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
    .update(`zakat:${MODEL}:${VOICE}:${text}`)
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
  for (const part of RAHASIA_ZAKAT_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Zakat_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < RAHASIA_ZAKAT_PARTS.length; pIdx++) {
    const part = RAHASIA_ZAKAT_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `zakat_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-zakat-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'zakat_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-zakat-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== RAHASIA ZAKAT MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/rahasiaZakatData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const RAHASIA_ZAKAT_VOLUME_ID = 104;
export const RAHASIA_ZAKAT_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const RAHASIA_ZAKAT_MASTER_MP3_URL = '/assets/audio/pilihan-zakat-lengkap.mp3';
export const RAHASIA_ZAKAT_MASTER_DURATION_SEC = ${masterDurSec};
export const RAHASIA_ZAKAT_MASTER_SIZE_BYTES = ${masterStat.size};

export const RAHASIA_ZAKAT_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const RAHASIA_ZAKAT_VOLUME: VolumeRecord = {
  id: RAHASIA_ZAKAT_VOLUME_ID,
  category: 'intisari-jilid',
  topicTag: 'Jilid 2',
  hasArabic: true,
  title: 'Jilid 2 Bagian Ketiga: Rahasia Zakat',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: '2h_Rahasia_Zakat_Ihya_Ulumiddin.pdf',
  pdfUrl: RAHASIA_ZAKAT_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 4,
  embeddedMasterMp3Url: RAHASIA_ZAKAT_MASTER_MP3_URL,
  embeddedMasterDurationSec: RAHASIA_ZAKAT_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: RAHASIA_ZAKAT_MASTER_SIZE_BYTES,
  chapters: RAHASIA_ZAKAT_EMBEDDED_CHAPTERS,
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
