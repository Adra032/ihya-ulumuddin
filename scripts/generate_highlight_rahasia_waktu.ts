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

const CACHE_DIR = '/tmp/pilihan_waktu_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/2e_Rahasia_Menghidupkan_Waktu_Malam__Narasi_20_Menit__203d6a8d.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const RAHASIA_WAKTU_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Pembukaan, Keutamaan Qiyām al-Lail, serta Syarat Lahir dan Batin',
    displayParagraphs: [
      'Rahasia Menghidupkan Waktu Malam',
      'Pembukaan',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ الَّذِي جَعَلَ اللَّيْلَ وَالنَّهَارَ خِلْفَةً لِمَنْ أَرَادَ أَنْ يَذَّكَّرَ أَوْ أَرَادَ شُكُورًا، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
      'Hadirin yang dirahmati Allah, ada satu waktu yang hadir setiap hari, tetapi paling sering kita lewatkan. Waktunya sunyi. Tidak ada tepuk tangan, tidak ada yang memuji, bahkan sering kali tidak ada yang tahu. Itulah waktu malam.',
      'Imam Abu Hamid Al-Ghazali membahasnya dalam Iḥyā’ ‘Ulūm ad-Dīn, pada Kitāb Tartīb al-Aurād wa Tafṣīl Iḥyā’ al-Lail (كِتَابُ تَرْتِيبِ الْأَوْرَادِ وَتَفْصِيلِ إِحْيَاءِ اللَّيْلِ), yaitu kitab tentang susunan wirid dan rincian menghidupkan malam. Kitab ini menutup Rubu‘ al-‘Ibādāt, seperempat bagian ibadah.',
      'Ada dua istilah yang perlu kita pahami sejak awal. Iḥyā’ al-lail (إِحْيَاءُ اللَّيْلِ) artinya menghidupkan malam dengan ibadah: salat, membaca Al-Qur’an, zikir, doa, dan istigfar. Qiyām al-lail (قِيَامُ اللَّيْلِ) artinya berdiri di waktu malam, terutama untuk salat. Adapun tahajjud (التَّهَجُّدُ) adalah salat malam yang umumnya dikerjakan setelah tidur.',
      'Malam disebut hidup bukan karena mata kita terbuka. Banyak orang begadang, tetapi malamnya mati. Malam menjadi hidup ketika hati (الْقَلْبُ) hadir di hadapan Allah. Di situlah rahasianya, dan rahasia itu akan kita buka melalui empat hal: keutamaannya, kunci-kunci yang memudahkannya, cara membagi waktunya, dan malam-malam yang istimewa.',
      'Keutamaan qiyām al-lail',
      'Hadirin sekalian, mari kita mulai dari firman Allah dalam surah Al-Muzzammil ayat 6:',
      'إِنَّ نَاشِئَةَ اللَّيْلِ هِيَ أَشَدُّ وَطْئًا وَأَقْوَمُ قِيلًا',
      '“Sungguh, bangun malam itu lebih kuat (pengaruhnya di jiwa) dan bacaan di waktu itu lebih berkesan.”',
      'Nāsyi’ah al-lail (نَاشِئَةُ اللَّيْلِ) adalah saat-saat bangun di malam hari. Ketika suara dunia mereda, lisan dan hati lebih mudah bersatu. Apa yang dibaca lebih mudah meresap.',
      'Allah juga memuji hamba-hamba-Nya dalam surah As-Sajdah ayat 16:',
      'تَتَجَافَىٰ جُنُوبُهُمْ عَنِ الْمَضَاجِعِ',
      '“Lambung mereka jauh dari tempat tidur.”',
      'Perhatikan gambaran ini. Kasurnya empuk, selimutnya hangat, matanya berat. Namun ada sesuatu yang lebih kuat menarik mereka, yaitu rasa khauf (الْخَوْفُ), takut kepada Allah, dan rajā’ (الرَّجَاءُ), harapan akan rahmat-Nya.',
      'Dalam surah Adz-Dzariyat ayat 17 dan 18, Allah menggambarkan orang-orang bertakwa:',
      'كَانُوا قَلِيلًا مِنَ اللَّيْلِ مَا يَهْجَعُونَ ۝ وَبِالْأَسْحَارِ هُمْ يَسْتَغْفِرُونَ',
      '“Mereka sedikit sekali tidur pada waktu malam, dan pada akhir malam mereka memohon ampunan.”',
      'Sungguh indah. Setelah beribadah semalaman, mereka justru beristigfar. Mereka tidak merasa berjasa. Waktu sahur (الْأَسْحَارُ) mereka isi dengan pengakuan bahwa diri ini masih penuh kekurangan.',
      'Rasulullah ﷺ bersabda:',
      'أَفْضَلُ الصَّلَاةِ بَعْدَ الْفَرِيضَةِ صَلَاةُ اللَّيْلِ',
      '“Salat yang paling utama setelah salat fardu adalah salat malam.” (HR. Muslim)',
      'Dalam hadis lain, beliau mengabarkan bahwa pada setiap malam ada satu saat (سَاعَةُ الْإِجَابَةِ, sā‘ah al-ijābah) ketika seorang muslim yang memohon kebaikan dunia dan akhirat akan diberi (HR. Muslim). Saat itu dirahasiakan agar kita bersungguh-sungguh mencarinya.',
      'Rasulullah ﷺ juga mengabarkan bahwa setan mengikat tengkuk orang yang tidur dengan tiga ikatan. Jika ia bangun lalu berzikir, lepaslah satu ikatan. Jika berwudu, lepas yang kedua. Jika salat, lepas seluruhnya, sehingga paginya segar dan jiwanya lapang (HR. Bukhari dan Muslim).',
      'Maka para salaf tidak memandang malam sebagai beban. Abu Sulaiman Ad-Darani berkata bahwa ahli ibadah malam merasakan kenikmatan pada malam mereka, melebihi nikmatnya orang yang bersenang-senang dengan hiburannya.',
      'Pertanyaannya, mengapa kita belum merasakan nikmat itu? Mengapa alarm berbunyi, lalu kita matikan?',
      'Rahasia yang memudahkan bangun malam',
      'Imam Al-Ghazali berkata terus terang bahwa qiyām al-lail itu berat, kecuali bagi orang yang diberi taufik untuk memenuhi syarat yang memudahkannya. Syarat itu ada yang ẓāhir (الظَّاهِرَةُ), yang tampak, dan ada yang bāṭin (الْبَاطِنَةُ), yang tersembunyi dalam hati. Masing-masing ada empat.',
      'Empat syarat lahir',
      'Pertama, tidak banyak makan (أَنْ لَا يُكْثِرَ الْأَكْلَ). Banyak makan membuat banyak minum, banyak minum membuat tidur nyenyak, lalu bangun terasa berat. Ada seorang guru yang setiap malam mengingatkan muridnya di dekat hidangan: jangan banyak makan, nanti banyak minum, banyak tidur, lalu banyak menyesal ketika mati. Bagi Al-Ghazali, meringankan lambung adalah pokok yang besar.',
      'Kedua, tidak memforsir badan di siang hari (أَنْ لَا يُتْعِبَ نَفْسَهُ بِالنَّهَارِ). Pekerjaan yang menguras anggota badan dan melemahkan saraf akan mengundang tidur yang panjang. Kita tetap wajib bekerja dan mencari nafkah, tetapi aturlah tenaga. Jangan habiskan semuanya untuk dunia, lalu menyisakan kantuk untuk Allah.',
      'Ketiga, tidak meninggalkan qailūlah (الْقَيْلُولَةُ), yaitu istirahat sebentar di siang hari. Qailulah adalah sunah yang membantu bangun malam, sebagaimana sahur membantu puasa. Di zaman kita, ini juga berarti berani tidur lebih awal. Layar ponsel yang menyala sampai larut adalah pencuri tahajud.',
      'Keempat, tidak memikul dosa di siang hari (أَنْ لَا يَحْتَقِبَ الْأَوْزَارَ بِالنَّهَارِ). Dosa mengeraskan hati dan menghalanginya dari sebab-sebab rahmat. Seseorang bertanya kepada Al-Hasan Al-Bashri, “Aku sehat, aku ingin salat malam, air wuduku sudah kusiapkan. Mengapa aku tidak bisa bangun?” Beliau menjawab singkat:',
      'ذُنُوبُكَ قَيَّدَتْكَ',
      '“Dosa-dosamu telah membelenggumu.”',
      'Maka tahajud kita malam ini sebenarnya sudah dimulai sejak pagi tadi: dari cara kita menjaga lisan, pandangan, dan makanan yang halal.',
      'Empat syarat batin',
      'Pertama, selamatnya hati (سَلَامَةُ الْقَلْبِ). Hati bersih dari dendam kepada sesama muslim, dari bid‘ah, dan dari keruwetan urusan dunia yang berlebihan. Orang yang pikirannya penuh dengan urusan dunia, ketika bangun pun yang dipikirkan tetap dunia. Ketika sujud, yang hadir justru tagihan, pesaing, dan orang yang dibenci. Maka sebelum tidur, maafkanlah.',
      'Kedua, rasa takut yang kuat disertai pendek angan-angan (خَوْفٌ غَالِبٌ مَعَ قِصَرِ الْأَمَلِ, khauf gālib ma‘a qiṣar al-amal). Orang yang merenungkan dahsyatnya akhirat akan sulit tidur dengan lalai. Orang yang panjang angan-angan selalu berkata, “Besok saja.” Padahal siapa yang menjamin besok masih ada?',
      'Ketiga, mengetahui keutamaan qiyām al-lail (مَعْرِفَةُ فَضْلِ قِيَامِ اللَّيْلِ), melalui ayat, hadis, dan kisah orang saleh. Dari pengetahuan itu tumbuh harapan dan syauq (الشَّوْقُ), kerinduan. Orang yang tahu besarnya hadiah akan ringan menempuh jalannya.',
      'Keempat, dan ini yang paling mulia: cinta kepada Allah (الْحُبُّ لِلَّهِ) dan kuatnya iman. Ia yakin bahwa setiap huruf yang diucapkannya dalam salat adalah munājāh (الْمُنَاجَاةُ), percakapan lirih dengan Rabbnya, dan bahwa Allah melihat isi hatinya.',
      'Inilah inti rahasianya, hadirin. Kalau kita mencintai seseorang, berbincang dengannya sampai larut tidak terasa lama. Mata tidak mengantuk, waktu terasa singkat. Lalu bagaimana jika yang kita ajak bicara adalah Pencipta kita, Yang Maha Mendengar, yang tidak pernah bosan dengan keluhan hamba-Nya?',
      'Tiga syarat batin yang pertama mengantarkan kita ke pintu. Cintalah yang membuat kita betah di dalamnya. Orang yang takut akan bangun karena harus. Orang yang cinta akan bangun karena rindu.',
    ],
    spokenParagraphs: [
      'Jilid 2 Bagian Kedelapan: Rahasia Menghidupkan Waktu.',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ الَّذِي جَعَلَ اللَّيْلَ وَالنَّهَارَ خِلْفَةً لِمَنْ أَرَادَ أَنْ يَذَّكَّرَ أَوْ أَرَادَ شُكُورًا، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah, ada satu waktu yang hadir setiap hari, tetapi paling sering kita lewatkan. Waktunya sunyi. Tidak ada tepuk tangan, tidak ada yang memuji, bahkan sering kali tidak ada yang tahu. Itulah waktu malam.',
      'Imam Abu Hamid Al-Ghazali membahasnya dalam Ihya’ ‘Ulum ad-Din, pada Kitab Tartib al-Aurad wa Tafshil Ihya’ al-Lail, yaitu kitab tentang susunan wirid dan rincian menghidupkan malam. Kitab ini menutup Rubu‘ al-‘Ibadat, seperempat bagian ibadah.',
      'Ada dua istilah yang perlu kita pahami sejak awal. Ihya’ al-lail artinya menghidupkan malam dengan ibadah: salat, membaca Al-Qur’an, zikir, doa, dan istigfar. Qiyam al-lail artinya berdiri di waktu malam, terutama untuk salat. Adapun tahajjud adalah salat malam yang umumnya dikerjakan setelah tidur.',
      'Malam disebut hidup bukan karena mata kita terbuka. Banyak orang begadang, tetapi malamnya mati. Malam menjadi hidup ketika hati hadir di hadapan Allah. Di situlah rahasianya, dan rahasia itu akan kita buka melalui empat hal: keutamaannya, kunci-kunci yang memudahkannya, cara membagi waktunya, dan malam-malam yang istimewa.',
      'Keutamaan qiyam al-lail.',
      'Hadirin sekalian, mari kita mulai dari firman Allah dalam surah Al-Muzzammil ayat 6:',
      'إِنَّ نَاشِئَةَ اللَّيْلِ هِيَ أَشَدُّ وَطْئًا وَأَقْوَمُ قِيلًا',
      '“Sungguh, bangun malam itu lebih kuat pengaruhnya di jiwa, dan bacaan di waktu itu lebih berkesan.”',
      'Nasyi’ah al-lail adalah saat-saat bangun di malam hari. Ketika suara dunia mereda, lisan dan hati lebih mudah bersatu. Apa yang dibaca lebih mudah meresap.',
      'Allah juga memuji hamba-hamba-Nya dalam surah As-Sajdah ayat 16:',
      'تَتَجَافَىٰ جُنُوبُهُمْ عَنِ الْمَضَاجِعِ',
      '“Lambung mereka jauh dari tempat tidur.”',
      'Perhatikan gambaran ini. Kasurnya empuk, selimutnya hangat, matanya berat. Namun ada sesuatu yang lebih kuat menarik mereka, yaitu rasa khauf, takut kepada Allah, dan raja’, harapan akan rahmat-Nya.',
      'Dalam surah Adz-Dzariyat ayat 17 dan 18, Allah menggambarkan orang-orang bertakwa:',
      'كَانُوا قَلِيلًا مِنَ اللَّيْلِ مَا يَهْجَعُونَ، وَبِالْأَسْحَارِ هُمْ يَسْتَغْفِرُونَ',
      '“Mereka sedikit sekali tidur pada waktu malam, dan pada akhir malam mereka memohon ampunan.”',
      'Sungguh indah. Setelah beribadah semalaman, mereka justru beristigfar. Mereka tidak merasa berjasa. Waktu sahur mereka isi dengan pengakuan bahwa diri ini masih penuh kekurangan.',
      'Rasulullah shallallahu ‘alaihi wasallam bersabda:',
      'أَفْضَلُ الصَّلَاةِ بَعْدَ الْفَرِيضَةِ صَلَاةُ اللَّيْلِ',
      '“Salat yang paling utama setelah salat fardu adalah salat malam.” Hadis riwayat Muslim.',
      'Dalam hadis lain, beliau mengabarkan bahwa pada setiap malam ada satu saat, sa‘ah al-ijabah, ketika seorang muslim yang memohon kebaikan dunia dan akhirat akan diberi, hadis riwayat Muslim. Saat itu dirahasiakan agar kita bersungguh-sungguh mencarinya.',
      'Rasulullah shallallahu ‘alaihi wasallam juga mengabarkan bahwa setan mengikat tengkuk orang yang tidur dengan tiga ikatan. Jika ia bangun lalu berzikir, lepaslah satu ikatan. Jika berwudu, lepas yang kedua. Jika salat, lepas seluruhnya, sehingga paginya segar dan jiwanya lapang, hadis riwayat Bukhari dan Muslim.',
      'Maka para salaf tidak memandang malam sebagai beban. Abu Sulaiman Ad-Darani berkata bahwa ahli ibadah malam merasakan kenikmatan pada malam mereka, melebihi nikmatnya orang yang bersenang-senang dengan hiburannya.',
      'Pertanyaannya, mengapa kita belum merasakan nikmat itu? Mengapa alarm berbunyi, lalu kita matikan?',
      'Rahasia yang memudahkan bangun malam.',
      'Imam Al-Ghazali berkata terus terang bahwa qiyam al-lail itu berat, kecuali bagi orang yang diberi taufik untuk memenuhi syarat yang memudahkannya. Syarat itu ada yang zhahir, yang tampak, dan ada yang bathin, yang tersembunyi dalam hati. Masing-masing ada empat.',
      'Empat syarat lahir.',
      'Pertama, tidak banyak makan. Banyak makan membuat banyak minum, banyak minum membuat tidur nyenyak, lalu bangun terasa berat. Ada seorang guru yang setiap malam mengingatkan muridnya di dekat hidangan: jangan banyak makan, nanti banyak minum, banyak tidur, lalu banyak menyesal ketika mati. Bagi Al-Ghazali, meringankan lambung adalah pokok yang besar.',
      'Kedua, tidak memforsir badan di siang hari. Pekerjaan yang menguras anggota badan dan melemahkan saraf akan mengundang tidur yang panjang. Kita tetap wajib bekerja dan mencari nafkah, tetapi aturlah tenaga. Jangan habiskan semuanya untuk dunia, lalu menyisakan kantuk untuk Allah.',
      'Ketiga, tidak meninggalkan qailulah, yaitu istirahat sebentar di siang hari. Qailulah adalah sunah yang membantu bangun malam, sebagaimana sahur membantu puasa. Di zaman kita, ini juga berarti berani tidur lebih awal. Layar ponsel yang menyala sampai larut adalah pencuri tahajud.',
      'Keempat, tidak memikul dosa di siang hari. Dosa mengeraskan hati dan menghalanginya dari sebab-sebab rahmat. Seseorang bertanya kepada Al-Hasan Al-Bashri, “Aku sehat, aku ingin salat malam, air wuduku sudah kusiapkan. Mengapa aku tidak bisa bangun?” Beliau menjawab singkat:',
      'ذُنُوبُكَ قَيَّدَتْكَ',
      '“Dosa-dosamu telah membelenggumu.”',
      'Maka tahajud kita malam ini sebenarnya sudah dimulai sejak pagi tadi: dari cara kita menjaga lisan, pandangan, dan makanan yang halal.',
      'Empat syarat batin.',
      'Pertama, selamatnya hati. Hati bersih dari dendam kepada sesama muslim, dari bid‘ah, dan dari keruwetan urusan dunia yang berlebihan. Orang yang pikirannya penuh dengan urusan dunia, ketika bangun pun yang dipikirkan tetap dunia. Ketika sujud, yang hadir justru tagihan, pesaing, dan orang yang dibenci. Maka sebelum tidur, maafkanlah.',
      'Kedua, rasa takut yang kuat disertai pendek angan-angan, khauf ghalib ma‘a qishar al-amal. Orang yang merenungkan dahsyatnya akhirat akan sulit tidur dengan lalai. Orang yang panjang angan-angan selalu berkata, “Besok saja.” Padahal siapa yang menjamin besok masih ada?',
      'Ketiga, mengetahui keutamaan qiyam al-lail, melalui ayat, hadis, dan kisah orang saleh. Dari pengetahuan itu tumbuh harapan dan syauq, kerinduan. Orang yang tahu besarnya hadiah akan ringan menempuh jalannya.',
      'Keempat, dan ini yang paling mulia: cinta kepada Allah dan kuatnya iman. Ia yakin bahwa setiap huruf yang diucapkannya dalam salat adalah munajah, percakapan lirih dengan Rabbnya, dan bahwa Allah melihat isi hatinya.',
      'Inilah inti rahasianya, hadirin. Kalau kita mencintai seseorang, berbincang dengannya sampai larut tidak terasa lama. Mata tidak mengantuk, waktu terasa singkat. Lalu bagaimana jika yang kita ajak bicara adalah Pencipta kita, Yang Maha Mendengar, yang tidak pernah bosan dengan keluhan hamba-Nya?',
      'Tiga syarat batin yang pertama mengantarkan kita ke pintu. Cintalah yang membuat kita betah di dalamnya. Orang yang takut akan bangun karena harus. Orang yang cinta akan bangun karena rindu.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Tujuh Tingkatan Membagi Malam, Muhasabah, Malam Utama, dan Penutup',
    displayParagraphs: [
      'Tujuh tingkatan membagi malam',
      'Mungkin ada yang berkata, “Saya tidak sanggup salat semalam suntuk.” Tenang. Al-Ghazali menjelaskan ṭuruq al-qismah li ajzā’ al-lail (طُرُقُ الْقِسْمَةِ لِأَجْزَاءِ اللَّيْلِ), cara-cara membagi bagian malam, dalam tujuh martabat (الْمَرَاتِبُ). Pintunya banyak.',
      'Martabat pertama, menghidupkan seluruh malam (إِحْيَاءُ كُلِّ اللَّيْلِ). Ini keadaan orang-orang kuat yang sepenuhnya tercurah untuk ibadah, sampai ibadah menjadi santapan jiwanya. Ini bukan tuntutan untuk kita semua.',
      'Kedua, bangun separuh malam (نِصْفُ اللَّيْلِ). Cara yang baik ialah tidur pada sepertiga awal dan seperenam akhir, sehingga salatnya berada di tengah malam.',
      'Ketiga, bangun sepertiga malam (ثُلُثُ اللَّيْلِ). Tidur separuh pertama, salat sepertiga, lalu tidur lagi seperenam terakhir. Inilah pola Nabi Dawud ‘alaihis salam, yang disebut Rasulullah ﷺ sebagai salat yang paling dicintai Allah (HR. Bukhari dan Muslim). Tidur di akhir malam menghilangkan kantuk di waktu Subuh.',
      'Keempat, bangun seperenam atau seperlima malam (سُدُسُ اللَّيْلِ أَوْ خُمُسُهُ), sebaiknya pada paruh kedua.',
      'Kelima, tidak menentukan ukuran tertentu. Ia salat, lalu tidur ketika mengantuk, dan bangun lagi ketika terjaga. Dengan begitu ia merasakan beberapa kali perjuangan bangun. Cara ini termasuk yang diriwayatkan dari kebiasaan Rasulullah ﷺ.',
      'Keenam, ukuran yang paling sedikit: empat rakaat atau dua rakaat. Jika sulit bersuci, duduklah sejenak menghadap kiblat, berzikir dan berdoa. Mudah-mudahan ia tercatat sebagai orang yang menghidupkan malam.',
      'Ketujuh, jika tengah malam terasa berat, jangan kosongkan kedua ujungnya: waktu antara Magrib dan Isya (مَا بَيْنَ الْعِشَاءَيْنِ) serta waktu saḥar (السَّحَرُ) menjelang Subuh.',
      'Perhatikan kasih sayang dalam susunan ini. Tidak ada orang yang tertutup pintunya. Yang kuat punya jalan, yang lemah pun punya jalan.',
      'Maka mulailah dari yang sanggup kita jaga. Bangun lima belas atau dua puluh menit sebelum Subuh, salat dua rakaat, tutup dengan witir (الْوِتْرُ), lalu beristigfar. Rasulullah ﷺ mengajarkan bahwa amal yang paling dicintai Allah adalah yang paling dawām (الدَّوَامُ), terus-menerus, meskipun sedikit (HR. Bukhari dan Muslim). Dua rakaat setiap malam lebih menghidupkan hati daripada semalam penuh yang hanya sekali, lalu berhenti.',
      'Muhasabah: satu malam kita',
      'Hadirin, mari kita jujur kepada diri sendiri sejenak. Bayangkan malam kita kemarin.',
      'Setelah Isya, kita berniat istirahat. Lalu tangan meraih ponsel. Satu video, lalu satu lagi. Satu pesan dibalas, lalu satu berita dibaca. Tanpa terasa jarum jam melewati tengah malam. Mata akhirnya terpejam karena tidak kuat lagi, bukan karena kita memilih untuk tidur.',
      'Menjelang Subuh, alarm berbunyi. Badan terasa berat. Kita berkata, “Lima menit lagi.” Ketika terbangun, langit sudah terang.',
      'Ternyata kita mampu begadang. Kita sanggup menahan kantuk berjam-jam untuk sesuatu yang kita sukai. Maka persoalannya bukan hanya pada kuat atau tidaknya badan. Persoalannya ada pada apa yang dicintai hati.',
      'Coba tanyakan dalam diam. Untuk siapa malam-malam kita selama ini? Kapan terakhir kali kita menangis di hadapan Allah, tanpa ada seorang pun yang melihat? Berapa banyak hajat yang kita keluhkan kepada manusia, tetapi belum pernah kita adukan kepada-Nya di sepertiga malam?',
      'Jangan berputus asa. Allah tidak menunggu kita menjadi sempurna untuk menerima kita. Justru waktu sahur disediakan bagi orang yang ingin memohon ampun. Kalau hari ini kita masih berat bangun, mulailah dengan mengakui kelemahan itu, lalu mintalah pertolongan-Nya.',
      'Malam-malam utama dan penutup',
      'Hadirin yang berbahagia, Al-Ghazali juga menyebut al-layālī al-fāḍilah (اللَّيَالِي الْفَاضِلَةُ), malam-malam utama. Jumlahnya lima belas dalam setahun.',
      'Enam di antaranya pada bulan Ramadan: lima malam ganjil di sepuluh hari terakhir, tempat kita mencari Lailatul Qadar (لَيْلَةُ الْقَدْرِ), dan malam ketujuh belas. Sembilan lainnya: malam pertama Muharram, malam Asyura, malam pertama, pertengahan, dan kedua puluh tujuh Rajab, malam Nisfu Sya’ban, malam Arafah, serta malam dua hari raya.',
      'Perlu kita ketahui, sebagian riwayat tentang keutamaan khusus malam-malam tersebut dinilai lemah oleh ahli hadis, dan ulama berbeda pendapat tentang amalan khususnya. Keutamaan Lailatul Qadar jelas dalam Al-Qur’an. Selebihnya, jadikan sebagai penyemangat tanpa mewajibkan cara tertentu. Pedagang yang cerdas tidak melewatkan musim keuntungan, tetapi ia juga tidak menutup tokonya di luar musim.',
      'Penutup',
      'Mari kita simpulkan. Rahasia menghidupkan malam ternyata dimulai dari siang hari: makan secukupnya, mengatur tenaga, beristirahat, dan menjauhi dosa. Lalu disempurnakan di dalam hati: bersih dari dendam, takut dan tidak panjang angan, mengenal keutamaannya, dan yang tertinggi, maḥabbah (الْمَحَبَّةُ) kepada Allah.',
      'Malam ini, sebelum tidur, cobalah empat langkah. Berwudulah. Maafkan orang yang menyakiti kita. Niatkan dengan sungguh untuk bangun. Pasang alarm, lalu jauhkan dari tempat tidur. Jika ternyata kita tertidur padahal sudah berniat, Rasulullah ﷺ mengabarkan bahwa pahala niat itu tetap dicatat, dan tidurnya menjadi sedekah dari Allah (HR. An-Nasa’i).',
      'Mari kita berdoa.',
      'اللَّهُمَّ أَعِنَّا عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
      '“Ya Allah, tolonglah kami untuk mengingat-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan baik.”',
      'Ya Allah, ringankan badan kami untuk bangun, lembutkan hati kami untuk menangis, dan jangan Engkau biarkan malam-malam kami berlalu tanpa mengingat-Mu.',
      'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
      'وَالسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
    ],
    spokenParagraphs: [
      'Tujuh tingkatan membagi malam.',
      'Mungkin ada yang berkata, “Saya tidak sanggup salat semalam suntuk.” Tenang. Al-Ghazali menjelaskan thuruq al-qismah li ajza’ al-lail, cara-cara membagi bagian malam, dalam tujuh martabat. Pintunya banyak.',
      'Martabat pertama, menghidupkan seluruh malam. Ini keadaan orang-orang kuat yang sepenuhnya tercurah untuk ibadah, sampai ibadah menjadi santapan jiwanya. Ini bukan tuntutan untuk kita semua.',
      'Kedua, bangun separuh malam. Cara yang baik ialah tidur pada sepertiga awal dan seperenam akhir, sehingga salatnya berada di tengah malam.',
      'Ketiga, bangun sepertiga malam. Tidur separuh pertama, salat sepertiga, lalu tidur lagi seperenam terakhir. Inilah pola Nabi Dawud ‘alaihis salam, yang disebut Rasulullah shallallahu ‘alaihi wasallam sebagai salat yang paling dicintai Allah, hadis riwayat Bukhari dan Muslim. Tidur di akhir malam menghilangkan kantuk di waktu Subuh.',
      'Keempat, bangun seperenam atau seperlima malam, sebaiknya pada paruh kedua.',
      'Kelima, tidak menentukan ukuran tertentu. Ia salat, lalu tidur ketika mengantuk, dan bangun lagi ketika terjaga. Dengan begitu ia merasakan beberapa kali perjuangan bangun. Cara ini termasuk yang diriwayatkan dari kebiasaan Rasulullah shallallahu ‘alaihi wasallam.',
      'Keenam, ukuran yang paling sedikit: empat rakaat atau dua rakaat. Jika sulit bersuci, duduklah sejenak menghadap kiblat, berzikir dan berdoa. Mudah-mudahan ia tercatat sebagai orang yang menghidupkan malam.',
      'Ketujuh, jika tengah malam terasa berat, jangan kosongkan kedua ujungnya: waktu antara Magrib dan Isya serta waktu sahar menjelang Subuh.',
      'Perhatikan kasih sayang dalam susunan ini. Tidak ada orang yang tertutup pintunya. Yang kuat punya jalan, yang lemah pun punya jalan.',
      'Maka mulailah dari yang sanggup kita jaga. Bangun lima belas atau dua puluh menit sebelum Subuh, salat dua rakaat, tutup dengan witir, lalu beristigfar. Rasulullah shallallahu ‘alaihi wasallam mengajarkan bahwa amal yang paling dicintai Allah adalah yang paling dawam, terus-menerus, meskipun sedikit, hadis riwayat Bukhari dan Muslim. Dua rakaat setiap malam lebih menghidupkan hati daripada semalam penuh yang hanya sekali, lalu berhenti.',
      'Muhasabah: satu malam kita.',
      'Hadirin, mari kita jujur kepada diri sendiri sejenak. Bayangkan malam kita kemarin.',
      'Setelah Isya, kita berniat istirahat. Lalu tangan meraih ponsel. Satu video, lalu satu lagi. Satu pesan dibalas, lalu satu berita dibaca. Tanpa terasa jarum jam melewati tengah malam. Mata akhirnya terpejam karena tidak kuat lagi, bukan karena kita memilih untuk tidur.',
      'Menjelang Subuh, alarm berbunyi. Badan terasa berat. Kita berkata, “Lima menit lagi.” Ketika terbangun, langit sudah terang.',
      'Ternyata kita mampu begadang. Kita sanggup menahan kantuk berjam-jam untuk sesuatu yang kita sukai. Maka persoalannya bukan hanya pada kuat atau tidaknya badan. Persoalannya ada pada apa yang dicintai hati.',
      'Coba tanyakan dalam diam. Untuk siapa malam-malam kita selama ini? Kapan terakhir kali kita menangis di hadapan Allah, tanpa ada seorang pun yang melihat? Berapa banyak hajat yang kita keluhkan kepada manusia, tetapi belum pernah kita adukan kepada-Nya di sepertiga malam?',
      'Jangan berputus asa. Allah tidak menunggu kita menjadi sempurna untuk menerima kita. Justru waktu sahur disediakan bagi orang yang ingin memohon ampun. Kalau hari ini kita masih berat bangun, mulailah dengan mengakui kelemahan itu, lalu mintalah pertolongan-Nya.',
      'Malam-malam utama dan penutup.',
      'Hadirin yang berbahagia, Al-Ghazali juga menyebut al-layali al-fadhilah, malam-malam utama. Jumlahnya lima belas dalam setahun.',
      'Enam di antaranya pada bulan Ramadan: lima malam ganjil di sepuluh hari terakhir, tempat kita mencari Lailatul Qadar, dan malam ketujuh belas. Sembilan lainnya: malam pertama Muharram, malam Asyura, malam pertama, pertengahan, dan kedua puluh tujuh Rajab, malam Nisfu Sya’ban, malam Arafah, serta malam dua hari raya.',
      'Perlu kita ketahui, sebagian riwayat tentang keutamaan khusus malam-malam tersebut dinilai lemah oleh ahli hadis, dan ulama berbeda pendapat tentang amalan khususnya. Keutamaan Lailatul Qadar jelas dalam Al-Qur’an. Selebihnya, jadikan sebagai penyemangat tanpa mewajibkan cara tertentu. Pedagang yang cerdas tidak melewatkan musim keuntungan, tetapi ia juga tidak menutup tokonya di luar musim.',
      'Penutup.',
      'Mari kita simpulkan. Rahasia menghidupkan malam ternyata dimulai dari siang hari: makan secukupnya, mengatur tenaga, beristirahat, dan menjauhi dosa. Lalu disempurnakan di dalam hati: bersih dari dendam, takut dan tidak panjang angan, mengenal keutamaannya, dan yang tertinggi, mahabbah kepada Allah.',
      'Malam ini, sebelum tidur, cobalah empat langkah. Berwudulah. Maafkan orang yang menyakiti kita. Niatkan dengan sungguh untuk bangun. Pasang alarm, lalu jauhkan dari tempat tidur. Jika ternyata kita tertidur padahal sudah berniat, Rasulullah shallallahu ‘alaihi wasallam mengabarkan bahwa pahala niat itu tetap dicatat, dan tidurnya menjadi sedekah dari Allah, hadis riwayat An-Nasa’i.',
      'Mari kita berdoa.',
      'اللَّهُمَّ أَعِنَّا عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
      '“Ya Allah, tolonglah kami untuk mengingat-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan baik.”',
      'Ya Allah, ringankan badan kami untuk bangun, lembutkan hati kami untuk menangis, dan jangan Engkau biarkan malam-malam kami berlalu tanpa mengingat-Mu.',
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
    .update(`waktu:${MODEL}:${VOICE}:${text}`)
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
  for (const part of RAHASIA_WAKTU_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Waktu_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < RAHASIA_WAKTU_PARTS.length; pIdx++) {
    const part = RAHASIA_WAKTU_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `waktu_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-waktu-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'waktu_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-waktu-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== RAHASIA WAKTU MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/rahasiaWaktuData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const RAHASIA_WAKTU_VOLUME_ID = 109;
export const RAHASIA_WAKTU_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const RAHASIA_WAKTU_MASTER_MP3_URL = '/assets/audio/pilihan-waktu-lengkap.mp3';
export const RAHASIA_WAKTU_MASTER_DURATION_SEC = ${masterDurSec};
export const RAHASIA_WAKTU_MASTER_SIZE_BYTES = ${masterStat.size};

export const RAHASIA_WAKTU_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const RAHASIA_WAKTU_VOLUME: VolumeRecord = {
  id: RAHASIA_WAKTU_VOLUME_ID,
  category: 'intisari-jilid',
  topicTag: 'Jilid 2',
  hasArabic: true,
  title: 'Jilid 2 Bagian Kedelapan: Rahasia Menghidupkan Waktu',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: '2e_Rahasia_Menghidupkan_Waktu_Malam_Narasi_20_Menit.pdf',
  pdfUrl: RAHASIA_WAKTU_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 6,
  embeddedMasterMp3Url: RAHASIA_WAKTU_MASTER_MP3_URL,
  embeddedMasterDurationSec: RAHASIA_WAKTU_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: RAHASIA_WAKTU_MASTER_SIZE_BYTES,
  chapters: RAHASIA_WAKTU_EMBEDDED_CHAPTERS,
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
