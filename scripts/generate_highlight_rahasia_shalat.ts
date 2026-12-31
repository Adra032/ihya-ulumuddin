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

const MODEL = 'gemini-3.8-flash-tts';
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

const CACHE_DIR = '/tmp/pilihan_shalat_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/2d_Narasi_20_Menit_Intisari_Rahasia_Shalat_17e36947.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const RAHASIA_SHALAT_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Pembuka, Panggilan Adzan, Amalan Lahir, dan Enam Makna Batin',
    displayParagraphs: [
      'Narasi 20 Menit: Intisari Rahasia Shalat',
      'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali.',
      '1. Pembuka',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Sehari lima kali kita berdiri menghadap Allah. Setahun, lebih dari seribu delapan ratus kali. Pertanyaannya: dari sebanyak itu, berapa yang benar-benar kita hadiri? Badan kita ada. Lisan kita bergerak. Tetapi hati kita, ke mana perginya?',
      'Imam al-Ghazali menamai pembahasan ini asrar ash-shalah (أَسْرَارُ الصَّلَاةِ), rahasia-rahasia shalat. Rahasia di sini bukan ilmu gaib dan bukan bacaan tambahan yang disembunyikan. Rahasia itu adalah ruh di balik gerakan.',
      'Ash-shalah (الصَّلَاةُ) secara bahasa berarti doa. Dalam syariat, ia ibadah berupa ucapan dan perbuatan, dibuka dengan takbir dan ditutup dengan salam. Al-Ghazali menekankan satu sisi yang sering kita lupakan: shalat adalah munajat (مُنَاجَاة), percakapan yang akrab dan penuh hormat antara hamba dan Tuhannya.',
      'Kita akan membahas keutamaannya, amalan lahirnya, ruh batinnya, obat bagi hati yang lalai, lalu shalat berjamaah, Jumat, dan shalat sunnah. Mari duduk tenang, dan dengarkan untuk diri sendiri.',
      '2. Panggilan dan keutamaan',
      'Shalat dimulai sebelum takbir. Ia dimulai dari adzan (أَذَان), pemberitahuan sekaligus panggilan. Al-Ghazali mengajak kita menjawab kalimat muadzin. Saat ia menyeru hayya ‘alash shalah (حَيَّ عَلَى الصَّلَاةِ), mari menuju shalat, kita mengakui bahwa tidak ada daya dan kekuatan kecuali dengan pertolongan Allah.',
      'Bahkan beliau mengajak kita membayangkan panggilan pada hari kiamat. Kalau hari ini hati gembira dan bergegas menyambut adzan, ada harapan kita menyambut panggilan kelak dengan gembira pula.',
      'Nabi pernah ditanya tentang amal yang paling utama. Beliau menjawab: shalat pada waktunya. Sebaliknya, beliau menyebut pencuri yang paling buruk adalah orang yang mencuri dari shalatnya, yaitu yang tidak menyempurnakan rukuk dan sujudnya. Kita marah kalau dompet dicuri. Pernahkah kita gelisah karena shalat kita, kita curi sendiri?',
      'Lalu ada kemuliaan sujud (سُجُود). Seorang sahabat ingin menemani Nabi di surga. Beliau berpesan agar ia membantu dengan memperbanyak sujud. Di saat dahi menyentuh tanah, justru di situlah seorang hamba berada sangat dekat dengan Rabbnya.',
      'Kitab ini juga memberi gambaran yang menggugah. Shalat yang dikerjakan tepat waktu, dengan wudhu, rukuk, dan sujud yang sempurna, naik sebagai cahaya dan mendoakan pemiliknya agar dijaga sebagaimana ia menjaganya. Shalat yang disia-siakan sebaliknya. Maka persoalannya bukan hanya sudah atau belum. Persoalannya: dalam keadaan bagaimana shalat itu kita persembahkan? Kalau memberi hadiah kepada orang yang kita hormati saja kita pilih yang terbaik, apa yang pantas kita hadapkan kepada Allah?',
      'Masjid pun dimuliakan. Ia rumah Allah di bumi. Datanglah dalam keadaan suci, kerjakan tahiyyatul masjid (تَحِيَّةُ الْمَسْجِدِ) sebelum duduk, dan jangan jadikan masjid tempat keasyikan membicarakan urusan dunia.',
      '3. Amalan lahir: kerangka yang harus tegak',
      'Sebelum bicara ruh, tegakkan dulu jasadnya. Ada thaharah (طَهَارَة), bersuci dari hadas dan najis. Ada satrul ‘aurah (سَتْرُ الْعَوْرَةِ), menutup aurat. Ada istiqbalul qiblah (اِسْتِقْبَالُ الْقِبْلَةِ), menghadap kiblat, pada waktu yang telah ditentukan.',
      'Kemudian berdiri, qiyam (قِيَام). Kepala sedikit merunduk, pandangan ke tempat sujud. Lalu niat (نِيَّة), tekad di dalam hati, disertai takbiratul ihram (تَكْبِيرَةُ الْإِحْرَامِ): Allahu akbar (اللَّهُ أَكْبَرُ). Sesudah itu doa istiftah (دُعَاءُ الِاسْتِفْتَاحِ), lalu ta’awwudz (تَعَوُّذ), memohon perlindungan dari setan, lalu Al-Fatihah (الْفَاتِحَة) dengan huruf yang jelas, dan surah sesudahnya.',
      'Berikutnya rukuk (رُكُوع), punggung lurus, membaca subhana rabbiyal ‘azhim (سُبْحَانَ رَبِّيَ الْعَظِيمِ). Bangkit untuk i’tidal (إِعْتِدَال) sambil membaca sami’allahu liman hamidah (سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ). Lalu sujud, membaca subhana rabbiyal a’la (سُبْحَانَ رَبِّيَ الْأَعْلَى). Duduk di antara dua sujud, sujud lagi, hingga tasyahud (تَشَهُّد), shalawat, dan salam (سَلَام).',
      'Satu kata kunci: thuma’ninah (طُمَأْنِينَة), tenang sejenak sampai anggota badan mantap. Jangan seperti orang dikejar. Di dalam kitab ini al-Ghazali merinci dua belas perkara wajib, dan selebihnya adalah sunnah yang menyempurnakan.',
      '4. Ruh shalat: enam makna batin',
      'Sekarang kita masuk ke inti. Allah berfirman dalam surah Thaha ayat 14, dirikanlah shalat untuk mengingat-Ku. Kalau sepanjang shalat kita lupa kepada-Nya, tujuan mana yang tercapai?',
      'Nabi mengingatkan bahwa seseorang selesai shalat, dan yang tercatat baginya hanya sepersepuluhnya, atau sebagian kecil saja. Nilainya sebesar kesadaran yang ia bawa. Maka yang dicari adalah khusyu’ (خُشُوع), tunduk dan tenang, lahir dan batin.',
      'Al-Ghazali merangkum ruhnya dalam enam makna.',
      'Pertama, hudhurul qalb (حُضُورُ الْقَلْبِ), hadirnya hati. Yang dikerjakan dan yang dipikirkan menyatu. Hati tidak pernah menganggur. Kalau tidak hadir di shalat, pasti ia sedang hadir di urusan lain. Kuncinya tekad: yakin bahwa akhirat lebih penting, dan shalat adalah jalan ke sana.',
      'Kedua, tafahhum (تَفَهُّم), memahami. Bisa saja hati hadir bersama bunyi bacaan, tetapi tidak bersama maknanya. Pelajarilah arti yang kita ucapkan, sedikit demi sedikit.',
      'Ketiga, ta’zhim (تَعْظِيم), mengagungkan. Orang bisa paham ucapannya, tetapi tanpa rasa hormat. Pengagungan tumbuh dari dua pengenalan: betapa besar Allah, dan betapa lemah diri kita.',
      'Keempat, haibah (هَيْبَة), rasa gentar yang lahir dari pengagungan. Kita sadar bahwa kekuasaan memberi balasan dan hukuman ada di tangan-Nya.',
      'Kelima, raja’ (رَجَاء), berharap. Takut saja tidak cukup. Kita berharap ibadah yang penuh kekurangan ini tetap diterima oleh Dzat Yang Maha Pemurah.',
      'Keenam, haya’ (حَيَاء), malu. Malu atas dosa, atas nikmat yang tidak disyukuri, dan atas shalat yang masih asal-asalan.',
      'Perhatikan urutannya. Hati hadir, lalu mengerti, lalu mengagungkan, gentar, berharap, dan malu. Kalau anak tangga pertama saja belum kita pijak, mulailah dari sana.',
      'Al-Qur’an melarang mendekati shalat dalam keadaan mabuk sampai kita mengerti apa yang kita ucapkan. Sebagian penafsir yang dikutip dalam kitab ini melihat pelajaran yang lebih luas: ada orang yang tidak minum setetes pun, tetapi mabuk oleh kesibukan dan kegelisahan, sehingga tidak tahu apa yang ia baca. Ukurannya sederhana. Selesai salam, ingatkah kita surah apa yang tadi kita baca?',
      'Aisyah radhiyallahu ‘anha menuturkan bahwa Rasulullah biasa berbincang dan bercanda dengan keluarganya. Namun ketika waktu shalat tiba, seakan-akan beliau tidak mengenal mereka. Ada peralihan yang tegas. Urusan lain ditutup, lalu seluruh perhatian dibuka untuk Allah.',
    ],
    spokenParagraphs: [
      'Jilid 2 Bagian Kedua: Rahasia Shalat.',
      'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali.',
      'Pembuka.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Sehari lima kali kita berdiri menghadap Allah. Setahun, lebih dari seribu delapan ratus kali. Pertanyaannya: dari sebanyak itu, berapa yang benar-benar kita hadiri? Badan kita ada. Lisan kita bergerak. Tetapi hati kita, ke mana perginya?',
      'Imam al-Ghazali menamai pembahasan ini asrar ash-shalah, rahasia-rahasia shalat. Rahasia di sini bukan ilmu gaib dan bukan bacaan tambahan yang disembunyikan. Rahasia itu adalah ruh di balik gerakan.',
      'Ash-shalah secara bahasa berarti doa. Dalam syariat, ia ibadah berupa ucapan dan perbuatan, dibuka dengan takbir dan ditutup dengan salam. Al-Ghazali menekankan satu sisi yang sering kita lupakan: shalat adalah munajat, percakapan yang akrab dan penuh hormat antara hamba dan Tuhannya.',
      'Kita akan membahas keutamaannya, amalan lahirnya, ruh batinnya, obat bagi hati yang lalai, lalu shalat berjamaah, Jumat, dan shalat sunnah. Mari duduk tenang, dan dengarkan untuk diri sendiri.',
      'Panggilan dan keutamaan.',
      'Shalat dimulai sebelum takbir. Ia dimulai dari adzan, pemberitahuan sekaligus panggilan. Al-Ghazali mengajak kita menjawab kalimat muadzin. Saat ia menyeru hayya ‘alash shalah, mari menuju shalat, kita mengakui bahwa tidak ada daya dan kekuatan kecuali dengan pertolongan Allah.',
      'Bahkan beliau mengajak kita membayangkan panggilan pada hari kiamat. Kalau hari ini hati gembira dan bergegas menyambut adzan, ada harapan kita menyambut panggilan kelak dengan gembira pula.',
      'Nabi pernah ditanya tentang amal yang paling utama. Beliau menjawab: shalat pada waktunya. Sebaliknya, beliau menyebut pencuri yang paling buruk adalah orang yang mencuri dari shalatnya, yaitu yang tidak menyempurnakan rukuk dan sujudnya. Kita marah kalau dompet dicuri. Pernahkah kita gelisah karena shalat kita, kita curi sendiri?',
      'Lalu ada kemuliaan sujud. Seorang sahabat ingin menemani Nabi di surga. Beliau berpesan agar ia membantu dengan memperbanyak sujud. Di saat dahi menyentuh tanah, justru di situlah seorang hamba berada sangat dekat dengan Rabbnya.',
      'Kitab ini juga memberi gambaran yang menggugah. Shalat yang dikerjakan tepat waktu, dengan wudhu, rukuk, dan sujud yang sempurna, naik sebagai cahaya dan mendoakan pemiliknya agar dijaga sebagaimana ia menjaganya. Shalat yang disia-siakan sebaliknya. Maka persoalannya bukan hanya sudah atau belum. Persoalannya: dalam keadaan bagaimana shalat itu kita persembahkan? Kalau memberi hadiah kepada orang yang kita hormati saja kita pilih yang terbaik, apa yang pantas kita hadapkan kepada Allah?',
      'Masjid pun dimuliakan. Ia rumah Allah di bumi. Datanglah dalam keadaan suci, kerjakan tahiyyatul masjid sebelum duduk, dan jangan jadikan masjid tempat keasyikan membicarakan urusan dunia.',
      'Amalan lahir: kerangka yang harus tegak.',
      'Sebelum bicara ruh, tegakkan dulu jasadnya. Ada thaharah, bersuci dari hadas dan najis. Ada satrul ‘aurah, menutup aurat. Ada istiqbalul qiblah, menghadap kiblat, pada waktu yang telah ditentukan.',
      'Kemudian berdiri, qiyam. Kepala sedikit merunduk, pandangan ke tempat sujud. Lalu niat, tekad di dalam hati, disertai takbiratul ihram: Allahu akbar. Sesudah itu doa istiftah, lalu ta’awwudz, memohon perlindungan dari setan, lalu Al-Fatihah dengan huruf yang jelas, dan surah sesudahnya.',
      'Berikutnya rukuk, punggung lurus, membaca subhana rabbiyal ‘azhim. Bangkit untuk i’tidal sambil membaca sami’allahu liman hamidah. Lalu sujud, membaca subhana rabbiyal a’la. Duduk di antara dua sujud, sujud lagi, hingga tasyahud, shalawat, dan salam.',
      'Satu kata kunci: thuma’ninah, tenang sejenak sampai anggota badan mantap. Jangan seperti orang dikejar. Di dalam kitab ini al-Ghazali merinci dua belas perkara wajib, dan selebihnya adalah sunnah yang menyempurnakan.',
      'Ruh shalat: enam makna batin.',
      'Sekarang kita masuk ke inti. Allah berfirman dalam surah Thaha ayat 14, dirikanlah shalat untuk mengingat-Ku. Kalau sepanjang shalat kita lupa kepada-Nya, tujuan mana yang tercapai?',
      'Nabi mengingatkan bahwa seseorang selesai shalat, dan yang tercatat baginya hanya sepersepuluhnya, atau sebagian kecil saja. Nilainya sebesar kesadaran yang ia bawa. Maka yang dicari adalah khusyu’, tunduk dan tenang, lahir dan batin.',
      'Al-Ghazali merangkum ruhnya dalam enam makna.',
      'Pertama, hudhurul qalb, hadirnya hati. Yang dikerjakan dan yang dipikirkan menyatu. Hati tidak pernah menganggur. Kalau tidak hadir di shalat, pasti ia sedang hadir di urusan lain. Kuncinya tekad: yakin bahwa akhirat lebih penting, dan shalat adalah jalan ke sana.',
      'Kedua, tafahhum, memahami. Bisa saja hati hadir bersama bunyi bacaan, tetapi tidak bersama maknanya. Pelajarilah arti yang kita ucapkan, sedikit demi sedikit.',
      'Ketiga, ta’zhim, mengagungkan. Orang bisa paham ucapannya, tetapi tanpa rasa hormat. Pengagungan tumbuh dari dua pengenalan: betapa besar Allah, dan betapa lemah diri kita.',
      'Keempat, haibah, rasa gentar yang lahir dari pengagungan. Kita sadar bahwa kekuasaan memberi balasan dan hukuman ada di tangan-Nya.',
      'Kelima, raja’, berharap. Takut saja tidak cukup. Kita berharap ibadah yang penuh kekurangan ini tetap diterima oleh Dzat Yang Maha Pemurah.',
      'Keenam, haya’, malu. Malu atas dosa, atas nikmat yang tidak disyukuri, dan atas shalat yang masih asal-asalan.',
      'Perhatikan urutannya. Hati hadir, lalu mengerti, lalu mengagungkan, gentar, berharap, dan malu. Kalau anak tangga pertama saja belum kita pijak, mulailah dari sana.',
      'Al-Qur’an melarang mendekati shalat dalam keadaan mabuk sampai kita mengerti apa yang kita ucapkan. Sebagian penafsir yang dikutip dalam kitab ini melihat pelajaran yang lebih luas: ada orang yang tidak minum setetes pun, tetapi mabuk oleh kesibukan dan kegelisahan, sehingga tidak tahu apa yang ia baca. Ukurannya sederhana. Selesai salam, ingatkah kita surah apa yang tadi kita baca?',
      'Aisyah radhiyallahu ‘anha menuturkan bahwa Rasulullah biasa berbincang dan bercanda dengan keluarganya. Namun ketika waktu shalat tiba, seakan-akan beliau tidak mengenal mereka. Ada peralihan yang tegas. Urusan lain ditutup, lalu seluruh perhatian dibuka untuk Allah.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Menghayati Setiap Gerakan dan Mengobati Hati yang Lalai',
    displayParagraphs: [
      '5. Menghayati setiap gerakan',
      'Al-Ghazali lalu menuntun kita menghayati shalat tahap demi tahap.',
      'Saat bersuci, ingat bahwa bukan hanya kulit yang perlu dibersihkan. Sucikan batin dengan taubat (تَوْبَة) dan penyesalan. Ali Zainal ‘Abidin dikisahkan menjadi pucat ketika berwudhu. Ketika ditanya, ia menjawab kira-kira begini: tidakkah kalian tahu di hadapan siapa aku akan berdiri?',
      'Saat menutup aurat, ingat bahwa aib batin tidak bisa ditutup kain. Yang menutupinya adalah penyesalan, taubat, dan rasa malu kepada Allah.',
      'Saat menghadap kiblat, arahkan juga hati. Wajah hanya bisa menghadap Ka’bah dengan berpaling dari arah lain. Begitu pula hati.',
      'Saat berdiri, bayangkan berdiri di hadapan Raja segala raja. Di depan atasan saja kita tidak berani melirik ke sana kemari.',
      'Saat takbir, jangan sampai hati mendustakan lisan. Kita berkata Allah Mahabesar. Kalau ternyata yang paling besar di hati adalah untung rugi dagangan, ada jarak yang harus kita benahi.',
      'Saat istiftah, kita menyatakan menghadapkan wajah kepada Pencipta langit dan bumi, dan bahwa hidup serta mati kita untuk Allah. Itu ikrar yang berat. Waspadai syirik yang tersembunyi: beribadah karena Allah, tetapi ingin juga dipuji manusia. Surah Al-Kahfi ayat 110 memerintahkan agar tidak mempersekutukan seorang pun dalam ibadah. Inilah ikhlas (إِخْلَاص).',
      'Saat ta’awwudz, jangan hanya berlindung dengan lisan sambil tetap menuruti hawa nafsu. Orang yang benar-benar takut kepada musuh akan masuk ke dalam benteng, bukan hanya menyebut nama benteng.',
      'Saat membaca basmalah (بَسْمَلَة), kita memohon keberkahan. Saat alhamdulillah, kita mengakui semua pujian milik-Nya. Saat ar-rahmanir rahim, tumbuhkan harap. Saat maliki yaumiddin, tumbuhkan gentar. Saat iyyaka na’budu, perbarui keikhlasan. Saat wa iyyaka nasta’in, akui bahwa bisa beribadah pun karena pertolongan-Nya. Saat memohon ash-shirathal mustaqim (الصِّرَاطَ الْمُسْتَقِيمَ), jalan yang lurus, mintalah dengan sungguh-sungguh, sebagai orang yang memang membutuhkannya.',
      'Saat rukuk, rendahkan juga kesombongan. Saat sujud, anggota yang paling mulia diletakkan di tempat paling rendah. Dari tanah kita diciptakan, ke tanah kita kembali.',
      'Saat tasyahud, duduklah dengan adab, sampaikan penghormatan dan shalawat dengan sadar. Saat salam, niatkan kepada malaikat dan kaum Muslimin di kanan dan kiri, syukuri bahwa Allah memberi kesempatan, lalu takutlah kalau shalat itu belum diterima.',
      'Al-Ghazali mengingatkan pesan Nabi: shalatlah seperti shalat orang yang berpamitan. Seandainya ini shalat terakhir kita, masihkah kita terburu-buru?',
      'Para ahli ibadah memberi teladan yang membuat kita malu. Abu Bakar ash-Shiddiq digambarkan berdiri dalam shalat begitu tenang, seperti tiang yang kokoh. Sebagian orang saleh rukuk begitu diam hingga burung hinggap tanpa merasa terganggu. Muslim bin Yasar dikisahkan tidak menyadari ketika satu sudut masjid runtuh saat ia shalat. Kita tidak diminta langsung sampai ke sana. Tetapi kisah itu menunjukkan bahwa hati manusia sanggup dilatih. Mulailah dengan tidak memainkan pakaian, tidak melirik jam, dan tidak mempercepat bacaan.',
      '6. Mengobati hati yang lalai',
      'Lawan khusyuk adalah ghaflah (غَفْلَة), kelalaian. Penyebabnya lintasan pikiran yang mengganggu, khawathir (خَوَاطِر). Sumbernya dua.',
      'Pertama, dari luar: yang tertangkap mata dan telinga. Satu pandangan melahirkan satu pikiran, lalu bercabang tanpa ujung. Obatnya, kurangi sumbernya. Pilih tempat yang tenang, tundukkan pandangan, singkirkan benda yang mencolok.',
      'Nabi pernah shalat dengan pakaian bercorak. Selesai shalat, beliau meminta pakaian itu dikembalikan kepada Abu Jahm, karena telah mengalihkan perhatiannya. Kalau beliau saja menjaga diri dari corak kain, apalagi kita dari layar yang menyala dan bergetar.',
      'Kedua, dari dalam: pikiran tentang pekerjaan, utang, rencana, dan keinginan. Menundukkan pandangan tidak cukup. Obat pertamanya, paksa hati kembali kepada makna bacaan. Setiap kali pergi, jemput lagi. Selesaikan urusan yang bisa diselesaikan sebelum shalat. Abu ad-Darda’ menyebut ini sebagai tanda pemahaman seseorang.',
      'Obat yang lebih dalam adalah memotong akarnya, yaitu cinta dunia yang berlebihan. Selama sesuatu kita cintai melebihi shalat, ia akan terus datang mengetuk di tengah shalat. Orang-orang saleh bahkan rela menyedekahkan harta yang membuat mereka lalai.',
      'Jangan putus asa. Khusyuk adalah latihan, mujahadah (مُجَاهَدَة). Kalau hari ini hati hanya hadir di takbir pertama, syukuri, lalu perpanjang di rakaat berikutnya.',
      'Satu lagi, ingat buah shalat. Al-Qur’an menyatakan bahwa shalat mencegah dari perbuatan fahsya’ (فَحْشَاء), yaitu yang keji, dan munkar (مُنْكَر), yaitu yang diingkari agama. Jadi ujian shalat tidak berhenti di sajadah. Ia berlanjut di pasar, di kantor, dan di rumah. Kalau sesudah shalat lisan masih ringan menyakiti dan tangan masih ringan mengambil yang bukan hak, shalat kita perlu diperiksa. Bukan ditinggalkan, tetapi diperbaiki, sampai pengaruhnya terasa dalam perilaku.',
    ],
    spokenParagraphs: [
      'Menghayati setiap gerakan.',
      'Al-Ghazali lalu menuntun kita menghayati shalat tahap demi tahap.',
      'Saat bersuci, ingat bahwa bukan hanya kulit yang perlu dibersihkan. Sucikan batin dengan taubat dan penyesalan. Ali Zainal ‘Abidin dikisahkan menjadi pucat ketika berwudhu. Ketika ditanya, ia menjawab kira-kira begini: tidakkah kalian tahu di hadapan siapa aku akan berdiri?',
      'Saat menutup aurat, ingat bahwa aib batin tidak bisa ditutup kain. Yang menutupinya adalah penyesalan, taubat, dan rasa malu kepada Allah.',
      'Saat menghadap kiblat, arahkan juga hati. Wajah hanya bisa menghadap Ka’bah dengan berpaling dari arah lain. Begitu pula hati.',
      'Saat berdiri, bayangkan berdiri di hadapan Raja segala raja. Di depan atasan saja kita tidak berani melirik ke sana kemari.',
      'Saat takbir, jangan sampai hati mendustakan lisan. Kita berkata Allah Mahabesar. Kalau ternyata yang paling besar di hati adalah untung rugi dagangan, ada jarak yang harus kita benahi.',
      'Saat istiftah, kita menyatakan menghadapkan wajah kepada Pencipta langit dan bumi, dan bahwa hidup serta mati kita untuk Allah. Itu ikrar yang berat. Waspadai syirik yang tersembunyi: beribadah karena Allah, tetapi ingin juga dipuji manusia. Surah Al-Kahfi ayat 110 memerintahkan agar tidak mempersekutukan seorang pun dalam ibadah. Inilah ikhlas.',
      'Saat ta’awwudz, jangan hanya berlindung dengan lisan sambil tetap menuruti hawa nafsu. Orang yang benar-benar takut kepada musuh akan masuk ke dalam benteng, bukan hanya menyebut nama benteng.',
      'Saat membaca basmalah, kita memohon keberkahan. Saat alhamdulillah, kita mengakui semua pujian milik-Nya. Saat ar-rahmanir rahim, tumbuhkan harap. Saat maliki yaumiddin, tumbuhkan gentar. Saat iyyaka na’budu, perbarui keikhlasan. Saat wa iyyaka nasta’in, akui bahwa bisa beribadah pun karena pertolongan-Nya. Saat memohon ash-shirathal mustaqim, jalan yang lurus, mintalah dengan sungguh-sungguh, sebagai orang yang memang membutuhkannya.',
      'Saat rukuk, rendahkan juga kesombongan. Saat sujud, anggota yang paling mulia diletakkan di tempat paling rendah. Dari tanah kita diciptakan, ke tanah kita kembali.',
      'Saat tasyahud, duduklah dengan adab, sampaikan penghormatan dan shalawat dengan sadar. Saat salam, niatkan kepada malaikat dan kaum Muslimin di kanan dan kiri, syukuri bahwa Allah memberi kesempatan, lalu takutlah kalau shalat itu belum diterima.',
      'Al-Ghazali mengingatkan pesan Nabi: shalatlah seperti shalat orang yang berpamitan. Seandainya ini shalat terakhir kita, masihkah kita terburu-buru?',
      'Para ahli ibadah memberi teladan yang membuat kita malu. Abu Bakar ash-Shiddiq digambarkan berdiri dalam shalat begitu tenang, seperti tiang yang kokoh. Sebagian orang saleh rukuk begitu diam hingga burung hinggap tanpa merasa terganggu. Muslim bin Yasar dikisahkan tidak menyadari ketika satu sudut masjid runtuh saat ia shalat. Kita tidak diminta langsung sampai ke sana. Tetapi kisah itu menunjukkan bahwa hati manusia sanggup dilatih. Mulailah dengan tidak memainkan pakaian, tidak melirik jam, dan tidak mempercepat bacaan.',
      'Mengobati hati yang lalai.',
      'Lawan khusyuk adalah ghaflah, kelalaian. Penyebabnya lintasan pikiran yang mengganggu, khawathir. Sumbernya dua.',
      'Pertama, dari luar: yang tertangkap mata dan telinga. Satu pandangan melahirkan satu pikiran, lalu bercabang tanpa ujung. Obatnya, kurangi sumbernya. Pilih tempat yang tenang, tundukkan pandangan, singkirkan benda yang mencolok.',
      'Nabi pernah shalat dengan pakaian bercorak. Selesai shalat, beliau meminta pakaian itu dikembalikan kepada Abu Jahm, karena telah mengalihkan perhatiannya. Kalau beliau saja menjaga diri dari corak kain, apalagi kita dari layar yang menyala dan bergetar.',
      'Kedua, dari dalam: pikiran tentang pekerjaan, utang, rencana, dan keinginan. Menundukkan pandangan tidak cukup. Obat pertamanya, paksa hati kembali kepada makna bacaan. Setiap kali pergi, jemput lagi. Selesaikan urusan yang bisa diselesaikan sebelum shalat. Abu ad-Darda’ menyebut ini sebagai tanda pemahaman seseorang.',
      'Obat yang lebih dalam adalah memotong akarnya, yaitu cinta dunia yang berlebihan. Selama sesuatu kita cintai melebihi shalat, ia akan terus datang mengetuk di tengah shalat. Orang-orang saleh bahkan rela menyedekahkan harta yang membuat mereka lalai.',
      'Jangan putus asa. Khusyuk adalah latihan, mujahadah. Kalau hari ini hati hanya hadir di takbir pertama, syukuri, lalu perpanjang di rakaat berikutnya.',
      'Satu lagi, ingat buah shalat. Al-Qur’an menyatakan bahwa shalat mencegah dari perbuatan fahsya’, yaitu yang keji, dan munkar, yaitu yang diingkari agama. Jadi ujian shalat tidak berhenti di sajadah. Ia berlanjut di pasar, di kantor, dan di rumah. Kalau sesudah shalat lisan masih ringan menyakiti dan tangan masih ringan mengambil yang bukan hak, shalat kita perlu diperiksa. Bukan ditinggalkan, tetapi diperbaiki, sampai pengaruhnya terasa dalam perilaku.',
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Imam, Makmum, Jamaah, Hari Jumat, Shalat Sunnah, dan Penutup',
    displayParagraphs: [
      '7. Imam, makmum, dan jamaah',
      'Shalat juga mendidik kebersamaan. Imam (إِمَام) memikul tanggung jawab. Ia tidak pantas memaksakan diri memimpin orang yang tidak menyukainya karena alasan yang benar. Ia menjaga waktu, ikhlas, tidak menjadikan imamah sebagai jalan mencari upah, dan memperhatikan keadaan jamaahnya.',
      'Makmum (مَأْمُوم) mengikuti, bukan mendahului. Imam dijadikan untuk diikuti. Kalau imam lupa, ingatkan dengan adab, dengan subhanallah (سُبْحَانَ اللَّهِ) bagi laki-laki.',
      'Shalat jama’ah (جَمَاعَة) sangat dijaga oleh para sahabat. Mereka menyesal ketika tertinggal. Di dalamnya, orang kaya dan miskin berdiri dalam satu barisan, bahu dengan bahu.',
      'Luruskan barisan, tenangkan gerakan, dan jangan berlomba dengan imam. Toh kita tetap menunggu imam untuk menyelesaikan shalat, lalu untuk apa tergesa? Jamaah melatih kita sabar, taat pada aturan, dan peduli kepada orang di kanan dan kiri. Itu pelajaran kedisiplinan yang diulang setiap hari.',
      '8. Hari Jumat',
      'Hari Jumu’ah (الْجُمُعَة) adalah hari raya pekanan. Persiapkan sejak malamnya. Mandi, berpakaian bersih, berangkat lebih awal, jangan melangkahi pundak orang, dan diamlah menyimak khutbah (خُطْبَة).',
      'Perbanyak shalawat dan doa. Ada satu saat yang mustajab pada hari itu. Para ulama berbeda pendapat tentang waktunya, dan al-Ghazali condong bahwa waktunya berpindah-pindah. Maka hidupkan seluruh harinya. Jangan sia-siakan Jumat hanya sebagai jeda kerja.',
      '9. Shalat sunnah',
      'Shalat wajib adalah pokok, shalat sunnah menyempurnakan. Ada rawatib (رَوَاتِب) yang mengiringi shalat fardhu. Dua rakaat sebelum Subuh disebut lebih baik daripada dunia dan isinya. Ada dhuha (ضُحَى), tahajjud (تَهَجُّد), witir (وِتْر), dan tarawih (تَرَاوِيح).',
      'Ada pula shalat pada keadaan tertentu. Istikharah (اِسْتِخَارَة) ketika bimbang memilih, istisqa’ (اِسْتِسْقَاء) memohon hujan, dan shalat gerhana, kusuf (كُسُوف). Artinya, dalam bingung, susah, maupun takjub, seorang mukmin kembali kepada shalat.',
      '10. Penutup',
      'Allah berfirman dalam surah Al-Mu’minun, sungguh beruntung orang-orang beriman, yaitu yang khusyuk dalam shalatnya. Keberuntungan itu dikaitkan bukan sekadar dengan mengerjakan, tetapi dengan menghadirkan diri.',
      'Mulai shalat berikutnya, lakukan tiga hal. Datang lebih awal dan beri jeda. Pahami satu bacaan yang selama ini hanya kita hafal. Dan shalatlah seakan itu yang terakhir.',
      'Semoga Allah menjadikan kita dan keturunan kita orang-orang yang mendirikan shalat, menerima shalat kita, dan memaafkan kelalaian kita. Aamiin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Imam, makmum, dan jamaah.',
      'Shalat juga mendidik kebersamaan. Imam memikul tanggung jawab. Ia tidak pantas memaksakan diri memimpin orang yang tidak menyukainya karena alasan yang benar. Ia menjaga waktu, ikhlas, tidak menjadikan imamah sebagai jalan mencari upah, dan memperhatikan keadaan jamaahnya.',
      'Makmum mengikuti, bukan mendahului. Imam dijadikan untuk diikuti. Kalau imam lupa, ingatkan dengan adab, dengan subhanallah bagi laki-laki.',
      'Shalat jama’ah sangat dijaga oleh para sahabat. Mereka menyesal ketika tertinggal. Di dalamnya, orang kaya dan miskin berdiri dalam satu barisan, bahu dengan bahu.',
      'Luruskan barisan, tenangkan gerakan, dan jangan berlomba dengan imam. Toh kita tetap menunggu imam untuk menyelesaikan shalat, lalu untuk apa tergesa? Jamaah melatih kita sabar, taat pada aturan, dan peduli kepada orang di kanan dan kiri. Itu pelajaran kedisiplinan yang diulang setiap hari.',
      'Hari Jumat.',
      'Hari Jumu’ah adalah hari raya pekanan. Persiapkan sejak malamnya. Mandi, berpakaian bersih, berangkat lebih awal, jangan melangkahi pundak orang, dan diamlah menyimak khutbah.',
      'Perbanyak shalawat dan doa. Ada satu saat yang mustajab pada hari itu. Para ulama berbeda pendapat tentang waktunya, dan al-Ghazali condong bahwa waktunya berpindah-pindah. Maka hidupkan seluruh harinya. Jangan sia-siakan Jumat hanya sebagai jeda kerja.',
      'Shalat sunnah.',
      'Shalat wajib adalah pokok, shalat sunnah menyempurnakan. Ada rawatib yang mengiringi shalat fardhu. Dua rakaat sebelum Subuh disebut lebih baik daripada dunia dan isinya. Ada dhuha, tahajjud, witir, dan tarawih.',
      'Ada pula shalat pada keadaan tertentu. Istikharah ketika bimbang memilih, istisqa’ memohon hujan, dan shalat gerhana, kusuf. Artinya, dalam bingung, susah, maupun takjub, seorang mukmin kembali kepada shalat.',
      'Penutup.',
      'Allah berfirman dalam surah Al-Mu’minun, sungguh beruntung orang-orang beriman, yaitu yang khusyuk dalam shalatnya. Keberuntungan itu dikaitkan bukan sekadar dengan mengerjakan, tetapi dengan menghadirkan diri.',
      'Mulai shalat berikutnya, lakukan tiga hal. Datang lebih awal dan beri jeda. Pahami satu bacaan yang selama ini hanya kita hafal. Dan shalatlah seakan itu yang terakhir.',
      'Semoga Allah menjadikan kita dan keturunan kita orang-orang yang mendirikan shalat, menerima shalat kita, dan memaafkan kelalaian kita. Aamiin.',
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
    .update(`shalat:${MODEL}:${VOICE}:${text}`)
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
  for (const part of RAHASIA_SHALAT_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Shalat_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < RAHASIA_SHALAT_PARTS.length; pIdx++) {
    const part = RAHASIA_SHALAT_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `shalat_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-shalat-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'shalat_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-shalat-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== RAHASIA SHALAT MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/rahasiaShalatData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const RAHASIA_SHALAT_VOLUME_ID = 103;
export const RAHASIA_SHALAT_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const RAHASIA_SHALAT_MASTER_MP3_URL = '/assets/audio/pilihan-shalat-lengkap.mp3';
export const RAHASIA_SHALAT_MASTER_DURATION_SEC = ${masterDurSec};
export const RAHASIA_SHALAT_MASTER_SIZE_BYTES = ${masterStat.size};

export const RAHASIA_SHALAT_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const RAHASIA_SHALAT_VOLUME: VolumeRecord = {
  id: RAHASIA_SHALAT_VOLUME_ID,
  category: 'intisari-jilid',
  topicTag: 'Jilid 2',
  hasArabic: true,
  title: 'Jilid 2 Bagian Kedua: Rahasia Shalat',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: '2d_Narasi_20_Menit_Intisari_Rahasia_Shalat.pdf',
  pdfUrl: RAHASIA_SHALAT_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 7,
  embeddedMasterMp3Url: RAHASIA_SHALAT_MASTER_MP3_URL,
  embeddedMasterDurationSec: RAHASIA_SHALAT_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: RAHASIA_SHALAT_MASTER_SIZE_BYTES,
  chapters: RAHASIA_SHALAT_EMBEDDED_CHAPTERS,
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
