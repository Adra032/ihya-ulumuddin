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

// Exact same voice settings as Jilid 7 (scripts/generate_jilid7.ts)
const MODEL = process.env.TTS_MODEL || 'gemini-3.8-flash-lite-tts';
const VOICE = 'Charon';
const STYLE_PROMPT =
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk membaca materi keislaman. Apabila menemukan tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, beri jeda sekitar 550 ms di setiap paragraf baru untuk ruang bernapas dan perenungan, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);
const INTER_PART_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 22000;

const CACHE_DIR = '/tmp/pilihan_bersuci_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/2c_Narasi_20_Menit_Intisari_Rahasia_Bersuci_a4fc14bc.pdf';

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
    title: 'Pembuka, Empat Tingkatan Bersuci, dan Belajar dari Sahabat',
    displayParagraphs: [
      'Narasi 20 Menit: Intisari Rahasia Bersuci',
      'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali.',
      '1. Pembuka',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Setiap hari kita berurusan dengan air. Bangun tidur, ke kamar mandi, berwudhu, mandi. Saking seringnya, kita melakukannya tanpa berpikir. Tangan bergerak sendiri, air mengalir, selesai. Lalu pertanyaannya: apa yang sebenarnya menjadi bersih?',
      'Imam al-Ghazali memberi judul pembahasan ini asrar ath-thaharah (أَسْرَارُ الطَّهَارَةِ), rahasia bersuci. Thaharah (طَهَارَة) secara bahasa berarti bersih. Dalam fikih, ia berarti menghilangkan hadas dan najis yang menghalangi sahnya ibadah. Al-Ghazali mengajarkan keduanya, hukum lahirnya dan makna batinnya.',
      'Allah berfirman dalam surah At-Taubah ayat 108 bahwa Dia menyukai orang-orang yang bersih. Surah Al-Maidah ayat 6 menegaskan bahwa Allah tidak ingin menyulitkan kita, tetapi ingin membersihkan kita. Perhatikan dua hal itu: bersih, dan tidak dipersulit. Itulah napas seluruh pembahasan malam ini.',
      '2. Empat tingkatan bersuci',
      'Nabi bersabda, ath-thuhuru syathrul iman (الطُّهُورُ شَطْرُ الْإِيمَانِ), bersuci adalah separuh iman. Al-Ghazali bertanya: kalau bersuci hanya urusan menyiram air, sementara batin dibiarkan kotor, pantaskah ia disebut separuh iman? Jelas tidak sesederhana itu.',
      'Ada empat tingkatan.',
      'Pertama, menyucikan badan dari hadas, najis, dan kotoran. Ini pintu masuknya.',
      'Kedua, menyucikan jawarih (جَوَارِح), anggota badan, dari dosa. Mata dari yang haram, lisan dari dusta, tangan dari mengambil yang bukan hak.',
      'Ketiga, menyucikan qalb (قَلْب), hati, dari akhlak tercela: kibr (كِبْر) atau sombong, ‘ujub (عُجْب) atau bangga diri, riya’ (رِيَاء) atau pamer, dan nifaq (نِفَاق) atau kemunafikan.',
      'Keempat, menyucikan sirr (سِرّ), batin yang terdalam, dari segala selain Allah. Ini derajat para nabi dan shiddiqin (صِدِّيقِين).',
      'Tingkatan ini seperti tangga. Kita tidak bisa melompat. Hati sulit dihiasi akhlak mulia jika anggota badan masih sibuk bermaksiat. Sebaliknya, jangan berhenti di anak tangga pertama. Al-Ghazali mengumpamakannya seperti orang yang hanya mendapatkan sabut luar kelapa, padahal yang dicari ada di dalamnya.',
      'Dua sisi selalu berjalan bersama: takhliyah (تَخْلِيَة), mengosongkan diri dari yang buruk, dan tahliyah (تَحْلِيَة), menghiasinya dengan yang baik. Membuang dengki belum cukup, isilah dengan doa untuk orang yang kita dengki. Menahan lisan belum cukup, isilah dengan ucapan yang menenangkan.',
      'Coba ukur diri dengan jujur. Di tingkat mana kita sekarang? Badan mungkin sudah rutin dibersihkan. Tetapi apakah mata kita sudah dijaga ketika sendirian memegang ponsel? Apakah jari kita bersih dari menyebarkan kabar yang belum pasti? Apakah hati kita lapang ketika tetangga mendapat rezeki? Tidak perlu menjawab keras-keras. Cukup akui di dalam hati, sebab pengakuan adalah awal pembersihan.',
      '3. Belajar dari para sahabat',
      'Al-Ghazali lalu mengajak kita melihat generasi salaf (سَلَف). Mereka hidup sangat sederhana. Masjid mereka berlantai tanah. Alas mereka bersahaja. Mereka tidak meributkan hal yang jauh dari yakin sebagai najis. Tetapi soal hati, mereka sangat teliti.',
      'Kita kadang terbalik. Pakaian harus licin, wangi, dan bermerek, tetapi hati kusut. Orang sederhana yang bajunya lusuh kita pandang sebelah mata, padahal boleh jadi batinnya jauh lebih bersih.',
      'Ini bukan ajakan untuk jorok. Sebentar lagi kita akan lihat betapa rincinya kitab ini mengurus gigi, kuku, dan rambut. Yang dikritik adalah berlebihan, dan merasa sudah suci hanya karena tampak rapi.',
      '‘Umar bin al-Khaththab diriwayatkan menuturkan bahwa di masa Nabi mereka tidak mengenal kain lap makan. Sesudah menyantap makanan berminyak, mereka mengusapkan tangan ke kaki. Kita tidak diminta meniru keterbatasan itu. Pelajarannya ada pada ukuran perhatian. Tenaga terbaik mereka habiskan untuk membenahi iman dan akhlak. Maka tanyakan pada diri: berapa lama kita di depan cermin, dan berapa lama kita memeriksa niat?',
    ],
    spokenParagraphs: [
      'Jilid 2 Bagian Pertama: Rahasia Bersuci.',
      'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali.',
      'Pembuka.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Setiap hari kita berurusan dengan air. Bangun tidur, ke kamar mandi, berwudhu, mandi. Saking seringnya, kita melakukannya tanpa berpikir. Tangan bergerak sendiri, air mengalir, selesai. Lalu pertanyaannya: apa yang sebenarnya menjadi bersih?',
      'Imam al-Ghazali memberi judul pembahasan ini asrar ath-thaharah, rahasia bersuci. Thaharah secara bahasa berarti bersih. Dalam fikih, ia berarti menghilangkan hadas dan najis yang menghalangi sahnya ibadah. Al-Ghazali mengajarkan keduanya, hukum lahirnya dan makna batinnya.',
      'Allah berfirman dalam surah At-Taubah ayat 108 bahwa Dia menyukai orang-orang yang bersih. Surah Al-Maidah ayat 6 menegaskan bahwa Allah tidak ingin menyulitkan kita, tetapi ingin membersihkan kita. Perhatikan dua hal itu: bersih, dan tidak dipersulit. Itulah napas seluruh pembahasan malam ini.',
      'Empat tingkatan bersuci.',
      'Nabi bersabda, ath-thuhuru syathrul iman, bersuci adalah separuh iman. Al-Ghazali bertanya: kalau bersuci hanya urusan menyiram air, sementara batin dibiarkan kotor, pantaskah ia disebut separuh iman? Jelas tidak sesederhana itu.',
      'Ada empat tingkatan.',
      'Pertama, menyucikan badan dari hadas, najis, dan kotoran. Ini pintu masuknya.',
      'Kedua, menyucikan jawarih, anggota badan, dari dosa. Mata dari yang haram, lisan dari dusta, tangan dari mengambil yang bukan hak.',
      'Ketiga, menyucikan qalb, hati, dari akhlak tercela: kibr atau sombong, ‘ujub atau bangga diri, riya’ atau pamer, dan nifaq atau kemunafikan.',
      'Keempat, menyucikan sirr, batin yang terdalam, dari segala selain Allah. Ini derajat para nabi dan shiddiqin.',
      'Tingkatan ini seperti tangga. Kita tidak bisa melompat. Hati sulit dihiasi akhlak mulia jika anggota badan masih sibuk bermaksiat. Sebaliknya, jangan berhenti di anak tangga pertama. Al-Ghazali mengumpamakannya seperti orang yang hanya mendapatkan sabut luar kelapa, padahal yang dicari ada di dalamnya.',
      'Dua sisi selalu berjalan bersama: takhliyah, mengosongkan diri dari yang buruk, dan tahliyah, menghiasinya dengan yang baik. Membuang dengki belum cukup, isilah dengan doa untuk orang yang kita dengki. Menahan lisan belum cukup, isilah dengan ucapan yang menenangkan.',
      'Coba ukur diri dengan jujur. Di tingkat mana kita sekarang? Badan mungkin sudah rutin dibersihkan. Tetapi apakah mata kita sudah dijaga ketika sendirian memegang ponsel? Apakah jari kita bersih dari menyebarkan kabar yang belum pasti? Apakah hati kita lapang ketika tetangga mendapat rezeki? Tidak perlu menjawab keras-keras. Cukup akui di dalam hati, sebab pengakuan adalah awal pembersihan.',
      'Belajar dari para sahabat.',
      'Al-Ghazali lalu mengajak kita melihat generasi salaf. Mereka hidup sangat sederhana. Masjid mereka berlantai tanah. Alas mereka bersahaja. Mereka tidak meributkan hal yang jauh dari yakin sebagai najis. Tetapi soal hati, mereka sangat teliti.',
      'Kita kadang terbalik. Pakaian harus licin, wangi, dan bermerek, tetapi hati kusut. Orang sederhana yang bajunya lusuh kita pandang sebelah mata, padahal boleh jadi batinnya jauh lebih bersih.',
      'Ini bukan ajakan untuk jorok. Sebentar lagi kita akan lihat betapa rincinya kitab ini mengurus gigi, kuku, dan rambut. Yang dikritik adalah berlebihan, dan merasa sudah suci hanya karena tampak rapi.',
      '‘Umar bin al-Khaththab diriwayatkan menuturkan bahwa di masa Nabi mereka tidak mengenal kain lap makan. Sesudah menyantap makanan berminyak, mereka mengusapkan tangan ke kaki. Kita tidak diminta meniru keterbatasan itu. Pelajarannya ada pada ukuran perhatian. Tenaga terbaik mereka habiskan untuk membenahi iman dan akhlak. Maka tanyakan pada diri: berapa lama kita di depan cermin, dan berapa lama kita memeriksa niat?',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Bersuci dari Najis, Adab Buang Hajat, Siwak, dan Wudhu',
    displayParagraphs: [
      '4. Bersuci dari najis',
      'Sekarang hukum lahirnya. Pertama, najasah (نَجَاسَة), najis: apa yang harus dihilangkan, dengan apa, dan bagaimana.',
      'Di antara yang najis adalah darah, nanah, air kencing, kotoran, dan maitah (مَيْتَة) atau bangkai, dengan pengecualian seperti bangkai manusia, ikan, dan belalang.',
      'Alat utamanya air yang thahir muthahhir (طَاهِر مُطَهِّر), suci dan menyucikan. Air menjadi najis bila berubah warna, rasa, atau baunya karena najis. Dalam mazhab Syafi’i yang diikuti al-Ghazali di sini, ada ukuran qullatain (قُلَّتَيْن), dua kulah. Air yang kurang dari itu menjadi najis bila terkena najis, meski tidak berubah.',
      'Cara membersihkannya melihat jenisnya. Najasah hukmiyyah (نَجَاسَة حُكْمِيَّة), yang tidak tampak wujud dan sifatnya, cukup dialiri air. Najasah ‘ainiyyah (نَجَاسَة عَيْنِيَّة), yang tampak, harus dihilangkan dulu wujudnya, lalu diusahakan hilang rasa, warna, dan baunya. Jika sudah sungguh-sungguh digosok tetapi bekas warna atau bau sulit hilang, ada keringanan.',
      'Ada pula najis yang ma’fu (مَعْفُوّ), dimaafkan, karena sulit dihindari dan jumlahnya sedikit, misalnya lumpur jalanan atau darah nyamuk dan bisul. Lihatlah, syariat ini teliti, tetapi tidak menyiksa. Jangan sampai kehati-hatian berubah menjadi waswas (وَسْوَاس), keraguan yang tidak ada ujungnya.',
      '5. Adab buang hajat',
      'Bahkan urusan ke kamar kecil pun punya adab. Menjauh dari pandangan orang. Tidak membuka aurat sebelum waktunya. Di tempat terbuka, tidak menghadap atau membelakangi kiblat. Tidak buang air di air yang tergenang, di bawah pohon yang berbuah, di lubang hewan, atau di tempat orang berkumpul. Menjaga agar percikan tidak mengenai diri.',
      'Perhatikan benang merahnya: jangan mengganggu manusia, jangan menyakiti makhluk, jangan mengotori yang dipakai bersama. Ini adab lingkungan, diajarkan jauh sebelum kita mengenal istilahnya.',
      'Masuklah dengan kaki kiri sambil berlindung kepada Allah: Allahumma inni a’udzu bika minal khubutsi wal khaba’its (اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ). Keluarlah dengan kaki kanan, mengucap ghufranak (غُفْرَانَكَ), aku memohon ampunan-Mu, dan bersyukur karena gangguan telah dikeluarkan dari tubuh kita.',
      'Lalu istinja’ (اِسْتِنْجَاء), membersihkan diri, dengan tangan kiri. Bisa dengan air. Bisa dengan batu atau benda sejenis yang bersih, minimal tiga usapan, disebut istijmar (اِسْتِجْمَار). Yang paling utama menggabungkan keduanya. Allah memuji penduduk Quba karena kesungguhan mereka dalam bersuci.',
      'Kitab ini juga mengingatkan agar tidak tergesa. Tuntaskan sisa air kencing, lalu bersihkan sampai yakin. Banyak orang rajin beribadah tetapi ceroboh di sini, sehingga pakaiannya terkena percikan tanpa disadari. Sebaliknya, ada yang berulang-ulang membasuh sampai tersiksa oleh keraguan. Jalan yang benar ada di tengah: teliti satu kali dengan baik, lalu tenang.',
      '6. Siwak dan wudhu',
      'Sebelum wudhu, ada siwak (سِوَاك). Nabi bersabda, seandainya tidak memberatkan umatku, niscaya aku perintahkan mereka bersiwak setiap hendak shalat. Siwak membersihkan mulut dan mendatangkan keridhaan Allah. Mulut ini akan membaca firman-Nya, maka bersihkanlah. Sikat gigi dengan niat yang baik pun sejalan dengan semangat ini.',
      'Kemudian wudhu’ (وُضُوء). Dalam mazhab Syafi’i, rukunnya enam: niat, membasuh wajah, membasuh kedua tangan sampai siku, mengusap sebagian kepala, membasuh kaki sampai mata kaki, dan tartib (تَرْتِيب) atau berurutan.',
      'Sunnahnya menyempurnakan. Mulailah dengan basmalah (بَسْمَلَة). Basuh telapak tangan. Berkumur, madhmadshah (مَضْمَضَة). Hirup air ke hidung, istinsyaq (اِسْتِنْشَاق), lalu keluarkan. Basuh wajah dan sela-sela jenggot. Dahulukan anggota kanan. Usap kepala dan telinga. Masing-masing umumnya tiga kali.',
      'Al-Ghazali mencantumkan doa untuk tiap anggota. Para ulama hadis menjelaskan bahwa doa-doa itu tidak berasal dari riwayat yang sahih, tetapi maknanya bisa kita renungkan. Saat membasuh wajah, ingatlah hari ketika wajah-wajah menjadi putih berseri. Saat membasuh tangan, ingatlah catatan amal yang diharapkan diterima dengan tangan kanan. Saat membasuh kaki, mohonlah keteguhan di hari ketika banyak kaki tergelincir.',
      'Selesai wudhu, bacalah: asyhadu an la ilaha illallah wahdahu la syarika lah, wa asyhadu anna Muhammadan ‘abduhu wa rasuluh (أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ). Dijanjikan bagi yang menyempurnakan wudhu lalu membacanya, delapan pintu surga dibukakan.',
      'Nabi juga menjelaskan bahwa ketika seorang hamba berwudhu, dosa-dosanya berguguran bersama air, dari mulut, hidung, wajah, tangan, kepala, hingga kaki. Umatnya kelak dikenali dengan cahaya pada bekas wudhu, ghurrah (غُرَّة) dan tahjil (تَحْجِيل). Maka jangan berwudhu dengan tergesa dan hati kosong.',
      'Ada pula keutamaan menyempurnakan wudhu di saat berat, isbaghul wudhu’ (إِسْبَاغُ الْوُضُوءِ). Air dingin di waktu Subuh, badan masih ingin berbaring, tetapi kita tetap membasuh dengan sempurna. Lalu melangkah ke masjid dan menunggu shalat berikutnya. Amal-amal seperti itu menghapus dosa dan mengangkat derajat. Memperbarui wudhu ketika masih suci pun dipandang sebagai kebaikan. Seorang mukmin senang berada dalam keadaan bersih, karena ia tidak tahu kapan akan dipanggil.',
      'Satu peringatan tegas: jangan israf (إِسْرَاف), berlebihan. Membasuh lebih dari tiga kali dan memboroskan air itu tercela. Al-Ghazali menyebut ‘Umar berwudhu dengan bejana kecil. Di masa ketika air bersih makin berharga, kecilkan keran. Itu ibadah juga.',
    ],
    spokenParagraphs: [
      'Bersuci dari najis.',
      'Sekarang hukum lahirnya. Pertama, najasah, najis: apa yang harus dihilangkan, dengan apa, dan bagaimana.',
      'Di antara yang najis adalah darah, nanah, air kencing, kotoran, dan maitah atau bangkai, dengan pengecualian seperti bangkai manusia, ikan, dan belalang.',
      'Alat utamanya air yang thahir muthahhir, suci dan menyucikan. Air menjadi najis bila berubah warna, rasa, atau baunya karena najis. Dalam mazhab Syafi’i yang diikuti al-Ghazali di sini, ada ukuran qullatain, dua kulah. Air yang kurang dari itu menjadi najis bila terkena najis, meski tidak berubah.',
      'Cara membersihkannya melihat jenisnya. Najasah hukmiyyah, yang tidak tampak wujud dan sifatnya, cukup dialiri air. Najasah ‘ainiyyah, yang tampak, harus dihilangkan dulu wujudnya, lalu diusahakan hilang rasa, warna, dan baunya. Jika sudah sungguh-sungguh digosok tetapi bekas warna atau bau sulit hilang, ada keringanan.',
      'Ada pula najis yang ma’fu, dimaafkan, karena sulit dihindari dan jumlahnya sedikit, misalnya lumpur jalanan atau darah nyamuk dan bisul. Lihatlah, syariat ini teliti, tetapi tidak menyiksa. Jangan sampai kehati-hatian berubah menjadi waswas, keraguan yang tidak ada ujungnya.',
      'Adab buang hajat.',
      'Bahkan urusan ke kamar kecil pun punya adab. Menjauh dari pandangan orang. Tidak membuka aurat sebelum waktunya. Di tempat terbuka, tidak menghadap atau membelakangi kiblat. Tidak buang air di air yang tergenang, di bawah pohon yang berbuah, di lubang hewan, atau di tempat orang berkumpul. Menjaga agar percikan tidak mengenai diri.',
      'Perhatikan benang merahnya: jangan mengganggu manusia, jangan menyakiti makhluk, jangan mengotori yang dipakai bersama. Ini adab lingkungan, diajarkan jauh sebelum kita mengenal istilahnya.',
      'Masuklah dengan kaki kiri sambil berlindung kepada Allah: Allahumma inni a’udzu bika minal khubutsi wal khaba’its. Keluarlah dengan kaki kanan, mengucap ghufranak, aku memohon ampunan-Mu, dan bersyukur karena gangguan telah dikeluarkan dari tubuh kita.',
      'Lalu istinja’, membersihkan diri, dengan tangan kiri. Bisa dengan air. Bisa dengan batu atau benda sejenis yang bersih, minimal tiga usapan, disebut istijmar. Yang paling utama menggabungkan keduanya. Allah memuji penduduk Quba karena kesungguhan mereka dalam bersuci.',
      'Kitab ini juga mengingatkan agar tidak tergesa. Tuntaskan sisa air kencing, lalu bersihkan sampai yakin. Banyak orang rajin beribadah tetapi ceroboh di sini, sehingga pakaiannya terkena percikan tanpa disadari. Sebaliknya, ada yang berulang-ulang membasuh sampai tersiksa oleh keraguan. Jalan yang benar ada di tengah: teliti satu kali dengan baik, lalu tenang.',
      'Siwak dan wudhu.',
      'Sebelum wudhu, ada siwak. Nabi bersabda, seandainya tidak memberatkan umatku, niscaya aku perintahkan mereka bersiwak setiap hendak shalat. Siwak membersihkan mulut dan mendatangkan keridhaan Allah. Mulut ini akan membaca firman-Nya, maka bersihkanlah. Sikat gigi dengan niat yang baik pun sejalan dengan semangat ini.',
      'Kemudian wudhu’. Dalam mazhab Syafi’i, rukunnya enam: niat, membasuh wajah, membasuh kedua tangan sampai siku, mengusap sebagian kepala, membasuh kaki sampai mata kaki, dan tartib atau berurutan.',
      'Sunnahnya menyempurnakan. Mulailah dengan basmalah. Basuh telapak tangan. Berkumur, madhmadshah. Hirup air ke hidung, istinsyaq, lalu keluarkan. Basuh wajah dan sela-sela jenggot. Dahulukan anggota kanan. Usap kepala dan telinga. Masing-masing umumnya tiga kali.',
      'Al-Ghazali mencantumkan doa untuk tiap anggota. Para ulama hadis menjelaskan bahwa doa-doa itu tidak berasal dari riwayat yang sahih, tetapi maknanya bisa kita renungkan. Saat membasuh wajah, ingatlah hari ketika wajah-wajah menjadi putih berseri. Saat membasuh tangan, ingatlah catatan amal yang diharapkan diterima dengan tangan kanan. Saat membasuh kaki, mohonlah keteguhan di hari ketika banyak kaki tergelincir.',
      'Selesai wudhu, bacalah: asyhadu an la ilaha illallah wahdahu la syarika lah, wa asyhadu anna Muhammadan ‘abduhu wa rasuluh. Dijanjikan bagi yang menyempurnakan wudhu lalu membacanya, delapan pintu surga dibukakan.',
      'Nabi juga menjelaskan bahwa ketika seorang hamba berwudhu, dosa-dosanya berguguran bersama air, dari mulut, hidung, wajah, tangan, kepala, hingga kaki. Umatnya kelak dikenali dengan cahaya pada bekas wudhu, ghurrah dan tahjil. Maka jangan berwudhu dengan tergesa dan hati kosong.',
      'Ada pula keutamaan menyempurnakan wudhu di saat berat, isbaghul wudhu’. Air dingin di waktu Subuh, badan masih ingin berbaring, tetapi kita tetap membasuh dengan sempurna. Lalu melangkah ke masjid dan menunggu shalat berikutnya. Amal-amal seperti itu menghapus dosa dan mengangkat derajat. Memperbarui wudhu ketika masih suci pun dipandang sebagai kebaikan. Seorang mukmin senang berada dalam keadaan bersih, karena ia tidak tahu kapan akan dipanggil.',
      'Satu peringatan tegas: jangan israf, berlebihan. Membasuh lebih dari tiga kali dan memboroskan air itu tercela. Al-Ghazali menyebut ‘Umar berwudhu dengan bejana kecil. Di masa ketika air bersih makin berharga, kecilkan keran. Itu ibadah juga.',
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Mandi, Tayamum, Merawat Tubuh, Batin, dan Penutup',
    displayParagraphs: [
      '7. Mandi dan tayamum',
      'Ghusl (غُسْل), mandi wajib, menghilangkan hadas besar. Sebabnya antara lain keluar mani, bertemunya dua kemaluan, selesai haid, dan selesai nifas. Keadaan sebelum mandi itu disebut janabah (جَنَابَة) untuk dua sebab yang pertama.',
      'Caranya: niat, hilangkan kotoran, berwudhu, siram bagian kanan lalu kiri, kemudian ratakan air ke seluruh tubuh, termasuk pangkal rambut dan lipatan. Ada pula mandi sunnah, seperti pada hari Jumat, dua hari raya, dan ketika ihram.',
      'Lalu bagaimana jika tidak ada air, atau air membahayakan karena sakit atau luka? Ada tayammum (تَيَمُّم), dengan debu yang suci. Niat, tepukkan tangan untuk mengusap wajah, lalu tepukan kedua untuk kedua tangan sampai siku. Dalam mazhab Syafi’i, satu tayamum untuk satu shalat fardhu.',
      'Renungkan ini. Air tidak ada, ibadah tidak gugur. Sakit, ada jalan. Inilah rukhshah (رُخْصَة), keringanan. Allah ingin kita tetap datang kepada-Nya, dalam keadaan apa pun yang kita mampu.',
      'Maka jangan meninggalkan shalat hanya karena sedang di perjalanan, di rumah sakit, atau kesulitan air. Pelajari caranya sebelum keadaan itu datang. Bila ragu apakah sakit kita membolehkan tayamum, tanyakan kepada dokter tentang bahaya air bagi luka, dan kepada ustadz tentang tata caranya. Ilmu membuat ibadah menjadi tenang.',
      '8. Merawat tubuh',
      'Bagian ketiga adalah membersihkan kotoran dan hal yang tumbuh di badan. Rambut dicuci, disisir, dan diminyaki. Nabi menegur orang yang datang dengan rambut dan jenggot acak-acakan. Telinga dan hidung dibersihkan dengan lembut. Gigi dan lidah dirawat. Sela jari dan bawah kuku dicuci. Badan dimandikan dari keringat dan daki.',
      'Ada pula yang disebut sunanul fithrah (سُنَنُ الْفِطْرَة), tuntunan sesuai fitrah: merapikan kumis, memotong kuku, membersihkan bulu ketiak dan bulu kemaluan, serta khitan (خِتَان) bagi laki-laki. Jangan dibiarkan lebih dari empat puluh hari.',
      'Tentang jenggot, pesannya adalah dirawat dan sederhana. Yang menarik, al-Ghazali menyorot niat di balik penampilan. Merapikan jenggot untuk pamer itu tercela. Membiarkannya kusut agar disangka zuhud (زُهْد) juga tercela. Uban dipandang sebagai cahaya bagi orang beriman, tidak perlu dicabut.',
      'Perhatikan, penyakit hati bisa menumpang bahkan pada sisir dan pakaian. Orang yang rapi bisa riya’. Orang yang sengaja tampak kumal pun bisa riya’. Jadi periksalah niat. Rapilah karena Allah menyukainya, dan agar orang di dekat kita merasa nyaman.',
      '9. Membersihkan yang tidak terlihat',
      'Kita kembali ke inti. Kalau baju kena najis, kita langsung mencucinya. Kalau hati kena dengki, berapa lama kita biarkan?',
      'Air membersihkan kulit. Untuk hati, pembersihnya taubat (تَوْبَة), istighfar (اِسْتِغْفَار), dan dzikir (ذِكْر). Taubat yang jujur berarti menyesal, berhenti, bertekad tidak mengulang, dan mengembalikan hak orang. Utang dibayar, maaf diminta.',
      'Obati penyakit hati dengan lawannya. Kalau sombong, biasakan mendahului salam dan mau melayani. Kalau kikir, paksa tangan memberi. Kalau suka pamer, simpan satu amal yang hanya diketahui Allah. Kalau dengki, doakan kebaikan bagi orang itu. Mula-mula terasa berat, seperti menggosok noda lama. Tetapi noda yang digosok terus-menerus akan memudar.',
      'Maka setiap berwudhu, jadikan ia pengingat. Tangan ini hari ini menyentuh apa? Mulut ini berkata apa? Kaki ini melangkah ke mana?',
      '10. Penutup',
      'Rahasia bersuci dapat diringkas begini. Bersihkan badan sesuai tuntunan. Jaga anggota dari dosa. Obati hati. Dan arahkan batin hanya kepada Allah.',
      'Malam ini, coba satu hal: berwudhulah dengan pelan, hemat air, tanpa bicara, dan sadari setiap basuhan. Lalu shalat dua rakaat dengan hati yang hadir.',
      'Semoga Allah menjadikan kita termasuk at-tawwabin (التَّوَّابِين), orang-orang yang bertaubat, dan al-mutathahhirin (الْمُتَطَهِّرِين), orang-orang yang menyucikan diri. Aamiin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Mandi dan tayamum.',
      'Ghusl, mandi wajib, menghilangkan hadas besar. Sebabnya antara lain keluar mani, bertemunya dua kemaluan, selesai haid, dan selesai nifas. Keadaan sebelum mandi itu disebut janabah untuk dua sebab yang pertama.',
      'Caranya: niat, hilangkan kotoran, berwudhu, siram bagian kanan lalu kiri, kemudian ratakan air ke seluruh tubuh, termasuk pangkal rambut dan lipatan. Ada pula mandi sunnah, seperti pada hari Jumat, dua hari raya, dan ketika ihram.',
      'Lalu bagaimana jika tidak ada air, atau air membahayakan karena sakit atau luka? Ada tayammum, dengan debu yang suci. Niat, tepukkan tangan untuk mengusap wajah, lalu tepukan kedua untuk kedua tangan sampai siku. Dalam mazhab Syafi’i, satu tayamum untuk satu shalat fardhu.',
      'Renungkan ini. Air tidak ada, ibadah tidak gugur. Sakit, ada jalan. Inilah rukhshah, keringanan. Allah ingin kita tetap datang kepada-Nya, dalam keadaan apa pun yang kita mampu.',
      'Maka jangan meninggalkan shalat hanya karena sedang di perjalanan, di rumah sakit, atau kesulitan air. Pelajari caranya sebelum keadaan itu datang. Bila ragu apakah sakit kita membolehkan tayamum, tanyakan kepada dokter tentang bahaya air bagi luka, dan kepada ustadz tentang tata caranya. Ilmu membuat ibadah menjadi tenang.',
      'Merawat tubuh.',
      'Bagian ketiga adalah membersihkan kotoran dan hal yang tumbuh di badan. Rambut dicuci, disisir, dan diminyaki. Nabi menegur orang yang datang dengan rambut dan jenggot acak-acakan. Telinga dan hidung dibersihkan dengan lembut. Gigi dan lidah dirawat. Sela jari dan bawah kuku dicuci. Badan dimandikan dari keringat dan daki.',
      'Ada pula yang disebut sunanul fithrah, tuntunan sesuai fitrah: merapikan kumis, memotong kuku, membersihkan bulu ketiak dan bulu kemaluan, serta khitan bagi laki-laki. Jangan dibiarkan lebih dari empat puluh hari.',
      'Tentang jenggot, pesannya adalah dirawat dan sederhana. Yang menarik, al-Ghazali menyorot niat di balik penampilan. Merapikan jenggot untuk pamer itu tercela. Membiarkannya kusut agar disangka zuhud juga tercela. Uban dipandang sebagai cahaya bagi orang beriman, tidak perlu dicabut.',
      'Perhatikan, penyakit hati bisa menumpang bahkan pada sisir dan pakaian. Orang yang rapi bisa riya’. Orang yang sengaja tampak kumal pun bisa riya’. Jadi periksalah niat. Rapilah karena Allah menyukainya, dan agar orang di dekat kita merasa nyaman.',
      'Membersihkan yang tidak terlihat.',
      'Kita kembali ke inti. Kalau baju kena najis, kita langsung mencucinya. Kalau hati kena dengki, berapa lama kita biarkan?',
      'Air membersihkan kulit. Untuk hati, pembersihnya taubat, istighfar, dan dzikir. Taubat yang jujur berarti menyesal, berhenti, bertekad tidak mengulang, dan mengembalikan hak orang. Utang dibayar, maaf diminta.',
      'Obati penyakit hati dengan lawannya. Kalau sombong, biasakan mendahului salam dan mau melayani. Kalau kikir, paksa tangan memberi. Kalau suka pamer, simpan satu amal yang hanya diketahui Allah. Kalau dengki, doakan kebaikan bagi orang itu. Mula-mula terasa berat, seperti menggosok noda lama. Tetapi noda yang digosok terus-menerus akan memudar.',
      'Maka setiap berwudhu, jadikan ia pengingat. Tangan ini hari ini menyentuh apa? Mulut ini berkata apa? Kaki ini melangkah ke mana?',
      'Penutup.',
      'Rahasia bersuci dapat diringkas begini. Bersihkan badan sesuai tuntunan. Jaga anggota dari dosa. Obati hati. Dan arahkan batin hanya kepada Allah.',
      'Malam ini, coba satu hal: berwudhulah dengan pelan, hemat air, tanpa bicara, dan sadari setiap basuhan. Lalu shalat dua rakaat dengan hati yang hadir.',
      'Semoga Allah menjadikan kita termasuk at-tawwabin, orang-orang yang bertaubat, dan al-mutathahhirin, orang-orang yang menyucikan diri. Aamiin.',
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
    .update(`bersuci:${MODEL}:${VOICE}:${text}`)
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
  for (const part of PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Bersuci_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < PARTS.length; pIdx++) {
    const part = PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `bersuci_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-bersuci-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'bersuci_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-bersuci-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== RAHASIA BERSUCI MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/rahasiaBersuciData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const RAHASIA_BERSUCI_VOLUME_ID = 102;
export const RAHASIA_BERSUCI_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const RAHASIA_BERSUCI_MASTER_MP3_URL = '/assets/audio/pilihan-bersuci-lengkap.mp3';
export const RAHASIA_BERSUCI_MASTER_DURATION_SEC = ${masterDurSec};
export const RAHASIA_BERSUCI_MASTER_SIZE_BYTES = ${masterStat.size};

export const RAHASIA_BERSUCI_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const RAHASIA_BERSUCI_VOLUME: VolumeRecord = {
  id: RAHASIA_BERSUCI_VOLUME_ID,
  category: 'intisari-jilid',
  topicTag: 'Jilid 2',
  hasArabic: true,
  title: 'Jilid 2 Bagian Pertama: Rahasia Bersuci',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: '2c_Narasi_20_Menit_Intisari_Rahasia_Bersuci.pdf',
  pdfUrl: RAHASIA_BERSUCI_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 6,
  embeddedMasterMp3Url: RAHASIA_BERSUCI_MASTER_MP3_URL,
  embeddedMasterDurationSec: RAHASIA_BERSUCI_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: RAHASIA_BERSUCI_MASTER_SIZE_BYTES,
  chapters: RAHASIA_BERSUCI_EMBEDDED_CHAPTERS,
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
