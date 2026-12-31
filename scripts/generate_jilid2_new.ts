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

const MODEL = process.env.TTS_MODEL || 'gemini-3.1-flash-tts-preview';
const VOICE = 'Charon';
const STYLE_PROMPT =
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk pembacaan materi keislaman. Apabila menemukan tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, beri jeda sekitar 550 ms di setiap paragraf baru untuk ruang bernapas dan perenungan, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);
const INTER_PART_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 22000;

const CACHE_DIR = '/tmp/jilid2_new_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH_J2 =
  '/assets/aistudio/Bab_2_Rahasia_Ibadah_50d8153e.pdf';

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
    title: 'Pembuka, Bersuci, dan Shalat',
    displayParagraphs: [
      'Rahasia Ibadah',
      'Ringkasan Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Saya mau mengajak kita semua bertanya, dan jawab dengan jujur. Shalat kita yang terakhir tadi, berapa lama hati kita benar-benar hadir? Satu rakaat penuh? Setengahnya? Atau badan menghadap kiblat, sementara pikiran sibuk di pasar, di kantor, di layar ponsel?',
      'Kita sudah lama beribadah. Kita hafal gerakannya, hafal bacaannya, tahu syarat dan rukunnya. Tetapi ibadah punya dua sisi. Ada raganya, ada ruhnya. Raga tanpa ruh, kita semua tahu namanya apa.',
      'Di sinilah jilid kedua Ihya’ ‘Ulumiddin berbicara. Temanya rahasia ibadah: bersuci, shalat, zakat, puasa, haji, membaca Al-Qur’an, dzikir dan doa, serta menghidupkan waktu. Imam al-Ghazali tidak menyuruh kita meninggalkan tata cara lahir. Justru tata cara itu beliau jelaskan. Tetapi beliau menolak kalau kita berhenti di sana.',
      'Mari kita masuk satu per satu, dengan tenang.',
      'Bersuci: bukan sekadar air',
      'Semua dimulai dari bersuci. Nabi bersabda bahwa bersuci adalah separuh iman. Kalau separuh iman, mungkinkah maksudnya hanya membasuh wajah dan tangan?',
      'Imam al-Ghazali menjelaskan bahwa bersuci itu bertingkat empat. Pertama, menyucikan lahir dari hadas, najis, dan kotoran. Kedua, menyucikan anggota badan dari dosa. Ketiga, menyucikan hati dari akhlak tercela. Keempat, menyucikan batin terdalam dari segala yang memalingkan dari Allah.',
      'Coba perhatikan. Kita bisa sangat teliti soal percikan najis di ujung celana, tetapi santai sekali dengan dengki yang menetap di dada. Kita ulang wudhu karena ragu, tetapi tidak pernah mengulang ucapan yang melukai orang. Ada yang terbalik di sini.',
      'Maka saat berwudhu, jadikan ia latihan. Ketika air membasuh tangan, ingat apa yang sudah disentuh tangan itu. Ketika membasuh wajah, ingat apa yang sudah dipandang mata. Dan jangan berlebihan. Nabi mencela orang yang melampaui batas dalam bersuci. Yang dicari adalah kesempurnaan, bukan was-was.',
      'Adab kebersihan pun diajarkan sampai hal kecil, termasuk tidak mengotori air yang tergenang dan tempat orang berkumpul. Artinya, kesucian kita tidak boleh menjadi gangguan bagi orang lain.',
      'Kitab ini juga membahas membersihkan diri dari kotoran yang menempel di tubuh, seperti merawat gigi, kuku, dan rambut. Kelihatannya sepele. Tetapi orang yang hendak menghadap Allah selayaknya datang dalam keadaan pantas, dan orang yang berdiri di sampingnya di masjid tidak terganggu. Agama kita mengurus hati, dan tetap memperhatikan badan.',
      'Shalat: percakapan dengan Allah',
      'Sekarang shalat. Imam al-Ghazali menyebutnya munajat, percakapan seorang hamba dengan Tuhannya. Pertanyaannya sederhana: pantaskah bercakap-cakap sambil melamun? Kepada atasan saja kita tidak berani.',
      '‘Aisyah radhiyallahu ‘anha menuturkan bahwa Rasulullah biasa berbincang dengan keluarganya, tetapi ketika waktu shalat tiba, seakan-akan beliau tidak mengenal mereka, karena perhatiannya tertuju kepada keagungan Allah.',
      'Lalu bagaimana menghidupkan shalat? Ada enam bekal batin. Catat baik-baik.',
      'Pertama, hadirnya hati. Hati tidak sibuk dengan selain yang sedang kita kerjakan dan ucapkan. Ingat, hati tidak pernah kosong. Kalau ia tidak hadir dalam shalat, ia sedang hadir di tempat lain.',
      'Kedua, paham. Kita mengerti apa yang kita baca. Bisa jadi bertahun-tahun kita meminta petunjuk dalam surah Al-Fatihah tanpa merasa sedang meminta.',
      'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
      'QS. Al-Fatihah [1]: 6',
      'Ketiga, pengagungan. Kita sadar sedang berdiri di hadapan siapa. Ia tumbuh dari mengenal kebesaran Allah dan kelemahan diri sendiri.',
      'Keempat, rasa gentar. Bukan takut seperti kepada binatang buas, tetapi segan yang lahir dari mengetahui kekuasaan-Nya.',
      'Kelima, harap. Kita berharap shalat ini diterima, betapa pun banyak kurangnya.',
      'Keenam, malu. Malu karena dosa kita banyak, sementara nikmat-Nya tidak pernah berhenti.',
      'Bagaimana praktiknya? Sebelum takbir, berhentilah sejenak. Saat mengucap Allahu akbar, tanyakan: benarkah Allah paling besar di hati saya sekarang? Saat rukuk, rendahkan juga kesombongan. Saat sujud, letakkan di tanah bagian tubuh yang paling kita muliakan, dan sadari dari tanah kita berasal.',
      'Lalu bagaimana dengan gangguan? Imam al-Ghazali mengajarkan: cari sumbernya. Kalau ada benda, urusan, atau keinginan yang terus merebut hati, jangan hanya diusir saat shalat. Selesaikan dari akarnya. Orang-orang saleh terdahulu sangat serius. Abu Thalhah pernah terganggu dalam shalatnya karena kebunnya, lalu ia menyedekahkan kebun itu. Kita mungkin belum sanggup sejauh itu. Tetapi sanggupkah sekadar meletakkan ponsel di ruangan lain?',
      'Shalat juga punya sisi kebersamaan. Ada keutamaan berjamaah, ada tanggung jawab imam, ketertiban makmum, serta persiapan hari Jumat dengan mandi, berangkat lebih awal, dan mengisinya dengan amal. Shalat mendidik kita untuk rapi, serempak, dan tidak mendahului pemimpin.',
      'Perhatikan juga adzan. Itu panggilan, bukan sekadar penanda jam. Jawablah kalimat muadzin, lalu berdoa sesudahnya. Orang yang menyambut panggilan sejak awal akan masuk shalat dengan hati yang sudah disiapkan. Sebaliknya, kalau kita datang tergesa-gesa dari urusan yang belum dilepaskan, jangan heran bila urusan itu ikut takbir bersama kita. Jadi beri jarak. Wudhu dengan tenang, berjalan dengan tenang, duduk sejenak, baru berdiri menghadap.',
    ],
    spokenParagraphs: [
      'Rahasia Ibadah.',
      'Ringkasan Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Saya mau mengajak kita semua bertanya, dan jawab dengan jujur. Shalat kita yang terakhir tadi, berapa lama hati kita benar-benar hadir? Satu rakaat penuh? Setengahnya? Atau badan menghadap kiblat, sementara pikiran sibuk di pasar, di kantor, di layar ponsel?',
      'Kita sudah lama beribadah. Kita hafal gerakannya, hafal bacaannya, tahu syarat dan rukunnya. Tetapi ibadah punya dua sisi. Ada raganya, ada ruhnya. Raga tanpa ruh, kita semua tahu namanya apa.',
      'Di sinilah jilid kedua Ihya’ ‘Ulumiddin berbicara. Temanya rahasia ibadah: bersuci, shalat, zakat, puasa, haji, membaca Al-Qur’an, dzikir dan doa, serta menghidupkan waktu. Imam al-Ghazali tidak menyuruh kita meninggalkan tata cara lahir. Justru tata cara itu beliau jelaskan. Tetapi beliau menolak kalau kita berhenti di sana.',
      'Mari kita masuk satu per satu, dengan tenang.',
      'Bersuci: bukan sekadar air.',
      'Semua dimulai dari bersuci. Nabi bersabda bahwa bersuci adalah separuh iman. Kalau separuh iman, mungkinkah maksudnya hanya membasuh wajah dan tangan?',
      'Imam al-Ghazali menjelaskan bahwa bersuci itu bertingkat empat. Pertama, menyucikan lahir dari hadas, najis, dan kotoran. Kedua, menyucikan anggota badan dari dosa. Ketiga, menyucikan hati dari akhlak tercela. Keempat, menyucikan batin terdalam dari segala yang memalingkan dari Allah.',
      'Coba perhatikan. Kita bisa sangat teliti soal percikan najis di ujung celana, tetapi santai sekali dengan dengki yang menetap di dada. Kita ulang wudhu karena ragu, tetapi tidak pernah mengulang ucapan yang melukai orang. Ada yang terbalik di sini.',
      'Maka saat berwudhu, jadikan ia latihan. Ketika air membasuh tangan, ingat apa yang sudah disentuh tangan itu. Ketika membasuh wajah, ingat apa yang sudah dipandang mata. Dan jangan berlebihan. Nabi mencela orang yang melampaui batas dalam bersuci. Yang dicari adalah kesempurnaan, bukan was-was.',
      'Adab kebersihan pun diajarkan sampai hal kecil, termasuk tidak mengotori air yang tergenang dan tempat orang berkumpul. Artinya, kesucian kita tidak boleh menjadi gangguan bagi orang lain.',
      'Kitab ini juga membahas membersihkan diri dari kotoran yang menempel di tubuh, seperti merawat gigi, kuku, dan rambut. Kelihatannya sepele. Tetapi orang yang hendak menghadap Allah selayaknya datang dalam keadaan pantas, dan orang yang berdiri di sampingnya di masjid tidak terganggu. Agama kita mengurus hati, dan tetap memperhatikan badan.',
      'Shalat: percakapan dengan Allah.',
      'Sekarang shalat. Imam al-Ghazali menyebutnya munajat, percakapan seorang hamba dengan Tuhannya. Pertanyaannya sederhana: pantaskah bercakap-cakap sambil melamun? Kepada atasan saja kita tidak berani.',
      '‘Aisyah radhiyallahu ‘anha menuturkan bahwa Rasulullah biasa berbincang dengan keluarganya, tetapi ketika waktu shalat tiba, seakan-akan beliau tidak mengenal mereka, karena perhatiannya tertuju kepada keagungan Allah.',
      'Lalu bagaimana menghidupkan shalat? Ada enam bekal batin. Catat baik-baik.',
      'Pertama, hadirnya hati. Hati tidak sibuk dengan selain yang sedang kita kerjakan dan ucapkan. Ingat, hati tidak pernah kosong. Kalau ia tidak hadir dalam shalat, ia sedang hadir di tempat lain.',
      'Kedua, paham. Kita mengerti apa yang kita baca. Bisa jadi bertahun-tahun kita meminta petunjuk dalam surah Al-Fatihah tanpa merasa sedang meminta.',
      'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
      'Surah Al-Fatihah ayat 6.',
      'Ketiga, pengagungan. Kita sadar sedang berdiri di hadapan siapa. Ia tumbuh dari mengenal kebesaran Allah dan kelemahan diri sendiri.',
      'Keempat, rasa gentar. Bukan takut seperti kepada binatang buas, tetapi segan yang lahir dari mengetahui kekuasaan-Nya.',
      'Kelima, harap. Kita berharap shalat ini diterima, betapa pun banyak kurangnya.',
      'Keenam, malu. Malu karena dosa kita banyak, sementara nikmat-Nya tidak pernah berhenti.',
      'Bagaimana praktiknya? Sebelum takbir, berhentilah sejenak. Saat mengucap Allahu akbar, tanyakan: benarkah Allah paling besar di hati saya sekarang? Saat rukuk, rendahkan juga kesombongan. Saat sujud, letakkan di tanah bagian tubuh yang paling kita muliakan, dan sadari dari tanah kita berasal.',
      'Lalu bagaimana dengan gangguan? Imam al-Ghazali mengajarkan: cari sumbernya. Kalau ada benda, urusan, atau keinginan yang terus merebut hati, jangan hanya diusir saat shalat. Selesaikan dari akarnya. Orang-orang saleh terdahulu sangat serius. Abu Thalhah pernah terganggu dalam shalatnya karena kebunnya, lalu ia menyedekahkan kebun itu. Kita mungkin belum sanggup sejauh itu. Tetapi sanggupkah sekadar meletakkan ponsel di ruangan lain?',
      'Shalat juga punya sisi kebersamaan. Ada keutamaan berjamaah, ada tanggung jawab imam, ketertiban makmum, serta persiapan hari Jumat dengan mandi, berangkat lebih awal, dan mengisinya dengan amal. Shalat mendidik kita untuk rapi, serempak, dan tidak mendahului pemimpin.',
      'Perhatikan juga adzan. Itu panggilan, bukan sekadar penanda jam. Jawablah kalimat muadzin, lalu berdoa sesudahnya. Orang yang menyambut panggilan sejak awal akan masuk shalat dengan hati yang sudah disiapkan. Sebaliknya, kalau kita datang tergesa-gesa dari urusan yang belum dilepaskan, jangan heran bila urusan itu ikut takbir bersama kita. Jadi beri jarak. Wudhu dengan tenang, berjalan dengan tenang, duduk sejenak, baru berdiri menghadap.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Zakat, Sedekah, Puasa, dan Haji',
    displayParagraphs: [
      'Zakat dan sedekah: membersihkan cinta harta',
      'Pindah ke zakat. Ini ujian yang terasa di dompet. Lisan mudah berkata cinta kepada Allah. Buktinya, apakah harta rela berpindah tangan karena-Nya?',
      'Imam al-Ghazali menggambarkan tiga golongan. Ada yang menyerahkan hartanya habis-habisan di jalan Allah, seperti Abu Bakar. Ada yang menahan hartanya untuk kebutuhan, lalu mengeluarkannya setiap kali ada yang memerlukan, tidak berhenti di kadar zakat. Ada pula yang membayar tepat sebatas kewajiban, tidak lebih, tidak kurang. Itu sah, tetapi itu tingkat paling bawah. Kita di mana?',
      'Adabnya jelas. Luruskan niat. Segerakan, jangan menunggu ditagih. Berikan dari harta yang halal dan baik. Al-Qur’an menegur orang yang memberikan sesuatu yang ia sendiri enggan menerimanya. Baju yang sudah tidak layak, makanan yang hampir basi, itu membersihkan lemari, belum tentu membersihkan hati.',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا أَنْفِقُوا مِنْ طَيِّبَاتِ مَا كَسَبْتُمْ وَمِمَّا أَخْرَجْنَا لَكُمْ مِنَ الْأَرْضِ ۖ وَلَا تَيَمَّمُوا الْخَبِيثَ مِنْهُ تُنْفِقُونَ وَلَسْتُمْ بِآخِذِيهِ إِلَّا أَنْ تُغْمِضُوا فِيهِ ۚ وَاعْلَمُوا أَنَّ اللَّهَ غَنِيٌّ حَمِيدٌ',
      'QS. Al-Baqarah [2]: 267',
      'Jangan diungkit dan jangan dipamerkan. Dalam kelompok yang mendapat naungan Allah, ada orang yang bersedekah begitu tersembunyi, seakan tangan kirinya tidak tahu apa yang diberikan tangan kanannya. Menyembunyikan sedekah menjaga dua hati sekaligus: hati kita dari riya’, dan hati penerima dari rasa malu.',
      'Zakat pun harus sampai kepada yang berhak, delapan golongan yang disebut Al-Qur’an, di antaranya fakir, miskin, mualaf, dan orang yang terlilit utang. Perhatikan pula mereka yang menjaga kehormatan dan tidak meminta-minta. Mereka sering tidak terlihat, padahal sangat membutuhkan. Carilah mereka.',
      'إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ وَالْعَامِلِينَ عَلَيْهَا وَالْمُؤَلَّفَةِ قُلُوبُهُمْ وَفِي الرِّقَابِ وَالْغَارِمِينَ وَفِي سَبِيلِ اللَّهِ وَابْنِ السَّبِيلِ ۖ فَرِيضَةً مِنَ اللَّهِ ۗ وَاللَّهُ عَلِيمٌ حَكِيمٌ',
      'QS. At-Taubah [9]: 60',
      'Di luar zakat ada sedekah sunnah, dan pintunya luas sekali. Makanan, pakaian, bantuan kepada tetangga. Orang yang memberi jangan merasa lebih tinggi. Justru si penerima sedang membantu kita melepaskan penyakit kikir. Dan orang yang menerima hendaknya bersyukur kepada Allah, berterima kasih kepada pemberi, serta mengambil sesuai kebutuhan. Tangan yang memberi dan tangan yang menerima sama-sama punya adab.',
      'Puasa: yang berpuasa bukan hanya perut',
      'Puasa istimewa. Dalam hadis qudsi Allah berfirman bahwa puasa itu untuk-Ku, dan Aku sendiri yang membalasnya. Mengapa? Karena puasa sulit dipamerkan. Orang tidak bisa melihat apakah kita diam-diam seteguk minum. Yang tahu hanya Allah.',
      'Imam al-Ghazali membagi puasa menjadi tiga tingkat. Puasa orang umum: menahan makan, minum, dan syahwat. Puasa orang khusus: ditambah menahan pendengaran, penglihatan, lisan, tangan, kaki, dan seluruh anggota dari dosa. Puasa yang paling khusus: hati pun berpuasa dari pikiran yang menjauhkan dari Allah.',
      'Untuk naik dari tingkat pertama, jaga pandangan. Jaga lisan dari dusta, gunjingan, dan pertengkaran. Jaga telinga, sebab yang haram diucapkan tidak pantas dinikmati untuk didengar. Jaga tangan, termasuk jari yang mengetik. Saat berbuka, jangan balas dendam kepada makanan. Sesudahnya, biarkan hati berada di antara takut dan harap: diterimakah puasa saya?',
      'Sebab kalau siang menahan lapar lalu malam makan dua kali lipat, di mana latihannya? Puasa dimaksudkan untuk melemahkan dorongan nafsu, bukan sekadar memindahkan jam makan.',
      'Bayangkan orang yang seharian tidak minum, tetapi lisannya terus menguliti aib tetangga. Perutnya taat, lidahnya tidak. Atau yang menahan lapar sambil menghabiskan sore dengan tontonan yang mengotori mata. Fikih menjawab soal sah atau batal. Imam al-Ghazali mengajak kita melangkah lebih jauh: setelah sah, apakah puasa itu mengubah kita? Selesai Ramadhan, adakah satu kebiasaan buruk yang benar-benar kita tinggalkan?',
      'Haji: latihan pulang',
      'Haji adalah perjalanan badan, harta, dan hati. Imam al-Ghazali menjelaskan syarat, rukun, wajib, larangan, sampai adabnya. Di balik itu semua ada makna yang perlu kita resapi.',
      'Bekal haji harus halal, dan niatnya bersih dari keinginan disebut atau dipuji. Ketika meninggalkan rumah, ingatlah bahwa suatu hari kita akan pergi dan tidak kembali. Dua helai kain ihram mengingatkan pada kain kafan. Gelar, pangkat, dan merek ditanggalkan.',
      'Talbiyah adalah jawaban atas panggilan. Ucapkan dengan gentar dan harap. Thawaf mengajarkan bahwa hidup harus berpusat kepada Allah, bukan kepada diri. Wukuf di Arafah, lautan manusia berdiri dan memohon, menghadirkan bayangan padang mahsyar. Melempar jumrah adalah pernyataan perang kepada bisikan setan.',
      'Dan bagi yang belum berangkat, pelajarannya tetap berlaku. Hati bisa mulai belajar menanggalkan kesombongan hari ini. Bagi yang sudah haji, ukurannya bukan panggilan “Pak Haji”, melainkan akhlak yang berubah sepulangnya.',
    ],
    spokenParagraphs: [
      'Zakat dan sedekah: membersihkan cinta harta.',
      'Pindah ke zakat. Ini ujian yang terasa di dompet. Lisan mudah berkata cinta kepada Allah. Buktinya, apakah harta rela berpindah tangan karena-Nya?',
      'Imam al-Ghazali menggambarkan tiga golongan. Ada yang menyerahkan hartanya habis-habisan di jalan Allah, seperti Abu Bakar. Ada yang menahan hartanya untuk kebutuhan, lalu mengeluarkannya setiap kali ada yang memerlukan, tidak berhenti di kadar zakat. Ada pula yang membayar tepat sebatas kewajiban, tidak lebih, tidak kurang. Itu sah, tetapi itu tingkat paling bawah. Kita di mana?',
      'Adabnya jelas. Luruskan niat. Segerakan, jangan menunggu ditagih. Berikan dari harta yang halal dan baik. Al-Qur’an menegur orang yang memberikan sesuatu yang ia sendiri enggan menerimanya. Baju yang sudah tidak layak, makanan yang hampir basi, itu membersihkan lemari, belum tentu membersihkan hati.',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا أَنْفِقُوا مِنْ طَيِّبَاتِ مَا كَسَبْتُمْ وَمِمَّا أَخْرَجْنَا لَكُمْ مِنَ الْأَرْضِ ۖ وَلَا تَيَمَّمُوا الْخَبِيثَ مِنْهُ تُنْفِقُونَ وَلَسْتُمْ بِآخِذِيهِ إِلَّا أَنْ تُغْمِضُوا فِيهِ ۚ وَاعْلَمُوا أَنَّ اللَّهَ غَنِيٌّ حَمِيدٌ',
      'Surah Al-Baqarah ayat 267.',
      'Jangan diungkit dan jangan dipamerkan. Dalam kelompok yang mendapat naungan Allah, ada orang yang bersedekah begitu tersembunyi, seakan tangan kirinya tidak tahu apa yang diberikan tangan kanannya. Menyembunyikan sedekah menjaga dua hati sekaligus: hati kita dari riya’, dan hati penerima dari rasa malu.',
      'Zakat pun harus sampai kepada yang berhak, delapan golongan yang disebut Al-Qur’an, di antaranya fakir, miskin, mualaf, dan orang yang terlilit utang. Perhatikan pula mereka yang menjaga kehormatan dan tidak meminta-minta. Mereka sering tidak terlihat, padahal sangat membutuhkan. Carilah mereka.',
      'إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ وَالْعَامِلِينَ عَلَيْهَا وَالْمُؤَلَّفَةِ قُلُوبُهُمْ وَفِي الرِّقَابِ وَالْغَارِمِينَ وَفِي سَبِيلِ اللَّهِ وَابْنِ السَّبِيلِ ۖ فَرِيضَةً مِنَ اللَّهِ ۗ وَاللَّهُ عَلِيمٌ حَكِيمٌ',
      'Surah At-Taubah ayat 60.',
      'Di luar zakat ada sedekah sunnah, dan pintunya luas sekali. Makanan, pakaian, bantuan kepada tetangga. Orang yang memberi jangan merasa lebih tinggi. Justru si penerima sedang membantu kita melepaskan penyakit kikir. Dan orang yang menerima hendaknya bersyukur kepada Allah, berterima kasih kepada pemberi, serta mengambil sesuai kebutuhan. Tangan yang memberi dan tangan yang menerima sama-sama punya adab.',
      'Puasa: yang berpuasa bukan hanya perut.',
      'Puasa istimewa. Dalam hadis qudsi Allah berfirman bahwa puasa itu untuk-Ku, dan Aku sendiri yang membalasnya. Mengapa? Karena puasa sulit dipamerkan. Orang tidak bisa melihat apakah kita diam-diam seteguk minum. Yang tahu hanya Allah.',
      'Imam al-Ghazali membagi puasa menjadi tiga tingkat. Puasa orang umum: menahan makan, minum, dan syahwat. Puasa orang khusus: ditambah menahan pendengaran, penglihatan, lisan, tangan, kaki, dan seluruh anggota dari dosa. Puasa yang paling khusus: hati pun berpuasa dari pikiran yang menjauhkan dari Allah.',
      'Untuk naik dari tingkat pertama, jaga pandangan. Jaga lisan dari dusta, gunjingan, dan pertengkaran. Jaga telinga, sebab yang haram diucapkan tidak pantas dinikmati untuk didengar. Jaga tangan, termasuk jari yang mengetik. Saat berbuka, jangan balas dendam kepada makanan. Sesudahnya, biarkan hati berada di antara takut dan harap: diterimakah puasa saya?',
      'Sebab kalau siang menahan lapar lalu malam makan dua kali lipat, di mana latihannya? Puasa dimaksudkan untuk melemahkan dorongan nafsu, bukan sekadar memindahkan jam makan.',
      'Bayangkan orang yang seharian tidak minum, tetapi lisannya terus menguliti aib tetangga. Perutnya taat, lidahnya tidak. Atau yang menahan lapar sambil menghabiskan sore dengan tontonan yang mengotori mata. Fikih menjawab soal sah atau batal. Imam al-Ghazali mengajak kita melangkah lebih jauh: setelah sah, apakah puasa itu mengubah kita? Selesai Ramadhan, adakah satu kebiasaan buruk yang benar-benar kita tinggalkan?',
      'Haji: latihan pulang.',
      'Haji adalah perjalanan badan, harta, dan hati. Imam al-Ghazali menjelaskan syarat, rukun, wajib, larangan, sampai adabnya. Di balik itu semua ada makna yang perlu kita resapi.',
      'Bekal haji harus halal, dan niatnya bersih dari keinginan disebut atau dipuji. Ketika meninggalkan rumah, ingatlah bahwa suatu hari kita akan pergi dan tidak kembali. Dua helai kain ihram mengingatkan pada kain kafan. Gelar, pangkat, dan merek ditanggalkan.',
      'Talbiyah adalah jawaban atas panggilan. Ucapkan dengan gentar dan harap. Thawaf mengajarkan bahwa hidup harus berpusat kepada Allah, bukan kepada diri. Wukuf di Arafah, lautan manusia berdiri dan memohon, menghadirkan bayangan padang mahsyar. Melempar jumrah adalah pernyataan perang kepada bisikan setan.',
      'Dan bagi yang belum berangkat, pelajarannya tetap berlaku. Hati bisa mulai belajar menanggalkan kesombongan hari ini. Bagi yang sudah haji, ukurannya bukan panggilan “Pak Haji”, melainkan akhlak yang berubah sepulangnya.',
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Al-Qur’an, Dzikir, Doa, Menghidupkan Waktu, dan Penutup',
    displayParagraphs: [
      'Al-Qur’an: dibaca, lalu membaca kita',
      'Berikutnya, Al-Qur’an. Adab lahirnya: bersuci, duduk dengan hormat, membaca dengan tartil, memperindah suara, dan tidak terburu-buru. Untuk khatam, waktu yang dipandang ideal dalam kitab ini antara tiga hari sampai satu pekan bagi yang mampu. Tetapi jangan kejar angka sampai kehilangan makna.',
      'Sebagian orang saleh mengulang satu ayat berkali-kali dalam shalat malam dan tidak pindah sebelum memahaminya. Bandingkan dengan kita yang sering bertanya, “Sudah sampai juz berapa?”, dan jarang bertanya, “Ayat tadi menyuruh saya berbuat apa?”',
      'Adab batinnya: agungkan Dzat yang berfirman, hadirkan hati, renungkan, pahami, dan rasakan bahwa ayat itu berbicara kepada kita. Ketika membaca ancaman, jangan langsung menunjuk orang lain. Ketika membaca perintah, anggap surat itu dialamatkan kepada kita.',
      'Imam al-Ghazali mengumpamakan hati seperti cermin, dan nafsu dunia seperti debu di atasnya. Semakin tebal debunya, semakin kabur cahaya kebenaran. Jadi kalau Al-Qur’an terasa tidak menyentuh, jangan salahkan ayatnya. Bersihkan cerminnya.',
      'Kitab ini juga mengingatkan agar tidak gegabah menafsirkan Al-Qur’an menurut selera sendiri. Merenung itu dianjurkan, dan pemahaman bisa terus mendalam. Tetapi jangan sampai kita lebih dulu punya keinginan, lalu mencari ayat untuk membenarkannya. Datanglah ke Al-Qur’an sebagai murid, bukan sebagai hakim. Belajarlah kepada yang berilmu, lalu renungkan dengan hati yang jujur.',
      'Dzikir, doa, dan istighfar',
      'Allah berfirman, ingatlah kepada-Ku, niscaya Aku ingat kepadamu. Berhentilah sebentar pada janji itu. Kita senang sekali kalau diingat orang penting. Ini diingat oleh Pencipta langit dan bumi.',
      'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
      'QS. Al-Baqarah [2]: 152',
      'Dzikir tidak menunggu kita saleh. Mulailah dari lisan, lalu ajak hati menyusul. Majelis yang mengingat Allah pun dinaungi keberkahan.',
      'Doa adalah pengakuan bahwa kita lemah. Berdoalah dengan yakin, dengan rendah hati, dan jangan tergesa menuntut hasil. Bersihkan juga jalannya: bertaubat, dan kembalikan hak orang yang masih ada pada kita.',
      'Soal dosa, jangan putus asa. Al-Qur’an memuji orang yang setelah berbuat keji atau menzalimi diri segera mengingat Allah dan memohon ampun. Kesalahan bukan akhir cerita, asal kita mau kembali dan tidak sengaja bertahan di dalamnya.',
      'وَالَّذِينَ إِذَا فَعَلُوا فَاحِشَةً أَوْ ظَلَمُوا أَنْفُسَهُمْ ذَكَرُوا اللَّهَ فَاسْتَغْفَرُوا لِذُنُوبِهِمْ وَمَنْ يَغْفِرُ الذُّنُوبَ إِلَّا اللَّهُ وَلَمْ يُصِرُّوا عَلَىٰ مَا فَعَلُوا وَهُمْ يَعْلَمُونَ',
      'QS. Ali ‘Imran [3]: 135',
      'Menghidupkan waktu dan malam',
      'Imam al-Ghazali mengumpamakan hidup sebagai perjalanan. Tahun adalah tempat pemberhentian, hari adalah jeda, dan setiap detik adalah langkah. Waktu adalah modal, ketaatan adalah keuntungan, hawa nafsu adalah perampok di jalan.',
      'Maka susun hari. Bangun dengan memuji Allah, bersuci, shalat Subuh berjamaah. Tidurlah dalam keadaan suci dan berniat bangun. Lalu ada hadiah di ujung malam: shalat ketika orang lain terlelap. Fudhail bin ‘Iyadh bergembira saat malam tiba karena bisa menyendiri bersama Tuhannya. Kalau belum sanggup lama, mulai dua rakaat. Sedikit tetapi terus-menerus.',
      'Bahkan tidur bisa bernilai. Mu’adz bin Jabal menuturkan bahwa ia memperhitungkan pahala tidurnya sebagaimana ia memperhitungkan pahala saat terjaga. Mengapa bisa? Karena tidurnya diniatkan untuk menguatkan ibadah. Begitu pula bekerja, belajar, dan mengurus keluarga. Luruskan niatnya, jaga batas halalnya, dan jam-jam biasa dalam hidup kita ikut menjadi bernilai.',
      'Jadi, apa rahasia ibadah itu? Hadirnya hati, dan berubahnya perilaku. Bersuci membersihkan, shalat menghadirkan, zakat melepaskan, puasa mengendalikan, haji memulangkan, Al-Qur’an menuntun, dzikir menghidupkan.',
      'Jangan menunggu sempurna. Pilih satu saja mulai hari ini: satu shalat yang benar-benar kita jaga hatinya. Cukup satu dulu, lalu pertahankan.',
      'Semoga Allah menerima ibadah kita, menghidupkan hati kita, dan menutup usia kita dengan kebaikan. Aamiin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Al-Qur’an: dibaca, lalu membaca kita.',
      'Berikutnya, Al-Qur’an. Adab lahirnya: bersuci, duduk dengan hormat, membaca dengan tartil, memperindah suara, dan tidak terburu-buru. Untuk khatam, waktu yang dipandang ideal dalam kitab ini antara tiga hari sampai satu pekan bagi yang mampu. Tetapi jangan kejar angka sampai kehilangan makna.',
      'Sebagian orang saleh mengulang satu ayat berkali-kali dalam shalat malam dan tidak pindah sebelum memahaminya. Bandingkan dengan kita yang sering bertanya, “Sudah sampai juz berapa?”, dan jarang bertanya, “Ayat tadi menyuruh saya berbuat apa?”',
      'Adab batinnya: agungkan Dzat yang berfirman, hadirkan hati, renungkan, pahami, dan rasakan bahwa ayat itu berbicara kepada kita. Ketika membaca ancaman, jangan langsung menunjuk orang lain. Ketika membaca perintah, anggap surat itu dialamatkan kepada kita.',
      'Imam al-Ghazali mengumpamakan hati seperti cermin, dan nafsu dunia seperti debu di atasnya. Semakin tebal debunya, semakin kabur cahaya kebenaran. Jadi kalau Al-Qur’an terasa tidak menyentuh, jangan salahkan ayatnya. Bersihkan cerminnya.',
      'Kitab ini juga mengingatkan agar tidak gegabah menafsirkan Al-Qur’an menurut selera sendiri. Merenung itu dianjurkan, dan pemahaman bisa terus mendalam. Tetapi jangan sampai kita lebih dulu punya keinginan, lalu mencari ayat untuk membenarkannya. Datanglah ke Al-Qur’an sebagai murid, bukan sebagai hakim. Belajarlah kepada yang berilmu, lalu renungkan dengan hati yang jujur.',
      'Dzikir, doa, dan istighfar.',
      'Allah berfirman, ingatlah kepada-Ku, niscaya Aku ingat kepadamu. Berhentilah sebentar pada janji itu. Kita senang sekali kalau diingat orang penting. Ini diingat oleh Pencipta langit dan bumi.',
      'فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي وَلَا تَكْفُرُونِ',
      'Surah Al-Baqarah ayat 152.',
      'Dzikir tidak menunggu kita saleh. Mulailah dari lisan, lalu ajak hati menyusul. Majelis yang mengingat Allah pun dinaungi keberkahan.',
      'Doa adalah pengakuan bahwa kita lemah. Berdoalah dengan yakin, dengan rendah hati, dan jangan tergesa menuntut hasil. Bersihkan juga jalannya: bertaubat, dan kembalikan hak orang yang masih ada pada kita.',
      'Soal dosa, jangan putus asa. Al-Qur’an memuji orang yang setelah berbuat keji atau menzalimi diri segera mengingat Allah dan memohon ampun. Kesalahan bukan akhir cerita, asal kita mau kembali dan tidak sengaja bertahan di dalamnya.',
      'وَالَّذِينَ إِذَا فَعَلُوا فَاحِشَةً أَوْ ظَلَمُوا أَنْفُسَهُمْ ذَكَرُوا اللَّهَ فَاسْتَغْفَرُوا لِذُنُوبِهِمْ وَمَنْ يَغْفِرُ الذُّنُوبَ إِلَّا اللَّهُ وَلَمْ يُصِرُّوا عَلَىٰ مَا فَعَلُوا وَهُمْ يَعْلَمُونَ',
      'Surah Ali ‘Imran ayat 135.',
      'Menghidupkan waktu dan malam.',
      'Imam al-Ghazali mengumpamakan hidup sebagai perjalanan. Tahun adalah tempat pemberhentian, hari adalah jeda, dan setiap detik adalah langkah. Waktu adalah modal, ketaatan adalah keuntungan, hawa nafsu adalah perampok di jalan.',
      'Maka susun hari. Bangun dengan memuji Allah, bersuci, shalat Subuh berjamaah. Tidurlah dalam keadaan suci dan berniat bangun. Lalu ada hadiah di ujung malam: shalat ketika orang lain terlelap. Fudhail bin ‘Iyadh bergembira saat malam tiba karena bisa menyendiri bersama Tuhannya. Kalau belum sanggup lama, mulai dua rakaat. Sedikit tetapi terus-menerus.',
      'Bahkan tidur bisa bernilai. Mu’adz bin Jabal menuturkan bahwa ia memperhitungkan pahala tidurnya sebagaimana ia memperhitungkan pahala saat terjaga. Mengapa bisa? Karena tidurnya diniatkan untuk menguatkan ibadah. Begitu pula bekerja, belajar, dan mengurus keluarga. Luruskan niatnya, jaga batas halalnya, dan jam-jam biasa dalam hidup kita ikut menjadi bernilai.',
      'Jadi, apa rahasia ibadah itu? Hadirnya hati, dan berubahnya perilaku. Bersuci membersihkan, shalat menghadirkan, zakat melepaskan, puasa mengendalikan, haji memulangkan, Al-Qur’an menuntun, dzikir menghidupkan.',
      'Jangan menunggu sempurna. Pilih satu saja mulai hari ini: satu shalat yang benar-benar kita jaga hatinya. Cukup satu dulu, lalu pertahankan.',
      'Semoga Allah menerima ibadah kita, menghidupkan hati kita, dan menutup usia kita dengan kebaikan. Aamiin.',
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
    .update(`j2new:${VOICE}:${text}`)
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
      let base64Audio: string | null = null;
      if (MODEL.startsWith('gemini-3.8-')) {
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
        base64Audio = extractAudioBase64(interaction);
      } else {
        const promptText = `Bacakan naskah berikut dalam bahasa Indonesia baku dan fasih sebagai penutur pria dewasa bariton hangat, tenang, berwibawa, dan khidmat. Jika ada tulisan huruf Arab, bacakan langsung sesuai tajwid/tartil yang fasih tanpa mengeja atau menerjemahkan. Beri jeda sejenak sebelum dan sesudah ayat, serta jeda sekitar 550 ms di setiap paragraf baru:\n\n${text}`;
        const resp = await audioAi.models.generateContent({
          model: MODEL,
          contents: [{ parts: [{ text: promptText }] }],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: VOICE },
              },
            },
          },
        });
        const cand = resp.candidates?.[0];
        const part = cand?.content?.parts?.find((p) => p?.inlineData?.data);
        base64Audio = part?.inlineData?.data ?? null;
        if (!base64Audio) {
          console.error(
            `  [DIAG] finishReason=${cand?.finishReason} parts=${JSON.stringify(
              cand?.content?.parts?.map((p) => ({
                hasText: Boolean(p?.text),
                textHead: p?.text?.slice(0, 120),
                mime: p?.inlineData?.mimeType,
              }))
            )}`
          );
        }
      }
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
      if (msg.includes('404') || msg.includes('not found') || msg.includes('not supported')) {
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

  // Phase 1: Synthesize all parts into cache first so existing MP3s are untouched on quota error
  const pcmList: Buffer[] = [];
  for (const part of PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Jilid2_Part${part.numberLabel}`);
    pcmList.push(pcm);
  }

  // Phase 2: All parts ready -> write MP3 files + TS module atomically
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

    const wavPath = path.join(CACHE_DIR, `j2_part_${part.numberLabel}.wav`);
    const mp3Name = `jilid-2-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'jilid_2_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'jilid-2-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== JILID 2 MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/jilid2EmbeddedData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const JILID_2_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH_J2}';
export const JILID_2_MASTER_MP3_URL = '/assets/audio/jilid-2-lengkap.mp3';
export const JILID_2_MASTER_DURATION_SEC = ${masterDurSec};
export const JILID_2_MASTER_SIZE_BYTES = ${masterStat.size};

export const JILID_2_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const JILID_2_EMBEDDED_VOLUME: VolumeRecord = {
  id: 2,
  category: 'volume',
  topicTag: null,
  hasArabic: true,
  title: 'Rahasia Ibadah',
  subtitle: 'Ringkasan Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: 'Bab_2_Rahasia_Ibadah.pdf',
  pdfUrl: JILID_2_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 7,
  embeddedMasterMp3Url: JILID_2_MASTER_MP3_URL,
  embeddedMasterDurationSec: JILID_2_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: JILID_2_MASTER_SIZE_BYTES,
  chapters: JILID_2_EMBEDDED_CHAPTERS,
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
