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
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk pembacaan materi keislaman. Apabila menemui tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, serta jeda sekitar setengah detik (550 ms) di setiap pergantian paragraf baru, dan jeda sekitar 0,9 detik di setiap pergantian bab, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);
const INTER_PART_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 22000;

const CACHE_DIR = '/tmp/jilid3_lite_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH_J3 =
  '/assets/aistudio/Narasi_Akhlak_Keseharian_dengan_Teks_Arab__1__c9a02841.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  model?: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

const PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Pembuka, Hakikat Akhlak, dan Adab Makan',
    displayParagraphs: [
      'Akhlak Keseharian',
      'Bismillahirrahmanirrahim.',
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      'Coba ingat kembali apa saja yang Anda lakukan hari ini. Bangun tidur, makan, berangkat bekerja, membeli sesuatu, berbicara dengan pasangan, membalas pesan teman, lalu pulang. Kebanyakan dari kita menyebut semua itu urusan biasa. Urusan dunia. Sementara urusan akhirat, kita bayangkan ada di tempat lain: di atas sajadah, di dalam masjid, di bulan Ramadan.',
      'Lebih dari sembilan ratus tahun yang lalu, seorang ulama besar mengajak kita melihatnya dengan cara yang berbeda. Beliau adalah Abu Hamid Muhammad Al-Ghazali, yang digelari Hujjatul Islam. Karyanya, Ihya Ulumiddin, artinya menghidupkan kembali ilmu-ilmu agama. Judul itu sendiri sudah merupakan sebuah kegelisahan. Al-Ghazali melihat ilmu agama masih diajarkan, masih diperdebatkan, tetapi ruhnya seperti telah pergi. Maka beliau ingin menghidupkannya.',
      'إِحْيَاءُ عُلُومِ الدِّينِ • حُجَّةُ الْإِسْلَامِ',
      'Kitab Ihya disusun dalam empat bagian besar, yang disebut rubu, artinya seperempat. Pertama, rubu al-ibadat, tentang ibadah. Kedua, rubu al-adat, tentang kebiasaan sehari-hari. Ketiga, rubu al-muhlikat, tentang sifat-sifat yang membinasakan. Keempat, rubu al-munjiyat, tentang sifat-sifat yang menyelamatkan.',
      'رُبْعُ الْعِبَادَاتِ • رُبْعُ الْعَادَاتِ • رُبْعُ الْمُهْلِكَاتِ • رُبْعُ الْمُنْجِيَاتِ',
      'Dalam perjalanan kita kali ini, kita akan menyusuri wilayah yang kedua: al-adat, akhlak dalam keseharian. Pesan besarnya sederhana tetapi mengguncang. Kebiasaan bisa berubah menjadi ibadah. Kuncinya ada pada dua hal, yaitu niat dan adab.',
      'Mari kita mulai dengan dua istilah. Yang pertama, akhlak. Ia adalah bentuk jamak dari kata khuluq. Menurut Al-Ghazali, khuluq adalah haiah rasikhah fin nafs, yaitu keadaan yang tertanam kuat di dalam jiwa, yang darinya perbuatan lahir dengan mudah, tanpa perlu berpikir panjang. Artinya, orang yang dermawan bukanlah orang yang sekali memberi sambil berat hati. Orang dermawan adalah orang yang tangannya ringan memberi, karena jiwanya memang sudah demikian.',
      'هَيْئَةٌ رَاسِخَةٌ فِي النَّفْسِ',
      'Yang kedua, adab. Adab adalah tata cara yang indah dalam melakukan sesuatu. Kalau akhlak adalah akar yang tersembunyi di dalam batin, maka adab adalah daun dan buah yang tampak di luar. Keduanya saling menghidupi. Batin yang baik memancar menjadi adab. Dan adab yang dilatih terus-menerus, perlahan meresap menjadi akhlak.',
      'الْأَدَبُ',
      'Mungkin ada yang bertanya, bukankah watak manusia sudah bawaan, sehingga tidak bisa diubah? Al-Ghazali menjawab dengan tegas. Seandainya akhlak tidak bisa diubah, maka nasihat, pendidikan, dan anjuran kebaikan tidak ada gunanya. Hewan liar saja bisa dilatih menjadi jinak, apalagi manusia yang dikaruniai akal.',
      'Jalannya disebut mujahadah, bersungguh-sungguh melawan kecenderungan diri, dan riyadhah, latihan jiwa yang berulang-ulang. Orang yang ingin menjadi dermawan, mulailah memberi, walaupun terasa berat. Orang yang ingin menjadi rendah hati, biasakanlah mendahului memberi salam. Awalnya terasa dipaksakan. Lama-kelamaan menjadi ringan. Pada akhirnya, ia menjadi bagian dari diri kita.',
      'الْمُجَاهَدَةُ وَالرِّيَاضَةُ',
      'Itulah sebabnya keseharian begitu penting. Hidup kita yang biasa ini sesungguhnya adalah tempat latihan yang tidak pernah tutup.',
      'Teladan tertingginya adalah Rasulullah shallallahu alaihi wasallam. Allah berfirman dalam surah Al-Qalam, wa innaka laala khuluqin azhim. Dan sesungguhnya engkau benar-benar berada di atas akhlak yang agung. Ketika Sayyidah Aisyah radhiyallahu anha ditanya tentang akhlak beliau, jawabannya singkat: kana khuluquhul Quran. Akhlak beliau adalah Al-Quran. Dan Nabi sendiri bersabda, innama buitstu li utammima makarimal akhlaq. Sesungguhnya aku diutus untuk menyempurnakan kemuliaan akhlak.',
      'وَإِنَّكَ لَعَلَىٰ خُلُقٍ عَظِيمٍ',
      'كَانَ خُلُقُهُ الْقُرْآنَ',
      'إِنَّمَا بُعِثْتُ لِأُتَمِّمَ مَكَارِمَ الْأَخْلَاقِ',
      'Sekarang, mari kita masuk ke ruang yang paling akrab dengan kita: meja makan.',
      'Al-Ghazali membuka pembahasan kebiasaan dengan adabul akli, adab makan. Mengapa makan didahulukan? Karena tubuh adalah kendaraan. Tanpa tubuh yang sehat, ilmu sulit dicari dan amal sulit dikerjakan. Maka orang yang makan dengan niat menguatkan diri untuk taat, makannya bernilai ibadah.',
      'آدَابُ الْأَكْلِ',
      'Tetapi ada syaratnya. Sebelum bicara tentang cara makan, lihat dulu apa yang dimakan. Ia harus halal dan thayyib, halal zatnya, baik, dan diperoleh dengan cara yang benar. Allah memerintahkan para rasul, kulu minath thayyibati wamalu shaliha. Makanlah dari yang baik-baik, dan kerjakanlah amal saleh. Perhatikan urutannya. Makanan yang baik disebut lebih dahulu, baru amal saleh.',
      'كُلُوا مِنَ الطَّيِّبَاتِ وَاعْمَلُوا صَالِحًا',
      'Lalu adabnya. Mencuci tangan. Memulai dengan basmalah. Makan dengan tangan kanan. Mengambil yang terdekat. Tidak mencela makanan. Mengakhiri dengan hamdalah. Nabi pernah menasihati seorang anak kecil, ya ghulam, sammillah, wa kul bi yaminik, wa kul mimma yalik. Wahai anak muda, sebutlah nama Allah, makanlah dengan tangan kananmu, dan makanlah yang dekat denganmu.',
      'يَا غُلَامُ، سَمِّ اللَّهَ، وَكُلْ بِيَمِينِكَ، وَكُلْ مِمَّا يَلِيكَ',
      'Di atas semua itu ada satu adab yang paling berat: berhenti sebelum kenyang. Nabi mengingatkan bahwa tidak ada wadah yang diisi manusia, yang lebih buruk daripada perutnya. Bagi Al-Ghazali, perut yang tidak terkendali adalah pintu bagi syahwat-syahwat yang lain.',
      'مَا مَلَأَ آدَمِيٌّ وِعَاءً شَرًّا مِنْ بَطْنٍ',
      'Ada pula adab makan bersama. Mendahulukan yang lebih tua. Tidak berebut. Tidak membuat teman merasa sungkan. Dan bagi tuan rumah, ikramudh dhaif, memuliakan tamu, tanpa memaksakan diri dan tanpa pamer.',
      'إِكْرَامُ الضَّيْفِ',
      'Cobalah renungkan. Di zaman ketika makanan difoto sebelum didoakan, masihkah kita ingat siapa yang memberi rezeki itu?',
      'Bayangkan satu kali makan yang dijalani dengan adab itu. Sebelum suapan pertama, ada jeda untuk mengingat Allah. Di tengahnya, ada rasa syukur kepada petani yang menanam, pedagang yang menjual, dan tangan yang memasak. Di akhirnya, ada hamdalah yang sungguh-sungguh. Makanannya mungkin sama seperti kemarin. Tetapi orang yang memakannya sudah berbeda.',
    ],
    spokenParagraphs: [
      'Akhlak Keseharian.',
      'Bismillahirrahmanirrahim.',
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      'Coba ingat kembali apa saja yang Anda lakukan hari ini. Bangun tidur, makan, berangkat bekerja, membeli sesuatu, berbicara dengan pasangan, membalas pesan teman, lalu pulang. Kebanyakan dari kita menyebut semua itu urusan biasa. Urusan dunia. Sementara urusan akhirat, kita bayangkan ada di tempat lain: di atas sajadah, di dalam masjid, di bulan Ramadan.',
      'Lebih dari sembilan ratus tahun yang lalu, seorang ulama besar mengajak kita melihatnya dengan cara yang berbeda. Beliau adalah Abu Hamid Muhammad Al-Ghazali, yang digelari Hujjatul Islam. Karyanya, Ihya Ulumiddin, artinya menghidupkan kembali ilmu-ilmu agama. Judul itu sendiri sudah merupakan sebuah kegelisahan. Al-Ghazali melihat ilmu agama masih diajarkan, masih diperdebatkan, tetapi ruhnya seperti telah pergi. Maka beliau ingin menghidupkannya.',
      'إِحْيَاءُ عُلُومِ الدِّينِ، حُجَّةُ الْإِسْلَامِ',
      'Kitab Ihya disusun dalam empat bagian besar, yang disebut rubu, artinya seperempat. Pertama, rubu al-ibadat, tentang ibadah. Kedua, rubu al-adat, tentang kebiasaan sehari-hari. Ketiga, rubu al-muhlikat, tentang sifat-sifat yang membinasakan. Keempat, rubu al-munjiyat, tentang sifat-sifat yang menyelamatkan.',
      'رُبْعُ الْعِبَادَاتِ، رُبْعُ الْعَادَاتِ، رُبْعُ الْمُهْلِكَاتِ، رُبْعُ الْمُنْجِيَاتِ',
      'Dalam perjalanan kita kali ini, kita akan menyusuri wilayah yang kedua: al-adat, akhlak dalam keseharian. Pesan besarnya sederhana tetapi mengguncang. Kebiasaan bisa berubah menjadi ibadah. Kuncinya ada pada dua hal, yaitu niat dan adab.',
      'Mari kita mulai dengan dua istilah. Yang pertama, akhlak. Ia adalah bentuk jamak dari kata khuluq. Menurut Al-Ghazali, khuluq adalah haiah rasikhah fin nafs, yaitu keadaan yang tertanam kuat di dalam jiwa, yang darinya perbuatan lahir dengan mudah, tanpa perlu berpikir panjang. Artinya, orang yang dermawan bukanlah orang yang sekali memberi sambil berat hati. Orang dermawan adalah orang yang tangannya ringan memberi, karena jiwanya memang sudah demikian.',
      'هَيْئَةٌ رَاسِخَةٌ فِي النَّفْسِ',
      'Yang kedua, adab. Adab adalah tata cara yang indah dalam melakukan sesuatu. Kalau akhlak adalah akar yang tersembunyi di dalam batin, maka adab adalah daun dan buah yang tampak di luar. Keduanya saling menghidupi. Batin yang baik memancar menjadi adab. Dan adab yang dilatih terus-menerus, perlahan meresap menjadi akhlak.',
      'الْأَدَبُ',
      'Mungkin ada yang bertanya, bukankah watak manusia sudah bawaan, sehingga tidak bisa diubah? Al-Ghazali menjawab dengan tegas. Seandainya akhlak tidak bisa diubah, maka nasihat, pendidikan, dan anjuran kebaikan tidak ada gunanya. Hewan liar saja bisa dilatih menjadi jinak, apalagi manusia yang dikaruniai akal.',
      'Jalannya disebut mujahadah, bersungguh-sungguh melawan kecenderungan diri, dan riyadhah, latihan jiwa yang berulang-ulang. Orang yang ingin menjadi dermawan, mulailah memberi, walaupun terasa berat. Orang yang ingin menjadi rendah hati, biasakanlah mendahului memberi salam. Awalnya terasa dipaksakan. Lama-kelamaan menjadi ringan. Pada akhirnya, ia menjadi bagian dari diri kita.',
      'الْمُجَاهَدَةُ وَالرِّيَاضَةُ',
      'Itulah sebabnya keseharian begitu penting. Hidup kita yang biasa ini sesungguhnya adalah tempat latihan yang tidak pernah tutup.',
      'Teladan tertingginya adalah Rasulullah shallallahu alaihi wasallam. Allah berfirman dalam surah Al-Qalam, wa innaka laala khuluqin azhim. Dan sesungguhnya engkau benar-benar berada di atas akhlak yang agung. Ketika Sayyidah Aisyah radhiyallahu anha ditanya tentang akhlak beliau, jawabannya singkat: kana khuluquhul Quran. Akhlak beliau adalah Al-Quran. Dan Nabi sendiri bersabda, innama buitstu li utammima makarimal akhlaq. Sesungguhnya aku diutus untuk menyempurnakan kemuliaan akhlak.',
      'وَإِنَّكَ لَعَلَىٰ خُلُقٍ عَظِيمٍ',
      'كَانَ خُلُقُهُ الْقُرْآنَ',
      'إِنَّمَا بُعِثْتُ لِأُتَمِّمَ مَكَارِمَ الْأَخْلَاقِ',
      'Sekarang, mari kita masuk ke ruang yang paling akrab dengan kita: meja makan.',
      'Al-Ghazali membuka pembahasan kebiasaan dengan adabul akli, adab makan. Mengapa makan didahulukan? Karena tubuh adalah kendaraan. Tanpa tubuh yang sehat, ilmu sulit dicari dan amal sulit dikerjakan. Maka orang yang makan dengan niat menguatkan diri untuk taat, makannya bernilai ibadah.',
      'آدَابُ الْأَكْلِ',
      'Tetapi ada syaratnya. Sebelum bicara tentang cara makan, lihat dulu apa yang dimakan. Ia harus halal dan thayyib, halal zatnya, baik, dan diperoleh dengan cara yang benar. Allah memerintahkan para rasul, kulu minath thayyibati wamalu shaliha. Makanlah dari yang baik-baik, dan kerjakanlah amal saleh. Perhatikan urutannya. Makanan yang baik disebut lebih dahulu, baru amal saleh.',
      'كُلُوا مِنَ الطَّيِّبَاتِ وَاعْمَلُوا صَالِحًا',
      'Lalu adabnya. Mencuci tangan. Memulai dengan basmalah. Makan dengan tangan kanan. Mengambil yang terdekat. Tidak mencela makanan. Mengakhiri dengan hamdalah. Nabi pernah menasihati seorang anak kecil, ya ghulam, sammillah, wa kul bi yaminik, wa kul mimma yalik. Wahai anak muda, sebutlah nama Allah, makanlah dengan tangan kananmu, dan makanlah yang dekat denganmu.',
      'يَا غُلَامُ، سَمِّ اللَّهَ، وَكُلْ بِيَمِينِكَ، وَكُلْ مِمَّا يَلِيكَ',
      'Di atas semua itu ada satu adab yang paling berat: berhenti sebelum kenyang. Nabi mengingatkan bahwa tidak ada wadah yang diisi manusia, yang lebih buruk daripada perutnya. Bagi Al-Ghazali, perut yang tidak terkendali adalah pintu bagi syahwat-syahwat yang lain.',
      'مَا مَلَأَ آدَمِيٌّ وِعَاءً شَرًّا مِنْ بَطْنٍ',
      'Ada pula adab makan bersama. Mendahulukan yang lebih tua. Tidak berebut. Tidak membuat teman merasa sungkan. Dan bagi tuan rumah, ikramudh dhaif, memuliakan tamu, tanpa memaksakan diri dan tanpa pamer.',
      'إِكْرَامُ الضَّيْفِ',
      'Cobalah renungkan. Di zaman ketika makanan difoto sebelum didoakan, masihkah kita ingat siapa yang memberi rezeki itu?',
      'Bayangkan satu kali makan yang dijalani dengan adab itu. Sebelum suapan pertama, ada jeda untuk mengingat Allah. Di tengahnya, ada rasa syukur kepada petani yang menanam, pedagang yang menjual, dan tangan yang memasak. Di akhirnya, ada hamdalah yang sungguh-sungguh. Makanannya mungkin sama seperti kemarin. Tetapi orang yang memakannya sudah berbeda.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Adab Nikah, Bekerja, Halal-Haram, dan Persaudaraan',
    model: 'gemini-3.8-flash-tts',
    displayParagraphs: [
      'Dari meja makan, kita melangkah ke dalam rumah tangga. Inilah adabun nikah.',
      'آدَابُ النِّكَاحِ',
      'Al-Ghazali menimbang pernikahan dengan sangat jujur. Beliau tidak hanya menyebut keindahannya, tetapi juga bebannya. Di antara faedah nikah, beliau menyebut lima hal: memperoleh keturunan, menjaga diri dari gejolak syahwat, menenteramkan hati dan mengatur rumah, memperluas kekerabatan, serta mujahadatun nafs, yaitu melatih jiwa dengan memikul tanggung jawab.',
      'Di sisi lain, ada bahaya yang perlu diwaspadai: tidak mampu mencari nafkah yang halal, lalai menunaikan hak pasangan, dan keluarga yang membuat hati lupa kepada Allah.',
      'مُجَاهَدَةُ النَّفْسِ',
      'Lihatlah yang kelima dari faedah tadi. Kesabaran menghadapi pasangan, mendidik anak, mencari nafkah saat tubuh lelah, semua itu adalah latihan ruhani. Rumah adalah madrasah jiwa. Kita mungkin bisa tampak santun di hadapan orang lain selama satu jam. Tetapi di rumah, watak asli kita muncul. Karena itu Nabi bersabda, khairukum khairukum li ahlih. Sebaik-baik kalian adalah yang paling baik kepada keluarganya.',
      'خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ',
      'Termasuk husnul muasyarah, pergaulan yang baik dalam keluarga, menurut Al-Ghazali, bukan hanya tidak menyakiti pasangan. Lebih dari itu, ia adalah kesanggupan menanggung sikap yang menyakitkan dengan sabar dan lapang dada. Tentu ini tidak berarti membiarkan kezaliman. Kesabaran dalam rumah tangga adalah kesabaran dua arah, yang tumbuh di atas kasih sayang dan keadilan.',
      'حُسْنُ الْمُعَاشَرَةِ',
      'Keluarga membutuhkan nafkah. Maka pembahasan berlanjut ke pasar: adabul kasbi wal maasy, adab mencari penghidupan.',
      'آدَابُ الْكَسْبِ وَالْمَعَاشِ',
      'Al-Ghazali tidak memandang bekerja sebagai lawan dari ibadah. Orang yang bekerja agar tidak meminta-minta, agar keluarganya tercukupi, dan agar bisa menolong sesama, sedang menempuh jalan yang mulia. Pedagang yang jujur mendapat kedudukan tinggi. Dalam sebuah hadis disebutkan, pedagang yang jujur dan terpercaya akan bersama para nabi, para shiddiqin, dan para syuhada.',
      'التَّاجِرُ الصَّدُوقُ الْأَمِينُ مَعَ النَّبِيِّينَ وَالصِّدِّيقِينَ وَالشُّهَدَاءِ',
      'Ada dua pilar muamalah yang ditekankan. Pertama, al-adl, keadilan. Ini batas minimal. Jangan menimbun barang untuk menaikkan harga. Jangan menyembunyikan cacat. Jangan memuji barang dengan sifat yang tidak ada padanya. Jangan mengurangi timbangan. Ukurannya sederhana: apa yang tidak engkau sukai jika diperlakukan padamu, jangan lakukan kepada orang lain.',
      'الْعَدْلُ',
      'Kedua, al-ihsan, kebaikan yang melampaui kewajiban. Tidak mengambil untung berlebihan, meskipun pembeli tidak tahu. Mempermudah orang yang berutang. Menerima pembatalan dari pembeli yang menyesal. Membayar utang sebelum ditagih.',
      'الْإِحْسَانُ',
      'Keadilan menyelamatkan kita dari dosa. Ihsan mengangkat derajat kita.',
      'Dan jangan sampai pasar dunia melalaikan dari pasar akhirat. Pasar akhirat itu, kata Al-Ghazali, adalah masjid dan zikir. Seorang pekerja yang saleh berhenti ketika azan memanggil, dan tetap mengingat Allah di tengah kesibukannya.',
      'Hari ini pasar telah pindah ke layar ponsel. Foto produk bisa dipoles, ulasan bisa direkayasa. Tetapi prinsipnya tidak berubah. Jujur tetaplah jujur, dan menipu tetaplah menipu.',
      'Setelah bekerja, muncul pertanyaan yang lebih dalam: apakah yang kita peroleh itu benar-benar bersih? Inilah bahasan al-halal wal haram.',
      'Nabi bersabda, al-halalu bayyinun wal haramu bayyin. Yang halal itu jelas, yang haram itu jelas, dan di antara keduanya ada syubuhat, perkara yang samar. Untuk menghadapi yang samar, diperlukan wara, yaitu kehati-hatian.',
      'الْحَلَالُ بَيِّنٌ وَالْحَرَامُ بَيِّنٌ',
      'الشُّبُهَاتُ • الْوَرَعُ',
      'Al-Ghazali menjelaskan bahwa wara memiliki empat tingkatan. Tingkat pertama, waraul udul, wara orang yang adil: menjauhi apa yang jelas-jelas haram. Tingkat kedua, waraush shalihin, wara orang-orang saleh: menjauhi yang syubhat, yang masih mengandung kemungkinan haram. Tingkat ketiga, waraul muttaqin, wara orang bertakwa: meninggalkan sebagian yang boleh, karena khawatir menyeret kepada yang terlarang. Dan tingkat tertinggi, waraush shiddiqin: meninggalkan apa saja yang bukan karena Allah dan tidak membantu untuk taat kepada-Nya.',
      'وَرَعُ الْعُدُولِ • وَرَعُ الصَّالِحِينَ • وَرَعُ الْمُتَّقِينَ • وَرَعُ الصِّدِّيقِينَ',
      'Kita mengenal kisah Sayyidina Abu Bakar radhiyallahu anhu. Suatu ketika beliau meminum susu yang diberikan pelayannya. Setelah tahu bahwa susu itu berasal dari upah praktik perdukunan di masa jahiliah, beliau memasukkan jarinya ke tenggorokan untuk memuntahkannya. Begitulah hati yang peka. Ia gelisah oleh sesuatu yang bagi orang lain mungkin dianggap sepele.',
      'Panduan praktisnya ada dalam satu kalimat Nabi: da ma yaribuka ila ma la yaribuk. Tinggalkan yang meragukanmu, menuju yang tidak meragukanmu.',
      'دَعْ مَا يَرِيبُكَ إِلَى مَا لَا يَرِيبُكَ',
      'Namun Al-Ghazali juga mengingatkan agar kehati-hatian tidak berubah menjadi waswas. Wara bukanlah mencurigai semua orang. Wara adalah jujur kepada hati sendiri.',
      'Mengapa urusan halal begitu ditekankan? Karena apa yang masuk ke dalam tubuh berpengaruh pada apa yang keluar darinya. Harta yang bersih menolong anggota badan untuk ringan beribadah. Harta yang kotor membuat hati berat dan doa kehilangan adabnya. Maka bertanyalah dengan jujur, bukan hanya berapa yang kita dapatkan, tetapi dari mana, dengan cara apa, dan hak siapa yang mungkin ikut terbawa.',
      'Sekarang kita beralih dari urusan harta ke urusan hati antarmanusia: adabul ulfah wal ukhuwwah wash shuhbah, adab kasih sayang, persaudaraan, dan persahabatan.',
      'آدَابُ الْأُلْفَةِ وَالْأُخُوَّةِ وَالصُّحْبَةِ',
      'Persaudaraan yang paling mulia adalah al-hubbu fillah, cinta karena Allah. Cinta yang tidak bergantung pada keuntungan. Ia tidak bertambah hanya karena hadiah, dan tidak lenyap hanya karena sahabat jatuh miskin.',
      'الْحُبُّ فِي اللَّهِ',
      'Tetapi tidak semua orang layak dijadikan sahabat dekat. Nabi mengingatkan, al-maru ala dini khalilih. Seseorang mengikuti agama sahabat karibnya. Maka pilihlah yang berakal, berakhlak baik, tidak gemar bermaksiat, dan tidak rakus terhadap dunia.',
      'الْمَرْءُ عَلَى دِينِ خَلِيلِهِ',
      'Persaudaraan juga melahirkan hak. Al-Ghazali menguraikan delapan. Hak pada harta: ringan berbagi. Hak pada tenaga: membantu sebelum diminta. Hak lisan untuk diam: menutup aib dan tidak membantah dengan kasar. Hak lisan untuk berbicara: menyatakan kasih sayang dan memberi nasihat. Kemudian memaafkan kesalahannya. Mendoakannya, baik ketika hidup maupun setelah wafat. Setia dan tulus kepadanya. Dan terakhir, tidak membebaninya.',
      'Dalam soal harta, ada tiga derajat. Paling rendah, engkau memperlakukan sahabat seperti pelayanmu, memberinya dari kelebihan hartamu. Di atasnya, engkau memperlakukannya seperti dirimu sendiri. Dan yang tertinggi adalah itsar, mendahulukan dia di atas dirimu.',
      'الْإِيثَارُ',
      'Nabi juga bersabda, al-muminu miratul mumin. Seorang mukmin adalah cermin bagi mukmin lainnya. Cermin menunjukkan noda di wajah dengan jujur, tetapi ia tidak berteriak, dan tidak menceritakannya kepada orang lain. Alangkah indahnya jika nasihat kita seperti itu: jujur, lembut, dan empat mata.',
      'الْمُؤْمِنُ مِرْآةُ الْمُؤْمِنِ',
      'Coba hadirkan dalam ingatan satu nama. Seorang sahabat yang sudah lama tidak Anda sapa. Kapan terakhir kali Anda mendoakannya? Kapan terakhir kali Anda menanyakan kabarnya, tanpa ada keperluan apa pun? Persaudaraan jarang mati karena pertengkaran besar. Lebih sering ia layu karena dibiarkan.',
    ],
    spokenParagraphs: [
      'Dari meja makan, kita melangkah ke dalam rumah tangga. Inilah adabun nikah.',
      'آدَابُ النِّكَاحِ',
      'Al-Ghazali menimbang pernikahan dengan sangat jujur. Beliau tidak hanya menyebut keindahannya, tetapi juga bebannya. Di antara faedah nikah, beliau menyebut lima hal: memperoleh keturunan, menjaga diri dari gejolak syahwat, menenteramkan hati dan mengatur rumah, memperluas kekerabatan, serta mujahadatun nafs, yaitu melatih jiwa dengan memikul tanggung jawab.',
      'Di sisi lain, ada bahaya yang perlu diwaspadai: tidak mampu mencari nafkah yang halal, lalai menunaikan hak pasangan, dan keluarga yang membuat hati lupa kepada Allah.',
      'مُجَاهَدَةُ النَّفْسِ',
      'Lihatlah yang kelima dari faedah tadi. Kesabaran menghadapi pasangan, mendidik anak, mencari nafkah saat tubuh lelah, semua itu adalah latihan ruhani. Rumah adalah madrasah jiwa. Kita mungkin bisa tampak santun di hadapan orang lain selama satu jam. Tetapi di rumah, watak asli kita muncul. Karena itu Nabi bersabda, khairukum khairukum li ahlih. Sebaik-baik kalian adalah yang paling baik kepada keluarganya.',
      'خَيْرُكُمْ خَيْرُكُمْ لِأَهْلِهِ',
      'Termasuk husnul muasyarah, pergaulan yang baik dalam keluarga, menurut Al-Ghazali, bukan hanya tidak menyakiti pasangan. Lebih dari itu, ia adalah kesanggupan menanggung sikap yang menyakitkan dengan sabar dan lapang dada. Tentu ini tidak berarti membiarkan kezaliman. Kesabaran dalam rumah tangga adalah kesabaran dua arah, yang tumbuh di atas kasih sayang dan keadilan.',
      'حُسْنُ الْمُعَاشَرَةِ',
      'Keluarga membutuhkan nafkah. Maka pembahasan berlanjut ke pasar: adabul kasbi wal maasy, adab mencari penghidupan.',
      'آدَابُ الْكَسْبِ وَالْمَعَاشِ',
      'Al-Ghazali tidak memandang bekerja sebagai lawan dari ibadah. Orang yang bekerja agar tidak meminta-minta, agar keluarganya tercukupi, dan agar bisa menolong sesama, sedang menempuh jalan yang mulia. Pedagang yang jujur mendapat kedudukan tinggi. Dalam sebuah hadis disebutkan, pedagang yang jujur dan terpercaya akan bersama para nabi, para shiddiqin, dan para syuhada.',
      'التَّاجِرُ الصَّدُوقُ الْأَمِينُ مَعَ النَّبِيِّينَ وَالصِّدِّيقِينَ وَالشُّهَدَاءِ',
      'Ada dua pilar muamalah yang ditekankan. Pertama, al-adl, keadilan. Ini batas minimal. Jangan menimbun barang untuk menaikkan harga. Jangan menyembunyikan cacat. Jangan memuji barang dengan sifat yang tidak ada padanya. Jangan mengurangi timbangan. Ukurannya sederhana: apa yang tidak engkau sukai jika diperlakukan padamu, jangan lakukan kepada orang lain.',
      'الْعَدْلُ',
      'Kedua, al-ihsan, kebaikan yang melampaui kewajiban. Tidak mengambil untung berlebihan, meskipun pembeli tidak tahu. Mempermudah orang yang berutang. Menerima pembatalan dari pembeli yang menyesal. Membayar utang sebelum ditagih.',
      'الْإِحْسَانُ',
      'Keadilan menyelamatkan kita dari dosa. Ihsan mengangkat derajat kita.',
      'Dan jangan sampai pasar dunia melalaikan dari pasar akhirat. Pasar akhirat itu, kata Al-Ghazali, adalah masjid dan zikir. Seorang pekerja yang saleh berhenti ketika azan memanggil, dan tetap mengingat Allah di tengah kesibukannya.',
      'Hari ini pasar telah pindah ke layar ponsel. Foto produk bisa dipoles, ulasan bisa direkayasa. Tetapi prinsipnya tidak berubah. Jujur tetaplah jujur, dan menipu tetaplah menipu.',
      'Setelah bekerja, muncul pertanyaan yang lebih dalam: apakah yang kita peroleh itu benar-benar bersih? Inilah bahasan al-halal wal haram.',
      'Nabi bersabda, al-halalu bayyinun wal haramu bayyin. Yang halal itu jelas, yang haram itu jelas, dan di antara keduanya ada syubuhat, perkara yang samar. Untuk menghadapi yang samar, diperlukan wara, yaitu kehati-hatian.',
      'الْحَلَالُ بَيِّنٌ وَالْحَرَامُ بَيِّنٌ',
      'الشُّبُهَاتُ، الْوَرَعُ',
      'Al-Ghazali menjelaskan bahwa wara memiliki empat tingkatan. Tingkat pertama, waraul udul, wara orang yang adil: menjauhi apa yang jelas-jelas haram. Tingkat kedua, waraush shalihin, wara orang-orang saleh: menjauhi yang syubhat, yang masih mengandung kemungkinan haram. Tingkat ketiga, waraul muttaqin, wara orang bertakwa: meninggalkan sebagian yang boleh, karena khawatir menyeret kepada yang terlarang. Dan tingkat tertinggi, waraush shiddiqin: meninggalkan apa saja yang bukan karena Allah dan tidak membantu untuk taat kepada-Nya.',
      'وَرَعُ الْعُدُولِ، وَرَعُ الصَّالِحِينَ، وَرَعُ الْمُتَّقِينَ، وَرَعُ الصِّدِّيقِينَ',
      'Kita mengenal kisah Sayyidina Abu Bakar radhiyallahu anhu. Suatu ketika beliau meminum susu yang diberikan pelayannya. Setelah tahu bahwa susu itu berasal dari upah praktik perdukunan di masa jahiliah, beliau memasukkan jarinya ke tenggorokan untuk memuntahkannya. Begitulah hati yang peka. Ia gelisah oleh sesuatu yang bagi orang lain mungkin dianggap sepele.',
      'Panduan praktisnya ada dalam satu kalimat Nabi: da ma yaribuka ila ma la yaribuk. Tinggalkan yang meragukanmu, menuju yang tidak meragukanmu.',
      'دَعْ مَا يَرِيبُكَ إِلَى مَا لَا يَرِيبُكَ',
      'Namun Al-Ghazali juga mengingatkan agar kehati-hatian tidak berubah menjadi waswas. Wara bukanlah mencurigai semua orang. Wara adalah jujur kepada hati sendiri.',
      'Mengapa urusan halal begitu ditekankan? Karena apa yang masuk ke dalam tubuh berpengaruh pada apa yang keluar darinya. Harta yang bersih menolong anggota badan untuk ringan beribadah. Harta yang kotor membuat hati berat dan doa kehilangan adabnya. Maka bertanyalah dengan jujur, bukan hanya berapa yang kita dapatkan, tetapi dari mana, dengan cara apa, dan hak siapa yang mungkin ikut terbawa.',
      'Sekarang kita beralih dari urusan harta ke urusan hati antarmanusia: adabul ulfah wal ukhuwwah wash shuhbah, adab kasih sayang, persaudaraan, dan persahabatan.',
      'آدَابُ الْأُلْفَةِ وَالْأُخُوَّةِ وَالصُّحْبَةِ',
      'Persaudaraan yang paling mulia adalah al-hubbu fillah, cinta karena Allah. Cinta yang tidak bergantung pada keuntungan. Ia tidak bertambah hanya karena hadiah, dan tidak lenyap hanya karena sahabat jatuh miskin.',
      'الْحُبُّ فِي اللَّهِ',
      'Tetapi tidak semua orang layak dijadikan sahabat dekat. Nabi mengingatkan, al-maru ala dini khalilih. Seseorang mengikuti agama sahabat karibnya. Maka pilihlah yang berakal, berakhlak baik, tidak gemar bermaksiat, dan tidak rakus terhadap dunia.',
      'الْمَرْءُ عَلَى دِينِ خَلِيلِهِ',
      'Persaudaraan juga melahirkan hak. Al-Ghazali menguraikan delapan. Hak pada harta: ringan berbagi. Hak pada tenaga: membantu sebelum diminta. Hak lisan untuk diam: menutup aib dan tidak membantah dengan kasar. Hak lisan untuk berbicara: menyatakan kasih sayang dan memberi nasihat. Kemudian memaafkan kesalahannya. Mendoakannya, baik ketika hidup maupun setelah wafat. Setia dan tulus kepadanya. Dan terakhir, tidak membebaninya.',
      'Dalam soal harta, ada tiga derajat. Paling rendah, engkau memperlakukan sahabat seperti pelayanmu, memberinya dari kelebihan hartamu. Di atasnya, engkau memperlakukannya seperti dirimu sendiri. Dan yang tertinggi adalah itsar, mendahulukan dia di atas dirimu.',
      'الْإِيثَارُ',
      'Nabi juga bersabda, al-muminu miratul mumin. Seorang mukmin adalah cermin bagi mukmin lainnya. Cermin menunjukkan noda di wajah dengan jujur, tetapi ia tidak berteriak, dan tidak menceritakannya kepada orang lain. Alangkah indahnya jika nasihat kita seperti itu: jujur, lembut, dan empat mata.',
      'الْمُؤْمِنُ مِرْآةُ الْمُؤْمِنِ',
      'Coba hadirkan dalam ingatan satu nama. Seorang sahabat yang sudah lama tidak Anda sapa. Kapan terakhir kali Anda mendoakannya? Kapan terakhir kali Anda menanyakan kabarnya, tanpa ada keperluan apa pun? Persaudaraan jarang mati karena pertengkaran besar. Lebih sering ia layu karena dibiarkan.',
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Uzlah, Safar, Amar Ma’ruf, Akhlak Nabi, dan Penutup',
    model: 'gemini-3.8-flash-tts',
    displayParagraphs: [
      'Lalu bagaimana jika pergaulan justru merusak? Al-Ghazali membahas adabul uzlah, adab mengasingkan diri.',
      'آدَابُ الْعُزْلَةِ',
      'Para ulama berbeda pendapat, mana yang lebih utama, bergaul atau menyendiri. Al-Ghazali menimbang keduanya. Uzlah memberi ruang untuk ibadah dan tafakur, menjauhkan dari gibah, riya, dan pertengkaran. Tetapi pergaulan, atau mukhalathah, memberi kesempatan untuk belajar dan mengajar, menolong dan ditolong, serta melatih kesabaran. Jawabannya bergantung pada keadaan orangnya.',
      'الْعُزْلَةُ • الْمُخَالَطَةُ',
      'Yang penting, jangan menyendiri sebelum berilmu. Dan niatkan uzlah agar orang lain selamat dari keburukan kita, bukan karena merasa diri lebih suci.',
      'Barangkali uzlah zaman ini bukan lagi pergi ke gunung. Cukup meletakkan ponsel selama satu jam, duduk dalam diam, dan bertanya kepada diri sendiri: ke mana sebenarnya hatiku sedang berjalan?',
      'Berikutnya, adabus safar, adab bepergian. Al-Ghazali mengingatkan bahwa perjalanan disebut safar karena ia menyingkap, yusfiru, watak manusia. Di jalan, ketika lelah, lapar, dan rencana berantakan, terlihatlah siapa kita sebenarnya. Maka niatkan perjalanan untuk kebaikan, selesaikan tanggungan sebelum berangkat, pilih teman yang baik, angkat seorang pemimpin rombongan, dan jangan meninggalkan salat. Dan ingatlah, setiap kita sesungguhnya adalah musafir. Dunia hanyalah tempat singgah.',
      'آدَابُ السَّفَرِ',
      'Ada pula adabus samai wal wajd, adab mendengarkan lantunan dan getaran hati yang menyertainya. Ini wilayah yang diperselisihkan para ulama. Al-Ghazali tidak menghukuminya dengan satu kata. Beliau melihat isi yang didengar, keadaan pendengarnya, dan pengaruhnya pada hati. Yang membangkitkan rindu kepada Allah berbeda dengan yang membangkitkan syahwat dan kelalaian. Pelajarannya bagi kita: apa yang masuk lewat telinga tidak pernah sekadar lewat. Ia meninggalkan jejak.',
      'آدَابُ السَّمَاعِ وَالْوَجْدِ',
      'Akhlak keseharian tidak berhenti pada kesalehan pribadi. Ada tanggung jawab sosial: al-amru bil maruf wan nahyu anil munkar, mengajak kepada kebaikan dan mencegah kemungkaran.',
      'الْأَمْرُ بِالْمَعْرُوفِ وَالنَّهْيُ عَنِ الْمُنْكَرِ',
      'Allah berfirman dalam surah Ali Imran, hendaklah ada di antara kamu segolongan umat yang menyeru kepada kebajikan, menyuruh yang maruf, dan mencegah yang munkar. Nabi bersabda, barang siapa di antara kalian melihat kemungkaran, hendaklah ia mengubahnya dengan tangannya. Jika tidak mampu, dengan lisannya. Jika tidak mampu, dengan hatinya, dan itulah selemah-lemah iman.',
      'وَلْتَكُنْ مِنْكُمْ أُمَّةٌ يَدْعُونَ إِلَى الْخَيْرِ وَيَأْمُرُونَ بِالْمَعْرُوفِ وَيَنْهَوْنَ عَنِ الْمُنْكَرِ',
      'مَنْ رَأَى مِنْكُمْ مُنْكَرًا فَلْيُغَيِّرْهُ بِيَدِهِ، فَإِنْ لَمْ يَسْتَطِعْ فَبِلِسَانِهِ، فَإِنْ لَمْ يَسْتَطِعْ فَبِقَلْبِهِ، وَذَٰلِكَ أَضْعَفُ الْإِيمَانِ',
      'Namun cara sangat menentukan. Al-Ghazali menyusun tahapannya, mulai dari memberi tahu dengan lembut, sebab bisa jadi orang itu belum mengerti, lalu menasihati dan mengingatkan akan Allah, baru kemudian ketegasan sesuai kemampuan dan kewenangan. Ini bukan izin untuk main hakim sendiri.',
      'Orang yang menegur memerlukan tiga bekal: ilmu, wara, dan husnul khuluq, akhlak yang baik. Ilmu agar ia tidak salah menilai. Wara agar ia tidak menegur demi kepentingan diri. Akhlak yang baik agar tegurannya tidak melahirkan kemungkaran yang lebih besar. Sebelum menulis komentar pedas di media sosial, tanyakanlah: apakah ini nasihat, atau sekadar pelampiasan?',
      'الْعِلْمُ • الْوَرَعُ • حُسْنُ الْخُلُقِ',
      'Akhirnya, seluruh pembahasan tentang kebiasaan ini bermuara pada satu sosok. Al-Ghazali menutupnya dengan adabul maisyah wa akhlaqun nubuwwah, adab kehidupan dan akhlak kenabian.',
      'آدَابُ الْمَعِيشَةِ وَأَخْلَاقُ النُّبُوَّةِ',
      'Di sana tergambar Rasulullah yang paling lembut dan paling dermawan. Beliau menjahit sandalnya sendiri, menambal pakaiannya, dan membantu pekerjaan keluarganya. Beliau memenuhi undangan orang sederhana, menjenguk yang sakit, dan duduk bersama orang miskin. Beliau bercanda, tetapi tidak berkata kecuali yang benar. Beliau tidak pernah mencela makanan. Beliau tidak membalas demi dirinya sendiri.',
      'Inilah puncaknya. Keagungan akhlak tidak hanya tampak di mimbar atau di medan perjuangan. Ia tampak pada sandal yang dijahit, pada piring yang tidak dicela, pada senyum kepada orang yang tidak bisa memberi kita apa-apa.',
      'Sekarang, lihatlah kembali seluruh perjalanan kita. Di meja makan, kita belajar menahan diri. Di rumah, kita belajar bersabar. Di pasar, kita belajar adil dan berbuat ihsan. Dalam urusan harta, kita belajar berhati-hati. Dalam persahabatan, kita belajar mendahulukan orang lain. Dalam kesendirian, kita belajar mengenali diri. Di perjalanan, watak kita disingkapkan. Dan di tengah masyarakat, kita belajar peduli dengan cara yang bijaksana.',
      'Semuanya bukan peristiwa istimewa. Semuanya terjadi setiap hari. Justru karena itulah ia menentukan siapa diri kita.',
      'Maka mari kita pulang membawa tiga amalan.',
      'Pertama, perbarui niat. Sebelum makan, bekerja, atau berbincang dengan keluarga, berhentilah sejenak. Niatkan karena Allah.',
      'Kedua, pilih satu adab, hanya satu, lalu jaga selama empat puluh hari. Mungkin makan tanpa mencela. Mungkin berdagang tanpa melebih-lebihkan. Mungkin mendengarkan pasangan tanpa memotong. Perubahan akhlak, menurut Al-Ghazali, lahir dari mujahadah dan pembiasaan.',
      'Ketiga, lakukan muhasabah. Sebelum tidur, tanyakan: siapa yang hari ini merasa lebih tenang karena kehadiranku? Dan siapa yang terluka karena lisanku?',
      'الْمُحَاسَبَةُ',
      'Sebab agama tidak hanya hidup di saat kita bersujud. Ia juga hidup di saat kita bangkit dari sujud, lalu berhadapan dengan manusia.',
      'Ya Allah, sebagaimana Engkau telah membaguskan rupa kami, maka baguskanlah pula akhlak kami. Allahumma kama hassanta khalqi, fahassin khuluqi.',
      'اللَّهُمَّ كَمَا حَسَّنْتَ خَلْقِي فَحَسِّنْ خُلُقِي',
      'Aamiin ya rabbal alamin.',
      'آمِينَ يَا رَبَّ الْعَالَمِينَ',
      'Wallahu alam bish shawab.',
      'وَاللَّهُ أَعْلَمُ بِالصَّوَابِ',
    ],
    spokenParagraphs: [
      'Lalu bagaimana jika pergaulan justru merusak? Al-Ghazali membahas adabul uzlah, adab mengasingkan diri.',
      'آدَابُ الْعُزْلَةِ',
      'Para ulama berbeda pendapat, mana yang lebih utama, bergaul atau menyendiri. Al-Ghazali menimbang keduanya. Uzlah memberi ruang untuk ibadah dan tafakur, menjauhkan dari gibah, riya, dan pertengkaran. Tetapi pergaulan, atau mukhalathah, memberi kesempatan untuk belajar dan mengajar, menolong dan ditolong, serta melatih kesabaran. Jawabannya bergantung pada keadaan orangnya.',
      'الْعُزْلَةُ، الْمُخَالَطَةُ',
      'Yang penting, jangan menyendiri sebelum berilmu. Dan niatkan uzlah agar orang lain selamat dari keburukan kita, bukan karena merasa diri lebih suci.',
      'Barangkali uzlah zaman ini bukan lagi pergi ke gunung. Cukup meletakkan ponsel selama satu jam, duduk dalam diam, dan bertanya kepada diri sendiri: ke mana sebenarnya hatiku sedang berjalan?',
      'Berikutnya, adabus safar, adab bepergian. Al-Ghazali mengingatkan bahwa perjalanan disebut safar karena ia menyingkap, yusfiru, watak manusia. Di jalan, ketika lelah, lapar, dan rencana berantakan, terlihatlah siapa kita sebenarnya. Maka niatkan perjalanan untuk kebaikan, selesaikan tanggungan sebelum berangkat, pilih teman yang baik, angkat seorang pemimpin rombongan, dan jangan meninggalkan salat. Dan ingatlah, setiap kita sesungguhnya adalah musafir. Dunia hanyalah tempat singgah.',
      'آدَابُ السَّفَرِ',
      'Ada pula adabus samai wal wajd, adab mendengarkan lantunan dan getaran hati yang menyertainya. Ini wilayah yang diperselisihkan para ulama. Al-Ghazali tidak menghukuminya dengan satu kata. Beliau melihat isi yang didengar, keadaan pendengarnya, dan pengaruhnya pada hati. Yang membangkitkan rindu kepada Allah berbeda dengan yang membangkitkan syahwat dan kelalaian. Pelajarannya bagi kita: apa yang masuk lewat telinga tidak pernah sekadar lewat. Ia meninggalkan jejak.',
      'آدَابُ السَّمَاعِ وَالْوَجْدِ',
      'Akhlak keseharian tidak berhenti pada kesalehan pribadi. Ada tanggung jawab sosial: al-amru bil maruf wan nahyu anil munkar, mengajak kepada kebaikan dan mencegah kemungkaran.',
      'الْأَمْرُ بِالْمَعْرُوفِ وَالنَّهْيُ عَنِ الْمُنْكَرِ',
      'Allah berfirman dalam surah Ali Imran, hendaklah ada di antara kamu segolongan umat yang menyeru kepada kebajikan, menyuruh yang maruf, dan mencegah yang munkar. Nabi bersabda, barang siapa di antara kalian melihat kemungkaran, hendaklah ia mengubahnya dengan tangannya. Jika tidak mampu, dengan lisannya. Jika tidak mampu, dengan hatinya, dan itulah selemah-lemah iman.',
      'وَلْتَكُنْ مِنْكُمْ أُمَّةٌ يَدْعُونَ إِلَى الْخَيْرِ وَيَأْمُرُونَ بِالْمَعْرُوفِ وَيَنْهَوْنَ عَنِ الْمُنْكَرِ',
      'مَنْ رَأَى مِنْكُمْ مُنْكَرًا فَلْيُغَيِّرْهُ بِيَدِهِ، فَإِنْ لَمْ يَسْتَطِعْ فَبِلِسَانِهِ، فَإِنْ لَمْ يَسْتَطِعْ فَبِقَلْبِهِ، وَذَٰلِكَ أَضْعَفُ الْإِيمَانِ',
      'Namun cara sangat menentukan. Al-Ghazali menyusun tahapannya, mulai dari memberi tahu dengan lembut, sebab bisa jadi orang itu belum mengerti, lalu menasihati dan mengingatkan akan Allah, baru kemudian ketegasan sesuai kemampuan dan kewenangan. Ini bukan izin untuk main hakim sendiri.',
      'Orang yang menegur memerlukan tiga bekal: ilmu, wara, dan husnul khuluq, akhlak yang baik. Ilmu agar ia tidak salah menilai. Wara agar ia tidak menegur demi kepentingan diri. Akhlak yang baik agar tegurannya tidak melahirkan kemungkaran yang lebih besar. Sebelum menulis komentar pedas di media sosial, tanyakanlah: apakah ini nasihat, atau sekadar pelampiasan?',
      'الْعِلْمُ، الْوَرَعُ، حُسْنُ الْخُلُقِ',
      'Akhirnya, seluruh pembahasan tentang kebiasaan ini bermuara pada satu sosok. Al-Ghazali menutupnya dengan adabul maisyah wa akhlaqun nubuwwah, adab kehidupan dan akhlak kenabian.',
      'آدَابُ الْمَعِيشَةِ وَأَخْلَاقُ النُّبُوَّةِ',
      'Di sana tergambar Rasulullah yang paling lembut dan paling dermawan. Beliau menjahit sandalnya sendiri, menambal pakaiannya, dan membantu pekerjaan keluarganya. Beliau memenuhi undangan orang sederhana, menjenguk yang sakit, dan duduk bersama orang miskin. Beliau bercanda, tetapi tidak berkata kecuali yang benar. Beliau tidak pernah mencela makanan. Beliau tidak membalas demi dirinya sendiri.',
      'Inilah puncaknya. Keagungan akhlak tidak hanya tampak di mimbar atau di medan perjuangan. Ia tampak pada sandal yang dijahit, pada piring yang tidak dicela, pada senyum kepada orang yang tidak bisa memberi kita apa-apa.',
      'Sekarang, lihatlah kembali seluruh perjalanan kita. Di meja makan, kita belajar menahan diri. Di rumah, kita belajar bersabar. Di pasar, kita belajar adil dan berbuat ihsan. Dalam urusan harta, kita belajar berhati-hati. Dalam persahabatan, kita belajar mendahulukan orang lain. Dalam kesendirian, kita belajar mengenali diri. Di perjalanan, watak kita disingkapkan. Dan di tengah masyarakat, kita belajar peduli dengan cara yang bijaksana.',
      'Semuanya bukan peristiwa istimewa. Semuanya terjadi setiap hari. Justru karena itulah ia menentukan siapa diri kita.',
      'Maka mari kita pulang membawa tiga amalan.',
      'Pertama, perbarui niat. Sebelum makan, bekerja, atau berbincang dengan keluarga, berhentilah sejenak. Niatkan karena Allah.',
      'Kedua, pilih satu adab, hanya satu, lalu jaga selama empat puluh hari. Mungkin makan tanpa mencela. Mungkin berdagang tanpa melebih-lebihkan. Mungkin mendengarkan pasangan tanpa memotong. Perubahan akhlak, menurut Al-Ghazali, lahir dari mujahadah dan pembiasaan.',
      'Ketiga, lakukan muhasabah. Sebelum tidur, tanyakan: siapa yang hari ini merasa lebih tenang karena kehadiranku? Dan siapa yang terluka karena lisanku?',
      'الْمُحَاسَبَةُ',
      'Sebab agama tidak hanya hidup di saat kita bersujud. Ia juga hidup di saat kita bangkit dari sujud, lalu berhadapan dengan manusia.',
      'Ya Allah, sebagaimana Engkau telah membaguskan rupa kami, maka baguskanlah pula akhlak kami. Allahumma kama hassanta khalqi, fahassin khuluqi.',
      'اللَّهُمَّ كَمَا حَسَّنْتَ خَلْقِي فَحَسِّنْ خُلُقِي',
      'Aamiin ya rabbal alamin.',
      'آمِينَ يَا رَبَّ الْعَالَمِينَ',
      'Wallahu alam bish shawab.',
      'وَاللَّهُ أَعْلَمُ بِالصَّوَابِ',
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

function cachePathFor(text: string, model: string): string {
  const hash = crypto
    .createHash('sha1')
    .update(`${model}:${VOICE}:${text}`)
    .digest('hex')
    .slice(0, 14);
  return path.join(CACHE_DIR, `${hash}.pcm`);
}

let lastRequestTime = 0;

async function synthesizeText(
  text: string,
  label: string,
  model: string = MODEL
): Promise<Buffer> {
  const cPath = cachePathFor(text, model);
  if (fs.existsSync(cPath)) {
    const cached = fs.readFileSync(cPath);
    if (cached.length > 2000) {
      console.log(
        `  [CACHE] ${label} [${model}] (${(cached.length / BYTES_PER_SEC).toFixed(2)}s)`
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
        model,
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
        `  [OK] ${label} [${model}] (${(pcm.length / BYTES_PER_SEC).toFixed(2)}s, ${text.length} chars)`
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
    const partModel = part.model ?? MODEL;
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} [${partModel}] (${spokenText.length} chars) ===`
    );
    const mp3Name = `jilid-3-${part.numberLabel}.mp3`;
    const mp3Path = path.join(OUT_DIR, mp3Name);
    let pcm: Buffer;
    if (fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 100_000) {
      pcm = execFileSync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-i',
          mp3Path,
          '-f',
          's16le',
          '-acodec',
          'pcm_s16le',
          '-ac',
          '1',
          '-ar',
          String(SAMPLE_RATE),
          'pipe:1',
        ],
        { maxBuffer: 256 * 1024 * 1024 }
      );
      console.log(
        `  [REUSE] ${mp3Name} (${(pcm.length / BYTES_PER_SEC).toFixed(2)}s)`
      );
    } else {
      pcm = await synthesizeText(
        spokenText,
        `Jilid3_Part${part.numberLabel}`,
        partModel
      );
      const wavPath = path.join(CACHE_DIR, `j3_part_${part.numberLabel}.wav`);
      fs.writeFileSync(wavPath, buildWav([pcm]));
      encodeMp3(wavPath, mp3Path);
    }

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
  const masterWavPath = path.join(CACHE_DIR, 'jilid_3_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'jilid-3-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== JILID 3 MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/jilid3EmbeddedData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const JILID_3_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH_J3}';
export const JILID_3_MASTER_MP3_URL = '/assets/audio/jilid-3-lengkap.mp3';
export const JILID_3_MASTER_DURATION_SEC = ${masterDurSec};
export const JILID_3_MASTER_SIZE_BYTES = ${masterStat.size};

export const JILID_3_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const JILID_3_EMBEDDED_VOLUME: VolumeRecord = {
  id: 3,
  category: 'volume',
  topicTag: null,
  hasArabic: true,
  title: 'Akhlak Keseharian',
  subtitle: 'Ringkasan Ihya’ ‘Ulumiddin Jilid 3 karya Imam al-Ghazali',
  pdfName: 'Narasi_Akhlak_Keseharian_dengan_Teks_Arab.pdf',
  pdfUrl: JILID_3_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 8,
  embeddedMasterMp3Url: JILID_3_MASTER_MP3_URL,
  embeddedMasterDurationSec: JILID_3_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: JILID_3_MASTER_SIZE_BYTES,
  chapters: JILID_3_EMBEDDED_CHAPTERS,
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
