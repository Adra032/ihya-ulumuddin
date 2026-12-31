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

const CACHE_DIR = '/tmp/jilid5_bab5_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH_J5 =
  '/assets/aistudio/Bab_5_Menjaga_Hati_4a3904d7.pdf';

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
    title: 'Pembuka, Keajaiban Hati, dan Melatih Jiwa',
    displayParagraphs: [
      'Ringkasan Iḥyā’ Jilid 5: Menjaga Hati',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
      'Hadirin yang dirahmati Allah, kita rajin membersihkan badan, pakaian, dan rumah. Kapan terakhir kali kita membersihkan hati?',
      'Imam Al-Ghazali membuka Rubu’ al-Muhlikāt (رُبْعُ الْمُهْلِكَاتِ), bagian tentang hal-hal yang membinasakan, dengan lima pembahasan yang akan kita ringkas: hati, akhlak, syahwat, lisan, serta marah dan dengki. Urutannya indah. Kita mengenal dulu rajanya, lalu cara melatihnya, kemudian pintu-pintu yang sering dimasuki penyakit.',
      'Allah berfirman:',
      'قَدْ أَفْلَحَ مَنْ زَكَّاهَا ۝ وَقَدْ خَابَ مَنْ دَسَّاهَا',
      '“Sungguh beruntung orang yang menyucikan jiwanya, dan sungguh rugi orang yang mengotorinya.” (QS. Asy-Syams: 9-10)',
      'Menyucikan jiwa inilah yang disebut tazkiyah an-nafs (تَزْكِيَةُ النَّفْسِ).',
      'Keajaiban hati',
      'Pembahasan pertama adalah Syarḥ ‘Ajā’ib al-Qalb (شَرْحُ عَجَائِبِ الْقَلْبِ). Rasulullah ﷺ bersabda:',
      'أَلَا وَإِنَّ فِي الْجَسَدِ مُضْغَةً إِذَا صَلَحَتْ صَلَحَ الْجَسَدُ كُلُّهُ، وَإِذَا فَسَدَتْ فَسَدَ الْجَسَدُ كُلُّهُ، أَلَا وَهِيَ الْقَلْبُ',
      '“Ketahuilah, dalam jasad ada segumpal daging. Jika ia baik, baiklah seluruh jasad. Jika ia rusak, rusaklah seluruhnya. Itulah hati.” (HR. Bukhari dan Muslim)',
      'Imam Al-Ghazali menjelaskan empat istilah: qalb (الْقَلْبُ), rūḥ (الرُّوْحُ), nafs (النَّفْسُ), dan ‘aql (الْعَقْلُ). Qalb bisa berarti daging di dalam dada. Bisa juga berarti sesuatu yang halus dan ruhani (laṭīfah rabbāniyyah, لَطِيفَةٌ رَبَّانِيَّةٌ), yaitu hakikat diri manusia yang mengenal Allah, yang diperintah, dan yang dimintai tanggung jawab.',
      'Hati ibarat raja. Anggota badan adalah prajuritnya. Akal adalah menterinya. Syahwat dan amarah seperti petugas yang diperlukan, tetapi berbahaya jika mengambil alih istana. Kalau raja tunduk kepada syahwat, kerajaan kacau.',
      'Hati juga seperti cermin. Ketaatan mengilapkannya, dosa mengotorinya sampai tidak lagi memantulkan cahaya kebenaran.',
      'Setan masuk melalui pintu-pintu: marah, syahwat, dengki, rakus, tergesa-gesa, cinta harta, dan buruk sangka. Lintasan baik dari malaikat disebut ilhām (الْإِلْهَامُ). Bisikan buruk dari setan disebut waswās (الْوَسْوَاسُ). Benteng kita adalah zikir. Karena hati mudah berbolak-balik, Nabi ﷺ banyak berdoa:',
      'يَا مُقَلِّبَ الْقُلُوْبِ ثَبِّتْ قَلْبِيْ عَلَى دِيْنِكَ',
      '“Wahai Dzat yang membolak-balikkan hati, teguhkan hatiku di atas agama-Mu.” (HR. At-Tirmidzi)',
      'Melatih jiwa dan memperbaiki akhlak',
      'Pembahasan kedua adalah riyāḍah an-nafs (رِيَاضَةُ النَّفْسِ), latihan jiwa. Rasulullah ﷺ bersabda:',
      'إِنَّمَا بُعِثْتُ لِأُتَمِّمَ مَكَارِمَ الْأَخْلَاقِ',
      '“Aku diutus untuk menyempurnakan akhlak yang mulia.” (HR. Ahmad dan Al-Baihaqi)',
      'Khuluq (الْخُلُقُ), menurut Imam Al-Ghazali, adalah keadaan yang menetap dalam jiwa, yang darinya perbuatan keluar dengan mudah tanpa dipikir panjang. Orang yang bersedekah sekali dengan berat hati belum disebut dermawan. Ia dermawan bila memberi sudah menjadi wataknya.',
      'Induk akhlak ada empat: ḥikmah (الْحِكْمَةُ), kebijaksanaan; syajā‘ah (الشَّجَاعَةُ), keberanian; ‘iffah (الْعِفَّةُ), menjaga kesucian diri; dan ‘adl (الْعَدْلُ), keadilan yang menyeimbangkan semuanya. Akhlak baik berada di tengah. Berani itu di antara nekat dan pengecut. Dermawan di antara boros dan kikir.',
      'Bisakah akhlak diubah? Imam Al-Ghazali menjawab bisa. Kalau tidak bisa, nasihat dan pendidikan tidak ada gunanya. Hewan liar saja dapat dilatih. Caranya mujāhadah (الْمُجَاهَدَةُ), bersungguh-sungguh melawan diri, dan pembiasaan. Penyakit diobati dengan lawannya: yang sombong melatih tawadu, yang kikir melatih memberi.',
      'Bagaimana mengetahui aib sendiri? Ada empat jalan: duduk di hadapan guru yang mengerti penyakit hati; meminta sahabat yang jujur mengingatkan; mengambil pelajaran dari ucapan orang yang tidak menyukai kita; dan melihat kekurangan orang lain lalu bercermin.',
      'Anak-anak pun perlu dilatih sejak dini. Hatinya seperti permata bersih, siap menerima ukiran apa saja. Ukiran pertama sering datang dari contoh di rumah.',
    ],
    spokenParagraphs: [
      'Ringkasan Ihya’ Jilid 5: Menjaga Hati.',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
      'Hadirin yang dirahmati Allah, kita rajin membersihkan badan, pakaian, dan rumah. Kapan terakhir kali kita membersihkan hati?',
      'Imam Al-Ghazali membuka Rubu’ al-Muhlikāt, رُبْعُ الْمُهْلِكَاتِ, bagian tentang hal-hal yang membinasakan, dengan lima pembahasan yang akan kita ringkas: hati, akhlak, syahwat, lisan, serta marah dan dengki. Urutannya indah. Kita mengenal dulu rajanya, lalu cara melatihnya, kemudian pintu-pintu yang sering dimasuki penyakit.',
      'Allah berfirman:',
      'قَدْ أَفْلَحَ مَنْ زَكَّاهَا. وَقَدْ خَابَ مَنْ دَسَّاهَا.',
      '“Sungguh beruntung orang yang menyucikan jiwanya, dan sungguh rugi orang yang mengotorinya.” Surah Asy-Syams ayat 9 sampai 10.',
      'Menyucikan jiwa inilah yang disebut tazkiyah an-nafs, تَزْكِيَةُ النَّفْسِ.',
      'Keajaiban hati.',
      'Pembahasan pertama adalah Syarḥ ‘Ajā’ib al-Qalb, شَرْحُ عَجَائِبِ الْقَلْبِ. Rasulullah shallallahu alaihi wasallam bersabda:',
      'أَلَا وَإِنَّ فِي الْجَسَدِ مُضْغَةً إِذَا صَلَحَتْ صَلَحَ الْجَسَدُ كُلُّهُ، وَإِذَا فَسَدَتْ فَسَدَ الْجَسَدُ كُلُّهُ، أَلَا وَهِيَ الْقَلْبُ',
      '“Ketahuilah, dalam jasad ada segumpal daging. Jika ia baik, baiklah seluruh jasad. Jika ia rusak, rusaklah seluruhnya. Itulah hati.” Hadits Riwayat Bukhari dan Muslim.',
      'Imam Al-Ghazali menjelaskan empat istilah: qalb, الْقَلْبُ, rūḥ, الرُّوْحُ, nafs, النَّفْسُ, dan ‘aql, الْعَقْلُ. Qalb bisa berarti daging di dalam dada. Bisa juga berarti sesuatu yang halus dan ruhani, laṭīfah rabbāniyyah, لَطِيفَةٌ رَبَّانِيَّةٌ, yaitu hakikat diri manusia yang mengenal Allah, yang diperintah, dan yang dimintai tanggung jawab.',
      'Hati ibarat raja. Anggota badan adalah prajuritnya. Akal adalah menterinya. Syahwat dan amarah seperti petugas yang diperlukan, tetapi berbahaya jika mengambil alih istana. Kalau raja tunduk kepada syahwat, kerajaan kacau.',
      'Hati juga seperti cermin. Ketaatan mengilapkannya, dosa mengotorinya sampai tidak lagi memantulkan cahaya kebenaran.',
      'Setan masuk melalui pintu-pintu: marah, syahwat, dengki, rakus, tergesa-gesa, cinta harta, dan buruk sangka. Lintasan baik dari malaikat disebut ilhām, الْإِلْهَامُ. Bisikan buruk dari setan disebut waswās, الْوَسْوَاسُ. Benteng kita adalah zikir. Karena hati mudah berbolak-balik, Nabi shallallahu alaihi wasallam banyak berdoa:',
      'يَا مُقَلِّبَ الْقُلُوْبِ ثَبِّتْ قَلْبِيْ عَلَى دِيْنِكَ',
      '“Wahai Dzat yang membolak-balikkan hati, teguhkan hatiku di atas agama-Mu.” Hadits Riwayat At-Tirmidzi.',
      'Melatih jiwa dan memperbaiki akhlak.',
      'Pembahasan kedua adalah riyāḍah an-nafs, رِيَاضَةُ النَّفْسِ, latihan jiwa. Rasulullah shallallahu alaihi wasallam bersabda:',
      'إِنَّمَا بُعِثْتُ لِأُتَمِّمَ مَكَارِمَ الْأَخْلَاقِ',
      '“Aku diutus untuk menyempurnakan akhlak yang mulia.” Hadits Riwayat Ahmad dan Al-Baihaqi.',
      'Khuluq, الْخُلُقُ, menurut Imam Al-Ghazali, adalah keadaan yang menetap dalam jiwa, yang darinya perbuatan keluar dengan mudah tanpa dipikir panjang. Orang yang bersedekah sekali dengan berat hati belum disebut dermawan. Ia dermawan bila memberi sudah menjadi wataknya.',
      'Induk akhlak ada empat: ḥikmah, الْحِكْمَةُ, kebijaksanaan; syajā‘ah, الشَّجَاعَةُ, keberanian; ‘iffah, الْعِفَّةُ, menjaga kesucian diri; dan ‘adl, الْعَدْلُ, keadilan yang menyeimbangkan semuanya. Akhlak baik berada di tengah. Berani itu di antara nekat dan pengecut. Dermawan di antara boros dan kikir.',
      'Bisakah akhlak diubah? Imam Al-Ghazali menjawab bisa. Kalau tidak bisa, nasihat dan pendidikan tidak ada gunanya. Hewan liar saja dapat dilatih. Caranya mujāhadah, الْمُجَاهَدَةُ, bersungguh-sungguh melawan diri, dan pembiasaan. Penyakit diobati dengan lawannya: yang sombong melatih tawadu, yang kikir melatih memberi.',
      'Bagaimana mengetahui aib sendiri? Ada empat jalan: duduk di hadapan guru yang mengerti penyakit hati; meminta sahabat yang jujur mengingatkan; mengambil pelajaran dari ucapan orang yang tidak menyukai kita; dan melihat kekurangan orang lain lalu bercermin.',
      'Anak-anak pun perlu dilatih sejak dini. Hatinya seperti permata bersih, siap menerima ukiran apa saja. Ukiran pertama sering datang dari contoh di rumah.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Syahwat Perut, Kemaluan, dan Bahaya Lisan',
    displayParagraphs: [
      'Syahwat perut dan kemaluan',
      'Pembahasan ketiga adalah kasr asy-syahwatain (كَسْرُ الشَّهْوَتَيْنِ), mengendalikan dua syahwat. Kasr berarti mematahkan dominasinya, bukan menghapus fitrah.',
      'Pertama, syahwat al-baṭn (شَهْوَةُ الْبَطْنِ). Rasulullah ﷺ bersabda bahwa tidak ada wadah yang diisi manusia lebih buruk daripada perutnya. Jika harus diisi lebih, maka:',
      'فَثُلُثٌ لِطَعَامِهِ، وَثُلُثٌ لِشَرَابِهِ، وَثُلُثٌ لِنَفَسِهِ',
      '“Sepertiga untuk makanannya, sepertiga untuk minumnya, dan sepertiga untuk napasnya.” (HR. At-Tirmidzi)',
      'Perut yang terlalu kenyang memberatkan ibadah, menumpulkan pikiran, dan menguatkan syahwat lain. Jalan tengahnya: makan yang halal, secukupnya, pada waktunya. Jangan berlebihan, jangan pula menyiksa badan. Orang yang punya keluhan kesehatan hendaknya mengikuti nasihat dokter.',
      'Kedua, syahwat al-farj (شَهْوَةُ الْفَرْجِ). Ia diciptakan untuk keturunan dan disalurkan secara halal melalui nikāḥ (النِّكَاحُ). Penjagaannya dimulai dari mata. Ghaḍḍ al-baṣar (غَضُّ الْبَصَرِ), menundukkan pandangan, menutup api sebelum membesar. Di zaman layar, ini berarti menjaga apa yang kita tonton ketika sendirian. Bagi yang belum mampu menikah, Nabi ﷺ menganjurkan puasa sebagai perisai (HR. Bukhari dan Muslim).',
      'Bahaya lisan',
      'Pembahasan keempat, āfāt al-lisān (آفَاتُ اللِّسَانِ). Lidah itu kecil, tetapi jangkauannya luas. Rasulullah ﷺ bersabda:',
      'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',
      '“Siapa beriman kepada Allah dan hari akhir, hendaklah berkata baik atau diam.” (HR. Bukhari dan Muslim)',
      'Imam Al-Ghazali merinci dua puluh penyakit lisan. Kita ambil yang paling dekat:',
      '• Al-kalām fīmā lā ya‘nīh (الْكَلَامُ فِيمَا لَا يَعْنِيهِ), membicarakan yang bukan urusan kita.',
      '• Al-mirā’ wal-jidāl (الْمِرَاءُ وَالْجِدَالُ), berdebat demi menang.',
      '• Al-fuḥsy (الْفُحْشُ), ucapan keji.',
      '• Al-la‘n (اللَّعْنُ), melaknat.',
      '• Al-muzāḥ (الْمُزَاحُ), canda yang berlebihan atau menyakiti.',
      '• Al-kadzib (الْكَذِبُ), dusta.',
      '• Al-ghībah (الْغِيبَةُ), menyebut saudara dengan sesuatu yang tidak ia sukai, walaupun benar. Jika tidak benar, itu buhtān (الْبُهْتَانُ), fitnah yang lebih berat.',
      '• An-namīmah (النَّمِيمَةُ), adu domba.',
      '• Al-madḥ (الْمَدْحُ), pujian berlebihan yang menipu dan membuat orang ujub.',
      'Sekarang lisan kita bertambah: jempol. Komentar, pesan terusan, dan unggahan juga ucapan. Sebelum mengirim, tanyakan tiga hal: benarkah, perlukah, dan baikkah?',
      'Obatnya adalah ṣamt (الصَّمْتُ), diam yang sadar, disertai zikir. Jika terlanjur menggunjing, berhentilah, bertobatlah, mintakan ampun untuk orang itu, dan minta maaf bila tidak menimbulkan luka yang lebih besar.',
    ],
    spokenParagraphs: [
      'Syahwat perut dan kemaluan.',
      'Pembahasan ketiga adalah kasr asy-syahwatain, كَسْرُ الشَّهْوَتَيْنِ, mengendalikan dua syahwat. Kasr berarti mematahkan dominasinya, bukan menghapus fitrah.',
      'Pertama, syahwat al-baṭn, شَهْوَةُ الْبَطْنِ. Rasulullah shallallahu alaihi wasallam bersabda bahwa tidak ada wadah yang diisi manusia lebih buruk daripada perutnya. Jika harus diisi lebih, maka:',
      'فَثُلُثٌ لِطَعَامِهِ، وَثُلُثٌ لِشَرَابِهِ، وَثُلُثٌ لِنَفَسِهِ',
      '“Sepertiga untuk makanannya, sepertiga untuk minumnya, dan sepertiga untuk napasnya.” Hadits Riwayat At-Tirmidzi.',
      'Perut yang terlalu kenyang memberatkan ibadah, menumpulkan pikiran, dan menguatkan syahwat lain. Jalan tengahnya: makan yang halal, secukupnya, pada waktunya. Jangan berlebihan, jangan pula menyiksa badan. Orang yang punya keluhan kesehatan hendaknya mengikuti nasihat dokter.',
      'Kedua, syahwat al-farj, شَهْوَةُ الْفَرْجِ. Ia diciptakan untuk keturunan dan disalurkan secara halal melalui nikāḥ, النِّكَاحُ. Penjagaannya dimulai dari mata. Ghaḍḍ al-baṣar, غَضُّ الْبَصَرِ, menundukkan pandangan, menutup api sebelum membesar. Di zaman layar, ini berarti menjaga apa yang kita tonton ketika sendirian. Bagi yang belum mampu menikah, Nabi shallallahu alaihi wasallam menganjurkan puasa sebagai perisai. Hadits Riwayat Bukhari dan Muslim.',
      'Bahaya lisan.',
      'Pembahasan keempat, āfāt al-lisān, آفَاتُ اللِّسَانِ. Lidah itu kecil, tetapi jangkauannya luas. Rasulullah shallallahu alaihi wasallam bersabda:',
      'مَنْ كَانَ يُؤْمِنُ بِاللَّهِ وَالْيَوْمِ الْآخِرِ فَلْيَقُلْ خَيْرًا أَوْ لِيَصْمُتْ',
      '“Siapa beriman kepada Allah dan hari akhir, hendaklah berkata baik atau diam.” Hadits Riwayat Bukhari dan Muslim.',
      'Imam Al-Ghazali merinci dua puluh penyakit lisan. Kita ambil yang paling dekat:',
      'Al-kalām fīmā lā ya‘nīh, الْكَلَامُ فِيمَا لَا يَعْنِيهِ, membicarakan yang bukan urusan kita.',
      'Al-mirā’ wal-jidāl, الْمِرَاءُ وَالْجِدَالُ, berdebat demi menang.',
      'Al-fuḥsy, الْفُحْشُ, ucapan keji.',
      'Al-la‘n, اللَّعْنُ, melaknat.',
      'Al-muzāḥ, الْمُزَاحُ, canda yang berlebihan atau menyakiti.',
      'Al-kadzib, الْكَذِبُ, dusta.',
      'Al-ghībah, الْغِيبَةُ, menyebut saudara dengan sesuatu yang tidak ia sukai, walaupun benar. Jika tidak benar, itu buhtān, الْبُهْتَانُ, fitnah yang lebih berat.',
      'An-namīmah, النَّمِيمَةُ, adu domba.',
      'Al-madḥ, الْمَدْحُ, pujian berlebihan yang menipu dan membuat orang ujub.',
      'Sekarang lisan kita bertambah: jempol. Komentar, pesan terusan, dan unggahan juga ucapan. Sebelum mengirim, tanyakan tiga hal: benarkah, perlukah, dan baikkah?',
      'Obatnya adalah ṣamt, الصَّمْتُ, diam yang sadar, disertai zikir. Jika terlanjur menggunjing, berhentilah, bertobatlah, mintakan ampun untuk orang itu, dan minta maaf bila tidak menimbulkan luka yang lebih besar.',
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Marah, Dendam, Dengki, dan Doa Penutup',
    displayParagraphs: [
      'Marah, dendam, dan dengki',
      'Pembahasan kelima tentang tiga penyakit yang saling melahirkan: al-ghaḍab (الْغَضَبُ), al-ḥiqd (الْحِقْدُ), dan al-ḥasad (الْحَسَدُ).',
      'Seseorang meminta wasiat kepada Rasulullah ﷺ. Beliau menjawab berulang kali:',
      'لَا تَغْضَبْ',
      '“Jangan marah.” (HR. Bukhari)',
      'Marah tidak harus dimatikan. Kita perlu marah yang terkendali untuk membela kehormatan dan kebenaran. Yang tercela adalah marah yang menguasai akal. Obatnya: ingat pahala menahan marah, ucapkan ta‘awwudz (التَّعَوُّذُ), diam, duduk bila sedang berdiri, berbaring bila masih marah, dan berwudu. Allah memuji orang bertakwa:',
      'وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ',
      '“Dan orang-orang yang menahan amarahnya dan memaafkan kesalahan orang lain.” (QS. Ali ‘Imran: 134)',
      'Marah yang dipendam karena tidak terlampiaskan berubah menjadi ḥiqd, dendam. Orang pendendam senang melihat lawannya susah, enggan menyapa, dan mencari celah membalas. Obatnya ‘afw (الْعَفْوُ), memaafkan, dan rifq (الرِّفْقُ), kelembutan.',
      'Dari dendam lahir ḥasad: tidak senang atas nikmat orang lain dan ingin nikmat itu hilang. Rasulullah ﷺ mengingatkan bahwa hasad memakan kebaikan seperti api memakan kayu bakar (HR. Abu Dawud). Berbeda dengan ghibṭah (الْغِبْطَةُ), ingin memiliki nikmat serupa tanpa berharap nikmat orang lain hilang.',
      'Orang yang dengki sebenarnya sedang memprotes pembagian Allah. Yang tersiksa dirinya sendiri, sementara orang yang didengki tetap menikmati nikmatnya. Obatnya: paksa lisan mendoakan dan memuji orang yang kita dengki.',
      'Hadirin, lima pembahasan tadi dapat kita ingat dalam lima kalimat. Jaga hati, karena ia raja. Latih akhlak, karena ia bisa diubah. Kendalikan perut dan pandangan. Timbang ucapan. Redam marah sebelum menjadi dendam dan dengki.',
      'Pilih satu saja untuk diperbaiki pekan ini. Satu yang dikerjakan terus-menerus lebih berarti daripada lima yang hanya diniatkan.',
      'Mari kita berdoa.',
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ مُنْكَرَاتِ الْأَخْلَاقِ وَالْأَعْمَالِ وَالْأَهْوَاءِ',
      '“Ya Allah, aku berlindung kepada-Mu dari akhlak, amal, dan hawa nafsu yang buruk.” (HR. At-Tirmidzi)',
      'رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِلَّذِينَ آمَنُوا',
      '“Ya Tuhan kami, ampunilah kami dan saudara-saudara kami yang telah beriman lebih dahulu, dan jangan Engkau biarkan ada dengki dalam hati kami terhadap orang-orang beriman.” (QS. Al-Hasyr: 10)',
      'وَالسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
    ],
    spokenParagraphs: [
      'Marah, dendam, dan dengki.',
      'Pembahasan kelima tentang tiga penyakit yang saling melahirkan: al-ghaḍab, الْغَضَبُ, al-ḥiqd, الْحِقْدُ, dan al-ḥasad, الْحَسَدُ.',
      'Seseorang meminta wasiat kepada Rasulullah shallallahu alaihi wasallam. Beliau menjawab berulang kali:',
      'لَا تَغْضَبْ',
      '“Jangan marah.” Hadits Riwayat Bukhari.',
      'Marah tidak harus dimatikan. Kita perlu marah yang terkendali untuk membela kehormatan dan kebenaran. Yang tercela adalah marah yang menguasai akal. Obatnya: ingat pahala menahan marah, ucapkan ta‘awwudz, التَّعَوُّذُ, diam, duduk bila sedang berdiri, berbaring bila masih marah, dan berwudu. Allah memuji orang bertakwa:',
      'وَالْكَاظِمِينَ الْغَيْظَ وَالْعَافِينَ عَنِ النَّاسِ',
      '“Dan orang-orang yang menahan amarahnya dan memaafkan kesalahan orang lain.” Surah Ali Imran ayat 134.',
      'Marah yang dipendam karena tidak terlampiaskan berubah menjadi ḥiqd, dendam. Orang pendendam senang melihat lawannya susah, enggan menyapa, dan mencari celah membalas. Obatnya ‘afw, الْعَفْوُ, memaafkan, dan rifq, الرِّفْقُ, kelembutan.',
      'Dari dendam lahir ḥasad: tidak senang atas nikmat orang lain dan ingin nikmat itu hilang. Rasulullah shallallahu alaihi wasallam mengingatkan bahwa hasad memakan kebaikan seperti api memakan kayu bakar. Hadits Riwayat Abu Dawud. Berbeda dengan ghibṭah, الْغِبْطَةُ, ingin memiliki nikmat serupa tanpa berharap nikmat orang lain hilang.',
      'Orang yang dengki sebenarnya sedang memprotes pembagian Allah. Yang tersiksa dirinya sendiri, sementara orang yang didengki tetap menikmati nikmatnya. Obatnya: paksa lisan mendoakan dan memuji orang yang kita dengki.',
      'Hadirin, lima pembahasan tadi dapat kita ingat dalam lima kalimat. Jaga hati, karena ia raja. Latih akhlak, karena ia bisa diubah. Kendalikan perut dan pandangan. Timbang ucapan. Redam marah sebelum menjadi dendam dan dengki.',
      'Pilih satu saja untuk diperbaiki pekan ini. Satu yang dikerjakan terus-menerus lebih berarti daripada lima yang hanya diniatkan.',
      'Mari kita berdoa.',
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ مُنْكَرَاتِ الْأَخْلَاقِ وَالْأَعْمَالِ وَالْأَهْوَاءِ',
      '“Ya Allah, aku berlindung kepada-Mu dari akhlak, amal, dan hawa nafsu yang buruk.” Hadits Riwayat At-Tirmidzi.',
      'رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِلَّذِينَ آمَنُوا',
      '“Ya Tuhan kami, ampunilah kami dan saudara-saudara kami yang telah beriman lebih dahulu, dan jangan Engkau biarkan ada dengki dalam hati kami terhadap orang-orang beriman.” Surah Al-Hasyr ayat 10.',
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
    const pcm = await synthesizeText(spokenText, `Jilid5_Part${part.numberLabel}`);

    const wavPath = path.join(CACHE_DIR, `j5_part_${part.numberLabel}.wav`);
    const mp3Name = `jilid-5-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'jilid_5_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'jilid-5-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== JILID 5 MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/jilid5EmbeddedData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const JILID_5_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH_J5}';
export const JILID_5_MASTER_MP3_URL = '/assets/audio/jilid-5-lengkap.mp3';
export const JILID_5_MASTER_DURATION_SEC = ${masterDurSec};
export const JILID_5_MASTER_SIZE_BYTES = ${masterStat.size};

export const JILID_5_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const JILID_5_EMBEDDED_VOLUME: VolumeRecord = {
  id: 5,
  category: 'volume',
  topicTag: null,
  hasArabic: true,
  title: 'Menjaga Hati',
  subtitle: 'Ringkasan Ihya’ ‘Ulumiddin Jilid 5 karya Imam al-Ghazali',
  pdfName: 'Bab_5_Menjaga_Hati.pdf',
  pdfUrl: JILID_5_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 5,
  embeddedMasterMp3Url: JILID_5_MASTER_MP3_URL,
  embeddedMasterDurationSec: JILID_5_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: JILID_5_MASTER_SIZE_BYTES,
  chapters: JILID_5_EMBEDDED_CHAPTERS,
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
