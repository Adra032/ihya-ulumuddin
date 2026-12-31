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

const MODEL = 'gemini-3.8-flash-lite-tts';
const VOICE = 'Charon';
const STYLE_PROMPT =
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk membaca materi keislaman. Apabila menemukan tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, beri jeda sekitar 550 ms di setiap paragraf baru untuk ruang bernapas dan perenungan, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);
const INTER_PART_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 22000;

const CACHE_DIR = '/tmp/jilid6_bab6_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH_J6 =
  '/assets/aistudio/Bab_6_Dunia_Harta_Kemegahan_dan_Riya_e944b0a2.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

const PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Pembuka dan Dunia beserta Godaannya',
    displayParagraphs: [
      'Dunia, Harta, Kemegahan, dan Riya',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
      'Hadirin yang dirahmati Allah, sejak bangun tidur sampai tidur lagi, ada empat hal yang terus memanggil kita: kesenangan hidup, uang, kedudukan, dan pujian. Keempatnya tidak datang dengan wajah menakutkan. Mereka datang dengan senyum.',
      'Imam Al-Ghazali membahasnya dalam Rubu’ al-Muhlikāt (رُبْعُ الْمُهْلِكَاتِ), bagian tentang hal-hal yang membinasakan, pada tiga pokok: Dzamm ad-Dunyā (ذَمُّ الدُّنْيَا), tercelanya dunia; Dzamm al-Bukhl wa Ḥubb al-Māl (ذَمُّ الْبُخْلِ وَحُبِّ الْمَالِ), tercelanya kikir dan cinta harta; serta Dzamm al-Jāh wa ar-Riyā’ (ذَمُّ الْجَاهِ وَالرِّيَاءِ), tercelanya gila kedudukan dan pamer.',
      'Tujuan kita bukan membenci kehidupan. Kita ingin tahu cara memegang dunia tanpa digenggam olehnya.',
      'Dunia dan godaannya',
      'Peringatan Al-Qur’an dan Nabi',
      'Allah berfirman:',
      'اعْلَمُوا أَنَّمَا الْحَيَاةُ الدُّنْيَا لَعِبٌ وَلَهْوٌ وَزِينَةٌ وَتَفَاخُرٌ بَيْنَكُمْ وَتَكَاثُرٌ فِي الْأَمْوَالِ وَالْأَوْلَادِ',
      '“Ketahuilah, sesungguhnya kehidupan dunia itu hanyalah permainan, senda gurau, perhiasan, saling berbangga di antara kamu, serta berlomba dalam banyaknya harta dan anak.” (QS. Al-Hadid: 20)',
      'Rasulullah ﷺ bersabda:',
      'الدُّنْيَا سِجْنُ الْمُؤْمِنِ وَجَنَّةُ الْكَافِرِ',
      '“Dunia adalah penjara bagi orang beriman dan surga bagi orang kafir.” (HR. Muslim)',
      'Penjara di sini berarti ada batas. Orang beriman tidak melakukan semua yang diinginkan nafsunya.',
      'Apa sebenarnya dunia?',
      'Imam Al-Ghazali mengajak kita teliti. Dunia yang tercela bukan langit, bumi, sawah, atau pekerjaan. Yang tercela adalah keterikatan hati (تَعَلُّقُ الْقَلْبِ) pada kesenangan sebelum mati yang tidak membawa bekal apa pun setelahnya.',
      'Karena itu, urusan hidup terbagi tiga:',
      '1. Yang menemani kita sampai akhirat: ilmu yang bermanfaat (الْعِلْمُ النَّافِعُ) dan amal saleh (الْعَمَلُ الصَّالِحُ). Ini bukan dunia yang tercela.',
      '2. Kesenangan yang habis di sini: maksiat, dan bermewah-mewahan melampaui kebutuhan. Inilah dunia yang tercela.',
      '3. Kebutuhan yang membantu ibadah: makan secukupnya, pakaian, rumah, pekerjaan. Jika diniatkan untuk akhirat, ia menjadi bagian dari amal.',
      'Jadi bekerja keras itu boleh, bahkan mulia. Yang berbahaya adalah ketika sarana berubah menjadi tujuan.',
      'Perumpamaan',
      'Dunia seperti air laut. Makin diminum, makin haus. Hari ini ingin motor. Sudah punya motor, ingin mobil. Sudah punya mobil, ingin yang lebih baru. Keinginan tidak pernah berkata cukup.',
      'Perumpamaan lain: kita adalah musāfir (مُسَافِرٌ). Kapal singgah sebentar di sebuah pulau untuk mengisi bekal. Ada penumpang yang mengambil seperlunya lalu segera naik. Ada yang asyik memungut batu warna-warni sampai tertinggal kapal. Batu itu indah di pulau, tetapi tidak menolongnya ketika kapal sudah berangkat.',
      'Obatnya adalah zuhud (الزُّهْدُ) dan dzikr al-maut (ذِكْرُ الْمَوْتِ), mengingat kematian. Zuhud bukan berarti tidak punya apa-apa. Zuhud adalah dunia berada di tangan, bukan di hati.',
    ],
    spokenParagraphs: [
      'Dunia, Harta, Kemegahan, dan Riya.',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
      'Hadirin yang dirahmati Allah, sejak bangun tidur sampai tidur lagi, ada empat hal yang terus memanggil kita: kesenangan hidup, uang, kedudukan, dan pujian. Keempatnya tidak datang dengan wajah menakutkan. Mereka datang dengan senyum.',
      'Imam Al-Ghazali membahasnya dalam Rubu’ al-Muhlikāt, رُبْعُ الْمُهْلِكَاتِ, bagian tentang hal-hal yang membinasakan, pada tiga pokok: Dzamm ad-Dunyā, ذَمُّ الدُّنْيَا, tercelanya dunia; Dzamm al-Bukhl wa Ḥubb al-Māl, ذَمُّ الْبُخْلِ وَحُبِّ الْمَالِ, tercelanya kikir dan cinta harta; serta Dzamm al-Jāh wa ar-Riyā’, ذَمُّ الْجَاهِ وَالرِّيَاءِ, tercelanya gila kedudukan dan pamer.',
      'Tujuan kita bukan membenci kehidupan. Kita ingin tahu cara memegang dunia tanpa digenggam olehnya.',
      'Dunia dan godaannya.',
      'Peringatan Al-Qur’an dan Nabi.',
      'Allah berfirman:',
      'اعْلَمُوا أَنَّمَا الْحَيَاةُ الدُّنْيَا لَعِبٌ وَلَهْوٌ وَزِينَةٌ وَتَفَاخُرٌ بَيْنَكُمْ وَتَكَاثُرٌ فِي الْأَمْوَالِ وَالْأَوْلَادِ',
      '“Ketahuilah, sesungguhnya kehidupan dunia itu hanyalah permainan, senda gurau, perhiasan, saling berbangga di antara kamu, serta berlomba dalam banyaknya harta dan anak.” Surah Al-Hadid ayat 20.',
      'Rasulullah shallallahu alaihi wasallam bersabda:',
      'الدُّنْيَا سِجْنُ الْمُؤْمِنِ وَجَنَّةُ الْكَافِرِ',
      '“Dunia adalah penjara bagi orang beriman dan surga bagi orang kafir.” Hadits Riwayat Muslim.',
      'Penjara di sini berarti ada batas. Orang beriman tidak melakukan semua yang diinginkan nafsunya.',
      'Apa sebenarnya dunia?',
      'Imam Al-Ghazali mengajak kita teliti. Dunia yang tercela bukan langit, bumi, sawah, atau pekerjaan. Yang tercela adalah keterikatan hati, تَعَلُّقُ الْقَلْبِ, pada kesenangan sebelum mati yang tidak membawa bekal apa pun setelahnya.',
      'Karena itu, urusan hidup terbagi tiga:',
      'Pertama, yang menemani kita sampai akhirat: ilmu yang bermanfaat, الْعِلْمُ النَّافِعُ, dan amal saleh, الْعَمَلُ الصَّالِحُ. Ini bukan dunia yang tercela.',
      'Kedua, kesenangan yang habis di sini: maksiat, dan bermewah-mewahan melampaui kebutuhan. Inilah dunia yang tercela.',
      'Ketiga, kebutuhan yang membantu ibadah: makan secukupnya, pakaian, rumah, pekerjaan. Jika diniatkan untuk akhirat, ia menjadi bagian dari amal.',
      'Jadi bekerja keras itu boleh, bahkan mulia. Yang berbahaya adalah ketika sarana berubah menjadi tujuan.',
      'Perumpamaan.',
      'Dunia seperti air laut. Makin diminum, makin haus. Hari ini ingin motor. Sudah punya motor, ingin mobil. Sudah punya mobil, ingin yang lebih baru. Keinginan tidak pernah berkata cukup.',
      'Perumpamaan lain: kita adalah musāfir, مُسَافِرٌ. Kapal singgah sebentar di sebuah pulau untuk mengisi bekal. Ada penumpang yang mengambil seperlunya lalu segera naik. Ada yang asyik memungut batu warna-warni sampai tertinggal kapal. Batu itu indah di pulau, tetapi tidak menolongnya ketika kapal sudah berangkat.',
      'Obatnya adalah zuhud, الزُّهْدُ, dan dzikr al-maut, ذِكْرُ الْمَوْتِ, mengingat kematian. Zuhud bukan berarti tidak punya apa-apa. Zuhud adalah dunia berada di tangan, bukan di hati.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Bahaya Kikir dan Terlalu Cinta Harta',
    displayParagraphs: [
      'Bahaya kikir dan terlalu cinta harta',
      'Harta: pedang bermata dua',
      'Al-Qur’an menyebut harta sebagai fitnah (فِتْنَةٌ), ujian:',
      'إِنَّمَا أَمْوَالُكُمْ وَأَوْلَادُكُمْ فِتْنَةٌ',
      '“Sesungguhnya hartamu dan anak-anakmu hanyalah cobaan.” (QS. At-Taghabun: 15)',
      'Namun Rasulullah ﷺ juga bersabda:',
      'نِعْمَ الْمَالُ الصَّالِحُ لِلرَّجُلِ الصَّالِحِ',
      '“Sebaik-baik harta yang baik adalah milik orang yang saleh.” (HR. Ahmad)',
      'Imam Al-Ghazali mengibaratkan harta seperti ular. Di dalamnya ada racun dan ada penawar. Pawang yang paham dapat mengambil penawarnya. Anak kecil yang hanya melihat indah kulitnya akan tergigit.',
      'Bahaya (āfah, آفَةٌ) harta ada tiga tingkat. Harta membuka jalan maksiat. Harta menyeret kepada kemewahan dalam hal mubah, sampai sulit dilepas. Dan yang paling halus, mengurus harta melalaikan dari mengingat Allah.',
      'Agar selamat, perhatikan lima hal: ketahui untuk apa harta itu; periksa sumbernya halal; ambil sekadar yang diperlukan; belanjakan pada tempatnya; dan luruskan niat (النِّيَّةُ) ketika mencari, menyimpan, maupun mengeluarkannya.',
      'Penyakit kikir',
      'Al-bukhl (الْبُخْلُ) adalah menahan apa yang seharusnya diberikan, baik kewajiban agama seperti zakat dan nafkah keluarga, maupun tuntutan murū’ah (الْمُرُوءَةُ), kepantasan sebagai manusia, seperti menjamu tamu dan menolong tetangga yang terdesak.',
      'Lebih parah lagi asy-syuḥḥ (الشُّحُّ), kikir yang disertai tamak. Allah berfirman:',
      'وَمَنْ يُوقَ شُحَّ نَفْسِهِ فَأُولَٰئِكَ هُمُ الْمُفْلِحُونَ',
      '“Barang siapa dijaga dari kekikiran dirinya, mereka itulah orang yang beruntung.” (QS. Al-Hasyr: 9)',
      'Lawannya adalah as-sakhā’ (السَّخَاءُ), kedermawanan. Puncaknya al-ītsār (الْإِيثَارُ), mendahulukan orang lain padahal kita sendiri membutuhkan, sebagaimana kaum Ansar menyambut Muhajirin.',
      'Obatnya',
      'Cinta harta tumbuh dari dua akar: cinta pada keinginan syahwat, dan ṭūl al-amal (طُولُ الْأَمَلِ), panjang angan-angan. Maka obatnya qanā’ah (الْقَنَاعَةُ), merasa cukup, serta mengingat bahwa kain kafan tidak bersaku.',
      'Latih tangan untuk memberi, walaupun mula-mula terasa berat. Sedekah yang dipaksakan lama-lama menjadi kebiasaan, dan kebiasaan menjadi watak.',
    ],
    spokenParagraphs: [
      'Bahaya kikir dan terlalu cinta harta.',
      'Harta: pedang bermata dua.',
      'Al-Qur’an menyebut harta sebagai fitnah, فِتْنَةٌ, ujian:',
      'إِنَّمَا أَمْوَالُكُمْ وَأَوْلَادُكُمْ فِتْنَةٌ',
      '“Sesungguhnya hartamu dan anak-anakmu hanyalah cobaan.” Surah At-Taghabun ayat 15.',
      'Namun Rasulullah shallallahu alaihi wasallam juga bersabda:',
      'نِعْمَ الْمَالُ الصَّالِحُ لِلرَّجُلِ الصَّالِحِ',
      '“Sebaik-baik harta yang baik adalah milik orang yang saleh.” Hadits Riwayat Ahmad.',
      'Imam Al-Ghazali mengibaratkan harta seperti ular. Di dalamnya ada racun dan ada penawar. Pawang yang paham dapat mengambil penawarnya. Anak kecil yang hanya melihat indah kulitnya akan tergigit.',
      'Bahaya, āfah, آفَةٌ, harta ada tiga tingkat. Harta membuka jalan maksiat. Harta menyeret kepada kemewahan dalam hal mubah, sampai sulit dilepas. Dan yang paling halus, mengurus harta melalaikan dari mengingat Allah.',
      'Agar selamat, perhatikan lima hal: ketahui untuk apa harta itu; periksa sumbernya halal; ambil sekadar yang diperlukan; belanjakan pada tempatnya; dan luruskan niat, النِّيَّةُ, ketika mencari, menyimpan, maupun mengeluarkannya.',
      'Penyakit kikir.',
      'Al-bukhl, الْبُخْلُ, adalah menahan apa yang seharusnya diberikan, baik kewajiban agama seperti zakat dan nafkah keluarga, maupun tuntutan murū’ah, الْمُرُوءَةُ, kepantasan sebagai manusia, seperti menjamu tamu dan menolong tetangga yang terdesak.',
      'Lebih parah lagi asy-syuḥḥ, الشُّحُّ, kikir yang disertai tamak. Allah berfirman:',
      'وَمَنْ يُوقَ شُحَّ نَفْسِهِ فَأُولَٰئِكَ هُمُ الْمُفْلِحُونَ',
      '“Barang siapa dijaga dari kekikiran dirinya, mereka itulah orang yang beruntung.” Surah Al-Hasyr ayat 9.',
      'Lawannya adalah as-sakhā’, السَّخَاءُ, kedermawanan. Puncaknya al-ītsār, الْإِيثَارُ, mendahulukan orang lain padahal kita sendiri membutuhkan, sebagaimana kaum Ansar menyambut Muhajirin.',
      'Obatnya.',
      'Cinta harta tumbuh dari dua akar: cinta pada keinginan syahwat, dan ṭūl al-amal, طُولُ الْأَمَلِ, panjang angan-angan. Maka obatnya qanā’ah, الْقَنَاعَةُ, merasa cukup, serta mengingat bahwa kain kafan tidak bersaku.',
      'Latih tangan untuk memberi, walaupun mula-mula terasa berat. Sedekah yang dipaksakan lama-lama menjadi kebiasaan, dan kebiasaan menjadi watak.',
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Bahaya Bermegah-megahan, Riya, dan Doa Penutup',
    displayParagraphs: [
      'Bahaya bermegah-megahan dan riya',
      'Berlomba banyak dan cinta kedudukan',
      'أَلْهَاكُمُ التَّكَاثُرُ ۝ حَتَّىٰ زُرْتُمُ الْمَقَابِرَ',
      '“Bermegah-megahan telah melalaikan kamu, sampai kamu masuk ke dalam kubur.” (QS. At-Takatsur: 1–2)',
      'Di balik bermegah-megahan ada ḥubb al-jāh (حُبُّ الْجَاهِ), cinta kedudukan. Kalau harta berarti memiliki benda, maka jāh berarti memiliki hati manusia: ingin dikagumi, didengar, dan diutamakan.',
      'Rasulullah ﷺ mengingatkan bahwa dua serigala lapar yang dilepas di tengah kawanan kambing tidak lebih merusak daripada rakusnya seseorang terhadap harta dan kemuliaan bagi agamanya (HR. At-Tirmidzi).',
      'Kebalikan dari gila nama adalah khumūl (الْخُمُولُ), tidak menonjolkan diri. Ibrahim bin Adham berkata bahwa orang yang cinta ketenaran belum jujur kepada Allah. Terkenal tidak terlarang jika Allah yang memberikannya. Yang tercela adalah mengejarnya.',
      'Riya',
      'Ar-riyā’ (الرِّيَاءُ) berasal dari kata ru’yah, melihat. Artinya mencari tempat di hati manusia dengan memperlihatkan ibadah dan kebaikan. Rasulullah ﷺ menyebutnya asy-syirk al-ashghar (الشِّرْكُ الْأَصْغَرُ), syirik kecil (HR. Ahmad).',
      'Beliau juga mengabarkan bahwa orang yang pertama diadili antara lain seorang yang mati di medan perang, seorang pengajar Al-Qur’an, dan seorang dermawan. Ketiganya dicampakkan ke neraka, karena yang dicari adalah sebutan pemberani, alim, dan pemurah (HR. Muslim).',
      'Riya masuk lewat lima pintu:',
      '1. Badan: menampakkan lesu agar disangka banyak puasa dan bangun malam.',
      '2. Penampilan: pakaian yang dipilih agar terlihat saleh atau terpandang.',
      '3. Ucapan: fasih menasihati agar dianggap berilmu.',
      '4. Amal: memanjangkan sujud ketika ada yang memperhatikan.',
      '5. Pergaulan: bangga menyebut tokoh yang mengunjungi atau dikenalnya.',
      'Riya sangat halus. Imam Al-Ghazali menggambarkannya lebih samar daripada rayapan semut. Di zaman kamera ini, sedekah, umrah, dan tahajud pun bisa menjadi konten. Tidak semua yang dibagikan itu riya, dan kita tidak berhak menuduh orang lain. Tetapi kita wajib memeriksa diri: kalau tidak ada yang menonton, apakah aku tetap mengerjakannya?',
      'Saudaranya riya adalah sum’ah (السُّمْعَةُ), memperdengarkan amal agar dipuji.',
      'Obatnya',
      'Cabut tiga akarnya: senang dipuji, takut dicela, dan berharap pada apa yang dimiliki manusia. Ingatlah, pujian mereka tidak menambah pahala, dan celaan mereka tidak mengurangi rezeki.',
      'Biasakan ikhfā’ al-‘amal (إِخْفَاءُ الْعَمَلِ), menyembunyikan amal. Miliki ibadah rahasia yang hanya Allah yang tahu.',
      'Namun jangan meninggalkan amal karena takut riya. Fudhail bin ‘Iyadh mengingatkan bahwa meninggalkan amal karena manusia juga riya. Teruskan amalnya, luruskan niatnya. Itulah jalan ikhlāṣ (الْإِخْلَاصُ).',
      'Hadirin, mari kita rangkum dengan empat kalimat. Dunia dipakai sebagai bekal, bukan tujuan. Harta dipegang di tangan, bukan disimpan di hati. Kikir dilawan dengan memberi. Riya dilawan dengan keikhlasan.',
      'Bawalah pulang tiga latihan untuk pekan ini. Keluarkan sedekah yang tidak diketahui siapa pun. Tahan satu pembelian yang hanya untuk gengsi. Sebelum membagikan kebaikan di media sosial, tanyakan: untuk siapa ini?',
      'Mari kita berdoa.',
      'اللَّهُمَّ لَا تَجْعَلِ الدُّنْيَا أَكْبَرَ هَمِّنَا وَلَا مَبْلَغَ عِلْمِنَا',
      '“Ya Allah, jangan jadikan dunia sebagai kegelisahan terbesar kami dan puncak ilmu kami.” (HR. At-Tirmidzi)',
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبُخْلِ',
      '“Ya Allah, aku berlindung kepada-Mu dari sifat kikir.”',
      'Ya Allah, bersihkan amal kami dari riya, lapangkan tangan kami untuk memberi, dan cukupkan kami dengan yang halal.',
      'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
      'وَالسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
    ],
    spokenParagraphs: [
      'Bahaya bermegah-megahan dan riya.',
      'Berlomba banyak dan cinta kedudukan.',
      'أَلْهَاكُمُ التَّكَاثُرُ. حَتَّىٰ زُرْتُمُ الْمَقَابِرَ.',
      '“Bermegah-megahan telah melalaikan kamu, sampai kamu masuk ke dalam kubur.” Surah At-Takatsur ayat 1 sampai 2.',
      'Di balik bermegah-megahan ada ḥubb al-jāh, حُبُّ الْجَاهِ, cinta kedudukan. Kalau harta berarti memiliki benda, maka jāh berarti memiliki hati manusia: ingin dikagumi, didengar, dan diutamakan.',
      'Rasulullah shallallahu alaihi wasallam mengingatkan bahwa dua serigala lapar yang dilepas di tengah kawanan kambing tidak lebih merusak daripada rakusnya seseorang terhadap harta dan kemuliaan bagi agamanya. Hadits Riwayat At-Tirmidzi.',
      'Kebalikan dari gila nama adalah khumūl, الْخُمُولُ, tidak menonjolkan diri. Ibrahim bin Adham berkata bahwa orang yang cinta ketenaran belum jujur kepada Allah. Terkenal tidak terlarang jika Allah yang memberikannya. Yang tercela adalah mengejarnya.',
      'Riya.',
      'Ar-riyā’, الرِّيَاءُ, berasal dari kata ru’yah, melihat. Artinya mencari tempat di hati manusia dengan memperlihatkan ibadah dan kebaikan. Rasulullah shallallahu alaihi wasallam menyebutnya asy-syirk al-ashghar, الشِّرْكُ الْأَصْغَرُ, syirik kecil. Hadits Riwayat Ahmad.',
      'Beliau juga mengabarkan bahwa orang yang pertama diadili antara lain seorang yang mati di medan perang, seorang pengajar Al-Qur’an, dan seorang dermawan. Ketiganya dicampakkan ke neraka, karena yang dicari adalah sebutan pemberani, alim, dan pemurah. Hadits Riwayat Muslim.',
      'Riya masuk lewat lima pintu:',
      'Pertama, badan: menampakkan lesu agar disangka banyak puasa dan bangun malam.',
      'Kedua, penampilan: pakaian yang dipilih agar terlihat saleh atau terpandang.',
      'Ketiga, ucapan: fasih menasihati agar dianggap berilmu.',
      'Keempat, amal: memanjangkan sujud ketika ada yang memperhatikan.',
      'Kelima, pergaulan: bangga menyebut tokoh yang mengunjungi atau dikenalnya.',
      'Riya sangat halus. Imam Al-Ghazali menggambarkannya lebih samar daripada rayapan semut. Di zaman kamera ini, sedekah, umrah, dan tahajud pun bisa menjadi konten. Tidak semua yang dibagikan itu riya, dan kita tidak berhak menuduh orang lain. Tetapi kita wajib memeriksa diri: kalau tidak ada yang menonton, apakah aku tetap mengerjakannya?',
      'Saudaranya riya adalah sum’ah, السُّمْعَةُ, memperdengarkan amal agar dipuji.',
      'Obatnya.',
      'Cabut tiga akarnya: senang dipuji, takut dicela, dan berharap pada apa yang dimiliki manusia. Ingatlah, pujian mereka tidak menambah pahala, dan celaan mereka tidak mengurangi rezeki.',
      'Biasakan ikhfā’ al-‘amal, إِخْفَاءُ الْعَمَلِ, menyembunyikan amal. Miliki ibadah rahasia yang hanya Allah yang tahu.',
      'Namun jangan meninggalkan amal karena takut riya. Fudhail bin ‘Iyadh mengingatkan bahwa meninggalkan amal karena manusia juga riya. Teruskan amalnya, luruskan niatnya. Itulah jalan ikhlāṣ, الْإِخْلَاصُ.',
      'Hadirin, mari kita rangkum dengan empat kalimat. Dunia dipakai sebagai bekal, bukan tujuan. Harta dipegang di tangan, bukan disimpan di hati. Kikir dilawan dengan memberi. Riya dilawan dengan keikhlasan.',
      'Bawalah pulang tiga latihan untuk pekan ini. Keluarkan sedekah yang tidak diketahui siapa pun. Tahan satu pembelian yang hanya untuk gengsi. Sebelum membagikan kebaikan di media sosial, tanyakan: untuk siapa ini?',
      'Mari kita berdoa.',
      'اللَّهُمَّ لَا تَجْعَلِ الدُّنْيَا أَكْبَرَ هَمِّنَا وَلَا مَبْلَغَ عِلْمِنَا',
      '“Ya Allah, jangan jadikan dunia sebagai kegelisahan terbesar kami dan puncak ilmu kami.” Hadits Riwayat At-Tirmidzi.',
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْبُخْلِ',
      '“Ya Allah, aku berlindung kepada-Mu dari sifat kikir.”',
      'Ya Allah, bersihkan amal kami dari riya, lapangkan tangan kami untuk memberi, dan cukupkan kami dengan yang halal.',
      'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
      'وَالسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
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
    .update(`${MODEL}:${VOICE}:${text}`)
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
        `  [OK] ${label} (${(pcm.length / BYTES_PER_SEC).toFixed(2)}s, ${text.length} chars)`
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

  for (let pIdx = 0; pIdx < PARTS.length; pIdx++) {
    const part = PARTS[pIdx];
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) ===`
    );
    const pcm = await synthesizeText(spokenText, `Jilid6_Part${part.numberLabel}`);

    const wavPath = path.join(CACHE_DIR, `j6_part_${part.numberLabel}.wav`);
    const mp3Name = `jilid-6-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'jilid_6_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'jilid-6-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== JILID 6 MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/jilid6EmbeddedData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const JILID_6_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH_J6}';
export const JILID_6_MASTER_MP3_URL = '/assets/audio/jilid-6-lengkap.mp3';
export const JILID_6_MASTER_DURATION_SEC = ${masterDurSec};
export const JILID_6_MASTER_SIZE_BYTES = ${masterStat.size};

export const JILID_6_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const JILID_6_EMBEDDED_VOLUME: VolumeRecord = {
  id: 6,
  category: 'volume',
  topicTag: null,
  hasArabic: true,
  title: 'Dunia, Harta, Kemegahan, dan Riya',
  subtitle: 'Ringkasan Ihya’ ‘Ulumiddin Jilid 6 karya Imam al-Ghazali',
  pdfName: 'Bab_6_Dunia_Harta_Kemegahan_dan_Riya.pdf',
  pdfUrl: JILID_6_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 5,
  embeddedMasterMp3Url: JILID_6_MASTER_MP3_URL,
  embeddedMasterDurationSec: JILID_6_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: JILID_6_MASTER_SIZE_BYTES,
  chapters: JILID_6_EMBEDDED_CHAPTERS,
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
