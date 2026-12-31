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
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk pembacaan materi keislaman. Apabila menemui tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, serta jeda sekitar setengah detik (550 ms) di setiap pergantian paragraf baru, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);

const PARAGRAPH_PAUSE_MS = 550;
const SHORT_ARABIC_PAUSE_MS = 350;
const INTER_CHAPTER_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 21500; // Respect 3 RPM free-tier limit cleanly

const CACHE_DIR = '/tmp/keajaiban_kalbu_lite_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');

interface Segment {
  text: string;
  pauseBeforeMs: number;
  isArabic?: boolean;
}

interface ChapterDef {
  id: number;
  numberLabel: string;
  title: string;
  segments: Segment[];
}

const CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Mengenal Hati dan Kedudukannya',
    segments: [
      { text: 'Keajaiban Kalbu.', pauseBeforeMs: 0 },
      { text: 'Bismillahirrahmanirrahim.', pauseBeforeMs: PARAGRAPH_PAUSE_MS },
      {
        text: 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Ada sesuatu di dalam diri Anda yang tidak pernah bisa dilihat oleh siapa pun. Ia bisa gelisah di tengah keramaian, dan bisa tenteram di tengah kesulitan. Ia yang bergetar ketika mendengar kabar duka, yang berdebar ketika berharap, yang terasa sesak ketika menyimpan dendam. Kita menyebutnya hati. Tetapi seberapa jauh kita benar-benar mengenalnya?',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Kita hafal jalan pulang. Kita tahu kapan ponsel perlu diisi daya. Kita cepat tahu ketika pakaian kita kotor. Namun hati kita sendiri, yang menemani setiap detik kehidupan, sering kali menjadi wilayah yang paling asing.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Imam Abu Hamid Al-Ghazali, sang Hujjatul Islam, memberikan perhatian yang sangat besar pada persoalan ini. Dalam karya agungnya, Ihya Ulumiddin, beliau menulis satu pembahasan berjudul Syarhu Ajaibil Qalbi, penjelasan tentang keajaiban-keajaiban hati. Pembahasan ini membuka bagian yang disebut rubu al-muhlikat, seperempat kitab tentang perkara-perkara yang membinasakan. Mengapa dibuka dengan hati? Karena sebelum mengobati penyakit, kita harus mengenal dulu siapa yang sakit.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'إِحْيَاءُ عُلُومِ الدِّينِ. شَرْحُ عَجَائِبِ الْقَلْبِ. رُبْعُ الْمُهْلِكَاتِ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Rasulullah shallallahu alaihi wasallam bersabda, ala wa inna fil jasadi mudghah. Ketahuilah, di dalam tubuh ada segumpal daging. Jika ia baik, baiklah seluruh tubuh. Jika ia rusak, rusaklah seluruh tubuh. Ala wa hiyal qalb. Ketahuilah, itulah hati.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        // Canonical hadith wording order (fixes RTL paste inversion from source text)
        text: 'أَلَا وَإِنَّ فِي الْجَسَدِ مُضْغَةً، إِذَا صَلَحَتْ صَلَحَ الْجَسَدُ كُلُّهُ، وَإِذَا فَسَدَتْ فَسَدَ الْجَسَدُ كُلُّهُ، أَلَا وَهِيَ الْقَلْبُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Dalam perjalanan ini, kita akan menelusuri lima hal. Apa sebenarnya hati itu. Siapa saja pasukannya. Mengapa ia bisa terang dan bisa gelap. Dari pintu mana bisikan masuk. Dan bagaimana menjaganya.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Sebelum melangkah, ada satu hal yang perlu kita sadari. Al-Ghazali memandang bahwa kemuliaan manusia tidak terletak pada kekuatan tubuhnya. Unta lebih kuat membawa beban. Gajah lebih besar. Singa lebih berani. Kemuliaan manusia terletak pada kesiapan hatinya untuk mengenal Allah, makrifatullah. Dengan hati itulah manusia mendekat kepada-Nya, sedangkan anggota badan hanyalah pelayan yang mengikuti.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Karena itu, mengenal hati bukan sekadar pengetahuan tambahan. Ada ungkapan yang masyhur di kalangan ahli hikmah, man arafa nafsahu faqad arafa rabbahu. Barang siapa mengenal dirinya, sungguh ia mengenal Tuhannya. Orang yang tidak mengenal hatinya sendiri akan sulit memahami ke mana hidupnya sedang dibawa.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'مَنْ عَرَفَ نَفْسَهُ فَقَدْ عَرَفَ رَبَّهُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Kita mulai dari empat istilah yang sering kita ucapkan, tetapi jarang kita bedakan: al-qalb, ar-ruh, an-nafs, dan al-aql.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Hakikat, Pasukan, dan Cermin Hati',
    segments: [
      {
        text: 'الْقَلْبُ، الرُّوحُ، النَّفْسُ، الْعَقْلُ',
        pauseBeforeMs: 0,
        isArabic: true,
      },
      {
        text: 'Menurut Al-Ghazali, masing-masing memiliki dua makna. Al-qalb, pada makna pertama, adalah daging berbentuk seperti buah sanubari di dalam dada sebelah kiri. Ini urusan para tabib. Hewan pun memilikinya. Pada makna kedua, al-qalb adalah lathifah rabbaniyyah ruhaniyyah, sesuatu yang halus, bersifat ketuhanan dan keruhanian. Lathifah inilah hakikat manusia. Dialah yang mengetahui, yang diajak bicara oleh Allah, yang diberi perintah, yang diberi pahala, dan yang dimintai pertanggungjawaban.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'لَطِيفَةٌ رَبَّانِيَّةٌ رُوحَانِيَّةٌ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Ar-ruh, pada makna pertama, adalah uap halus yang membawa kehidupan ke seluruh tubuh, seperti cahaya lampu yang menerangi setiap sudut rumah. Pada makna kedua, ia adalah lathifah yang tadi itu juga. Tentang hakikatnya, Al-Quran mengingatkan dalam surah Al-Isra, qulir ruhu min amri rabbi. Katakanlah, ruh itu urusan Tuhanku.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'قُلِ الرُّوحُ مِنْ أَمْرِ رَبِّي',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'An-nafs, pada makna pertama, adalah tempat berkumpulnya amarah dan syahwat. Inilah yang kita maksud ketika berkata, lawanlah hawa nafsumu. Pada makna kedua, nafs adalah diri manusia itu sendiri, lathifah tadi, yang namanya berubah mengikuti keadaannya. Ketika ia tenang bersama Allah, ia disebut an-nafsul muthmainnah. Ketika ia masih jatuh bangun, lalu menyesali dan mencela dirinya, ia disebut an-nafsul lawwamah. Dan ketika ia tunduk sepenuhnya pada syahwat dan selalu menyuruh kepada keburukan, ia disebut an-nafsul ammaratu bis su.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'النَّفْسُ الْمُطْمَئِنَّةُ، النَّفْسُ اللُّوَّامَةُ، النَّفْسُ الْأَمَّارَةُ بِالسُّوءِ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Adapun al-aql, ia bisa berarti pengetahuan tentang hakikat segala sesuatu, dan bisa pula berarti yang mengetahui itu sendiri, yaitu lathifah yang sama.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Jadi, ketika berbicara tentang hati dalam pembahasan ini, kita tidak sedang membicarakan organ. Kita sedang membicarakan diri kita yang paling sejati.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Sekarang, bayangkan sebuah kerajaan.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Al-Ghazali menjelaskan bahwa hati memiliki junud, bala tentara. Allah berfirman, wa ma yalamu junuda rabbika illa huwa. Tidak ada yang mengetahui tentara Tuhanmu kecuali Dia. Sebagian tentara hati tampak oleh mata, yaitu tangan, kaki, mata, telinga, dan lisan. Sebagian lagi tersembunyi: ingatan, khayalan, pikiran, keinginan, dan kemampuan. Semuanya diciptakan untuk melayani hati dalam perjalanannya menuju Allah.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'وَمَا يَعْلَمُ جُنُودَ رَبِّكَ إِلَّا هُوَ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Dalam kerajaan itu, hati adalah raja. Akal adalah wazir, penasihat yang bijak. Syahwat adalah petugas pemungut hasil, yang mengumpulkan bekal. Dan ghadhab, amarah, adalah kepala keamanan yang menjaga negeri dari gangguan.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْمَلِكُ: الْقَلْبُ، الْوَزِيرُ: الْعَقْلُ، الشَّهْوَةُ، الْغَضَبُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Perhatikan baik-baik. Syahwat dan amarah tidak diciptakan untuk dimusnahkan. Tanpa keinginan makan, tubuh akan binasa. Tanpa keberanian menolak bahaya, kita tidak bisa bertahan. Masalah muncul ketika petugas pemungut ingin menjadi raja, dan kepala keamanan bertindak tanpa perintah. Kerajaan akan tenteram jika raja mau mendengar wazirnya, lalu menempatkan syahwat dan amarah di bawah bimbingan akal dan syariat.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Coba lihat ke dalam. Pada keputusan terakhir yang Anda sesali, siapa yang sedang duduk di singgasana?',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Mari kita ambil contoh yang dekat. Seseorang mengkritik pekerjaan Anda di hadapan banyak orang. Seketika sang kepala keamanan bangkit. Wajah terasa panas, lisan ingin segera membalas. Jika amarah memegang kendali, kata-kata tajam meluncur, dan penyesalan datang belakangan. Tetapi jika sang raja sempat bertanya kepada wazirnya, keadaannya berbeda. Akal akan menimbang: benarkah kritik itu? Jika benar, ia adalah hadiah. Jika salah, ia bisa dijawab dengan tenang. Amarah tetap ada, tetapi ia berdiri di tempatnya, sebagai penjaga, bukan sebagai penguasa.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Al-Ghazali lalu menggambarkan bahwa dalam diri manusia berkumpul empat macam sifat. Pertama, sifat sabuiyyah, sifat binatang buas: memusuhi, menyerang, dan menyakiti. Kedua, sifat bahimiyyah, sifat binatang ternak: rakus dan mengejar kenikmatan. Ketiga, sifat syaithaniyyah: licik, menipu, dan membungkus keburukan sebagai kebaikan. Keempat, sifat rabbaniyyah: mencintai ilmu, hikmah, dan kemuliaan.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'سَبُعِيَّةٌ، بَهِيمِيَّةٌ، شَيْطَانِيَّةٌ، رَبَّانِيَّةٌ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Beliau mengibaratkannya seakan dalam diri setiap orang ada seekor babi, seekor anjing, satu setan, dan seorang hakim yang bijaksana. Babi adalah syahwat. Anjing adalah amarah. Setan terus menghasut keduanya. Sedangkan sang hakim, yaitu akal, bertugas menundukkan tipu daya setan dengan pandangan yang jernih.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Ironisnya, kita sering merasa merdeka ketika menuruti semua keinginan. Padahal boleh jadi saat itu akal kita sedang berlutut, melayani apa yang seharusnya ia pimpin.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Di sinilah letak keistimewaan manusia. Malaikat memiliki akal tanpa syahwat. Hewan memiliki syahwat tanpa akal. Manusia memiliki keduanya. Karena itu ia bisa naik mendekati derajat malaikat, dan bisa pula jatuh lebih rendah daripada hewan.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Keistimewaan itu ada pada dua hal: ilmu dan iradah, pengetahuan dan kehendak. Dengan ilmu, manusia mengenali akibat. Dengan kehendak, ia mampu memilih yang pahit hari ini demi yang baik di kemudian hari, seperti orang sakit yang mau meminum obat.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْعِلْمُ وَالْإِرَادَةُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Kini kita sampai pada salah satu perumpamaan Al-Ghazali yang paling indah. Hati itu seperti cermin, al-mirah. Ia diciptakan untuk memantulkan kebenaran. Lalu mengapa banyak hati tidak memantulkannya? Ada lima sebab.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْمِرْآةُ، الْحِجَابُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Pertama, cerminnya belum sempurna, masih berupa besi yang belum ditempa, seperti hati anak kecil yang belum matang. Kedua, cerminnya berkarat dan kotor oleh maksiat. Ketiga, cerminnya tidak dihadapkan ke arah yang benar. Orang bisa saja rajin dan tidak banyak bermaksiat, tetapi perhatiannya tidak tertuju pada kebenaran. Keempat, ada hijab, tabir penghalang, misalnya prasangka atau keyakinan yang diterima mentah-mentah sejak kecil, sehingga ia menolak melihat yang lain. Kelima, tidak tahu ke arah mana cermin harus dihadapkan, karena tidak tahu jalan untuk mencari.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Tentang karat itu, Al-Quran berfirman dalam surah Al-Muthaffifin, kalla bal rana ala qulubihim ma kanu yaksibun. Sekali-kali tidak. Bahkan apa yang mereka kerjakan telah menutupi hati mereka. Dan Nabi menjelaskan, ketika seorang hamba berbuat dosa, muncul satu titik hitam di hatinya. Jika ia berhenti, memohon ampun, dan bertobat, hatinya kembali bersih. Jika ia mengulanginya, titik itu bertambah.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'كَلَّا بَلْ رَانَ عَلَى قُلُوبِهِمْ مَا كَانُوا يَكْسِبُونَ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'إِنَّ الْعَبْدَ إِذَا أَخْطَأَ خَطِيئَةً نُكِتَتْ فِي قَلْبِهِ نُكْتَةٌ سَوْدَاءُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Perhatikan, betapa lembutnya kabar ini. Karat bisa digosok. Titik hitam bisa dihapus. Selama napas masih ada, cermin itu masih bisa dibersihkan.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Dari mana hati memperoleh pengetahuan? Al-Ghazali menyebut ada dua pintu. Pintu pertama terbuka ke alam yang tampak, melalui pancaindra, belajar, dan berpikir. Ini disebut itibar dan istibshar. Pintu kedua terbuka ke dalam, ke alam malakut, dan darinya datang ilham, yaitu pengetahuan yang Allah campakkan ke dalam hati yang bersih. Para nabi menerima wahyu, yang kedudukannya khusus dan telah berakhir pada Nabi Muhammad. Adapun ilham bisa dianugerahkan kepada hamba-hamba yang saleh, dan ia tidak pernah boleh menyalahi syariat.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الِاعْتِبَارُ وَالِاسْتِبْصَارُ، الْإِلْهَامُ، عَالَمُ الْمَلَكُوتِ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Untuk menjelaskannya, beliau membawakan perumpamaan sebuah kolam. Kolam bisa diisi dengan mengalirkan air dari sungai-sungai di luar. Bisa pula dengan menggali dasarnya, membuang lumpurnya, hingga mata air memancar dari dalam. Sungai-sungai itu adalah pancaindra. Mata air itu adalah ilmu yang tumbuh dari kejernihan hati.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Ada pula kisah dua kelompok pelukis, dari Romawi dan dari Tiongkok, yang berlomba di hadapan seorang raja. Masing-masing diberi satu dinding yang berhadapan, dipisahkan tirai. Pelukis Romawi melukis dengan aneka warna yang menakjubkan. Pelukis Tiongkok tidak memakai satu warna pun. Mereka hanya menggosok dan terus menggosok dindingnya. Ketika tirai dibuka, seluruh lukisan indah itu terpantul di dinding yang berkilau, bahkan tampak lebih bercahaya.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Itulah dua jalan. Jalan para ulama, yang bersungguh-sungguh mengumpulkan ilmu. Dan jalan para ahli tasawuf, yang bersungguh-sungguh membersihkan wadahnya. Bagi kita, keduanya perlu berjalan bersama. Ilmu menuntun cara membersihkan, dan kebersihan hati membuat ilmu menjadi cahaya.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Di zaman kita, sungai-sungai yang mengalir ke dalam kolam hati jumlahnya luar biasa banyak. Sejak bangun tidur, berita, gambar, komentar, dan suara berdatangan tanpa henti. Tidak semuanya air yang jernih. Sebagian membawa lumpur: rasa iri melihat hidup orang lain, rasa takut yang dibesar-besarkan, syahwat yang sengaja dipancing. Lalu kita heran, mengapa hati terasa keruh, dan mengapa sulit khusyuk dalam salat. Barangkali bukan salatnya yang perlu dipersalahkan. Kolamnya yang perlu dibersihkan.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Lintasan Hati, Pintu Setan, dan Empat Amalan',
    segments: [
      {
        text: 'Sekarang, mari kita perhatikan sesuatu yang terjadi setiap saat. Dalam hati selalu melintas al-khawathir, lintasan-lintasan pikiran. Dari lintasan lahir keinginan. Dari keinginan lahir tekad. Dari tekad lahir niat. Dan dari niat bergeraklah anggota badan. Maka perbuatan besar sering berawal dari lintasan kecil yang dibiarkan menetap.',
        pauseBeforeMs: 0,
      },
      {
        text: 'الْخَوَاطِرُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Lintasan yang mengajak kepada kebaikan disebut ilham, dan sebabnya adalah malaikat. Lintasan yang mengajak kepada keburukan disebut waswas, dan sebabnya adalah setan. Hati berada di antara dua ajakan itu.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْإِلْهَامُ، الْوَسْوَاسُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Al-Ghazali mengibaratkan hati sebagai benteng, dan setan sebagai musuh yang ingin masuk menguasainya. Benteng tidak bisa dijaga kecuali kita mengenal pintu-pintunya. Apa saja pintu itu?',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Di antaranya, al-ghadhab wasy syahwah, amarah dan syahwat. Al-hasad wal hirsh, iri dengki dan ketamakan, yang membuat mata buta dan telinga tuli. Kekenyangan, yang menguatkan syahwat dan memberatkan ibadah. Cinta pada kemewahan dan perhiasan. Ketergantungan dan harapan berlebihan kepada manusia. Al-ajalah, sikap tergesa-gesa tanpa menimbang. Cinta harta dan sifat kikir. Taashub, fanatik buta kepada golongan. Dan suuzhan, buruk sangka kepada sesama muslim.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْغَضَبُ وَالشَّهْوَةُ، الْحَسَدُ وَالْحِرْصُ، الْعَجَلَةُ، التَّعَصُّبُ، سُوءُ الظَّنِّ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Renungkan pintu fanatik itu. Seseorang bisa merasa sedang membela agama, padahal yang sedang ia bela adalah dirinya sendiri. Renungkan pula buruk sangka. Satu potongan berita, satu pesan yang dibaca tergesa, dan hati sudah menjatuhkan vonis.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Lalu, bukankah cukup dengan berzikir agar setan pergi? Al-Ghazali memberi perumpamaan yang tajam. Setan itu seperti anjing lapar yang mendekati Anda. Jika di tangan Anda tidak ada makanan, satu hardikan cukup untuk mengusirnya. Tetapi jika Anda memegang daging, hardikan saja tidak akan membuatnya pergi. Daging itu adalah hawa nafsu yang masih kita genggam. Zikir sangat ampuh bagi hati yang dipagari takwa. Allah berfirman dalam surah Al-Araf, bahwa orang-orang bertakwa, apabila disentuh bisikan setan, mereka segera ingat, maka seketika itu mereka melihat dengan jelas.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'إِنَّ الَّذِينَ اتَّقَوْا إِذَا مَسَّهُمْ طَائِفٌ مِنَ الشَّيْطَانِ تَذَكَّرُوا فَإِذَا هُمْ مُبْصِرُونَ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Karena itu, berdasarkan keteguhannya, hati dapat dibagi menjadi tiga. Pertama, hati yang dimakmurkan dengan takwa dan disucikan dengan latihan. Lintasan baik mudah tumbuh di dalamnya. Kedua, hati yang dipenuhi hawa nafsu. Akal di sana hanya menjadi pelayan yang mencarikan alasan. Ketiga, hati yang sedang bertarung. Kadang ajakan buruk datang, lalu iman menahannya. Kadang ia condong ke sana, kadang ke sini.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Barangkali sebagian besar dari kita ada pada golongan ketiga. Jangan berputus asa karenanya. Hati yang masih bertarung adalah hati yang masih hidup.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Perhatikan pula betapa halusnya tipu daya itu. Setan tidak selalu datang dengan wajah keburukan. Kepada orang yang rajin beribadah, ia bisa membisikkan rasa kagum pada diri sendiri, yang disebut ujub. Kepada orang yang berilmu, ia membisikkan keinginan untuk dipuji. Kepada orang yang suka memberi, ia membisikkan agar pemberiannya diketahui, itulah riya. Kebaikan di luar tetap tampak utuh, tetapi di dalamnya sudah berlubang. Maka yang perlu diperiksa bukan hanya apa yang kita lakukan, tetapi juga untuk siapa kita melakukannya.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْعُجْبُ، الرِّيَاءُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Hati dinamakan qalb karena sifatnya yang mudah berbolak-balik, taqallub. Ia diibaratkan seperti sehelai bulu di tanah lapang, yang dibolak-balikkan angin. Pagi hari lembut, sore hari mengeras. Hari ini bersemangat, esok lalai. Karena itulah doa yang banyak dipanjatkan Rasulullah adalah, ya muqallibal qulub, tsabbit qalbi ala dinik. Wahai Zat yang membolak-balikkan hati, teguhkanlah hatiku di atas agama-Mu.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Jika Nabi saja memperbanyak doa itu, pantaskah kita merasa aman dengan hati kita sendiri?',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Lalu apa yang bisa kita lakukan? Pelajaran dari keajaiban hati ini dapat kita rangkum menjadi empat amalan.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Pertama, muraqabah, menyadari bahwa Allah senantiasa mengawasi. Perhatikan lintasan sejak awal, ketika ia masih kecil dan mudah ditolak. Sebelum berbicara, sebelum mengirim pesan, berhentilah sejenak dan tanyakan: ajakan siapa ini?',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْمُرَاقَبَةُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Kedua, mujahadah, bersungguh-sungguh menutup pintu yang paling lemah. Jangan mencoba menutup semuanya sekaligus. Pilih satu. Mungkin amarah, mungkin iri, mungkin tergesa-gesa. Jaga pintu itu selama empat puluh hari.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْمُجَاهَدَةُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Ketiga, zikir. Allah berfirman dalam surah Ar-Rad, ala bidzikrillahi tathmainnul qulub. Ingatlah, hanya dengan mengingat Allah hati menjadi tenteram. Sediakan waktu yang tenang, walau sebentar, tanpa layar dan tanpa suara lain.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Keempat, muhasabah dan tobat. Gosoklah cermin itu setiap malam. Akui kesalahan hari ini, mohonkan ampun, dan jangan biarkan karat menumpuk sampai besok.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'الْمُحَاسَبَةُ وَالتَّوْبَةُ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Agar mudah dibawa pulang, bayangkan satu hari yang sederhana. Pagi hari, sebelum menyentuh ponsel, ucapkan syukur dan luruskan niat. Siang hari, ketika amarah atau iri mengetuk, kenali dia, sebut namanya di dalam hati, lalu berlindunglah kepada Allah, audzu billahi minasy syaithanir rajim. Sore hari, lakukan satu kebaikan yang tidak diketahui siapa pun. Malam hari, sebelum mata terpejam, maafkan orang yang menyakiti Anda, dan mintalah maaf kepada Allah atas orang yang mungkin Anda sakiti.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّحِيمِ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
    ],
  },
  {
    id: 4,
    numberLabel: '04',
    title: 'Keteguhan, Qalbun Salim, dan Doa Penutup',
    segments: [
      {
        text: 'Tidak ada yang berat dari semua itu. Yang berat adalah melakukannya terus-menerus. Padahal justru di situlah hati dibentuk, sedikit demi sedikit, seperti tetesan air yang lama-kelamaan melubangi batu. Jika hari ini gagal, mulailah lagi besok. Cermin yang digosok setiap hari tidak akan sempat ditebali karat.',
        pauseBeforeMs: 0,
      },
      {
        text: 'Pada akhirnya, di hari ketika semua yang kita kumpulkan tidak lagi berguna, ada satu yang akan ditanyakan. Allah berfirman dalam surah Asy-Syuara, yauma la yanfau malun wa la banun, illa man atallaha bi qalbin salim. Pada hari harta dan anak-anak tidak berguna, kecuali orang yang menghadap Allah dengan hati yang selamat.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'يَوْمَ لَا يَنْفَعُ مَالٌ وَلَا بَنُونَ إِلَّا مَنْ أَتَى اللَّهَ بِقَلْبٍ سَلِيمٍ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Qalbun salim. Hati yang selamat. Bukan hati yang tidak pernah diuji, melainkan hati yang terus dibawa pulang kepada Tuhannya, setiap kali ia tersesat.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Surah Asy-Syams mengingatkan, qad aflaha man zakkaha, wa qad khaba man dassaha. Sungguh beruntung orang yang menyucikan jiwanya, dan sungguh merugi orang yang mengotorinya.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'قَدْ أَفْلَحَ مَنْ زَكَّاهَا وَقَدْ خَابَ مَنْ دَسَّاهَا',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Maka sebelum kita menutup perjalanan ini, letakkanlah sejenak semua kesibukan. Rasakan hati Anda. Apa yang sedang memenuhinya malam ini? Kekhawatiran? Harapan? Kemarahan yang belum selesai? Apa pun itu, serahkanlah kepada Dia yang lebih mengetahui isinya daripada diri kita sendiri.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'Allahumma ati nafsi taqwaha, wa zakkiha anta khairu man zakkaha. Ya Allah, berikanlah kepada jiwaku ketakwaannya, dan sucikanlah ia. Engkaulah sebaik-baik yang menyucikannya.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'اللَّهُمَّ آتِ نَفْسِي تَقْوَاهَا، وَزَكِّهَا أَنْتَ خَيْرُ مَنْ زَكَّاهَا',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'Aamiin ya rabbal alamin. Wallahu alam bish shawab.',
        pauseBeforeMs: PARAGRAPH_PAUSE_MS,
      },
      {
        text: 'آمِينَ يَا رَبَّ الْعَالَمِينَ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
      {
        text: 'وَاللَّهُ أَعْلَمُ بِالصَّوَابِ',
        pauseBeforeMs: SHORT_ARABIC_PAUSE_MS,
        isArabic: true,
      },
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

function parseRetryMs(msg: string): number {
  const m = msg.match(/retry in\s+([\d.]+)\s*s/i);
  if (m) {
    return Math.ceil(Number(m[1]) * 1000) + 2500;
  }
  return 25000;
}

let lastRequestTime = 0;

async function synthesizeGroupedText(
  text: string,
  label: string
): Promise<Buffer> {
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

  const maxAttempts = 6;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const now = Date.now();
    const waitGap = Math.max(0, lastRequestTime + MIN_REQUEST_INTERVAL_MS - now);
    if (waitGap > 0) {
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
      const is429 = msg.includes('429') || msg.toUpperCase().includes('RATE LIMIT');
      const delay = is429 ? parseRetryMs(msg) : 4000 * attempt;
      console.warn(
        `  [RETRY ${attempt}/${maxAttempts}] ${label}: ${msg.slice(0, 120)} -> wait ${(delay / 1000).toFixed(0)}s`
      );
      if (attempt === maxAttempts) throw err;
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw new Error(`Failed after retries: ${label}`);
}

/**
 * Groups consecutive uncached segments into ~1600-char TTS calls to respect 3 RPM free-tier
 * limits while preserving all already-cached individual segment PCMs cleanly.
 */
function buildSynthesisUnits(
  segments: Segment[],
  maxChars = 3100
): Array<{ text: string; pauseBeforeMs: number; label: string }> {
  const units: Array<{ text: string; pauseBeforeMs: number; label: string }> = [];
  let pending: Segment[] = [];
  let pendingChars = 0;

  const flush = () => {
    if (pending.length === 0) return;
    units.push({
      text: pending.map((s) => s.text).join('\n\n'),
      pauseBeforeMs: pending[0].pauseBeforeMs,
      label: `${pending.length}seg`,
    });
    pending = [];
    pendingChars = 0;
  };

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const cached = fs.existsSync(cachePathFor(seg.text));
    if (cached) {
      flush();
      units.push({
        text: seg.text,
        pauseBeforeMs: seg.pauseBeforeMs,
        label: `seg${i + 1}`,
      });
      continue;
    }

    if (pending.length > 0 && pendingChars + 2 + seg.text.length > maxChars) {
      flush();
    }
    pending.push(seg);
    pendingChars += (pendingChars > 0 ? 2 : 0) + seg.text.length;
  }
  flush();
  return units;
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

  // Preview exact number of API calls needed
  let totalCalls = 0;
  for (const ch of CHAPTERS) {
    const units = buildSynthesisUnits(ch.segments);
    const uncached = units.filter((u) => !fs.existsSync(cachePathFor(u.text)));
    console.log(
      `Plan Ch${ch.numberLabel}: ${units.length} units (${uncached.length} to synthesize)`
    );
    totalCalls += uncached.length;
  }
  console.log(`Total API calls needed: ${totalCalls}\n`);

  const masterPcmParts: Buffer[] = [];
  const metaSummary: Array<{
    id: number;
    numberLabel: string;
    title: string;
    mp3Url: string;
    durationSec: number;
    sizeBytes: number;
    timeRange: string;
    peaks: number[];
    paragraphs: string[];
  }> = [];

  let cursorSec = 0;

  for (let cIdx = 0; cIdx < CHAPTERS.length; cIdx++) {
    const ch = CHAPTERS[cIdx];
    const units = buildSynthesisUnits(ch.segments);
    console.log(`\n=== Chapter ${ch.numberLabel}: ${ch.title} ===`);
    const chParts: Buffer[] = [];

    for (let uIdx = 0; uIdx < units.length; uIdx++) {
      const unit = units[uIdx];
      if (unit.pauseBeforeMs > 0 && chParts.length > 0) {
        chParts.push(silenceBuffer(unit.pauseBeforeMs));
      }
      const pcm = await synthesizeGroupedText(
        unit.text,
        `Ch${ch.numberLabel}.${uIdx + 1}(${unit.label})`
      );
      chParts.push(pcm);
    }

    const chPcm = Buffer.concat(chParts);
    const chWavPath = path.join(CACHE_DIR, `ch_${ch.numberLabel}.wav`);
    const chMp3Name = `keajaiban-kalbu-${ch.numberLabel}.mp3`;
    const chMp3Path = path.join(OUT_DIR, chMp3Name);
    fs.writeFileSync(chWavPath, buildWav([chPcm]));
    encodeMp3(chWavPath, chMp3Path);

    const durSec = Number((chPcm.length / BYTES_PER_SEC).toFixed(2));
    const stat = fs.statSync(chMp3Path);
    const fmt = (s: number) => {
      const total = Math.round(s);
      const m = Math.floor(total / 60);
      const sec = total % 60;
      return `${m}:${String(sec).padStart(2, '0')}`;
    };
    const startSec = cursorSec;
    const endSec = startSec + durSec;
    cursorSec = endSec + INTER_CHAPTER_PAUSE_MS / 1000;

    metaSummary.push({
      id: ch.id,
      numberLabel: ch.numberLabel,
      title: ch.title,
      mp3Url: `/assets/audio/${chMp3Name}`,
      durationSec: durSec,
      sizeBytes: stat.size,
      timeRange: `${fmt(startSec)}–${fmt(endSec)}`,
      peaks: extractWaveformPeaks(chPcm, 92),
      paragraphs: ch.segments.map((s) => s.text),
    });

    if (cIdx > 0) {
      masterPcmParts.push(silenceBuffer(INTER_CHAPTER_PAUSE_MS));
    }
    masterPcmParts.push(chPcm);
    console.log(
      `-> Saved ${chMp3Name}: ${durSec.toFixed(1)}s, ${(stat.size / 1024).toFixed(0)} KB`
    );
  }

  const masterPcm = Buffer.concat(masterPcmParts);
  const masterWavPath = path.join(CACHE_DIR, 'keajaiban_kalbu_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'keajaiban-kalbu-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  // Also emit the ready-to-import TypeScript data file directly!
  const tsOutPath = path.resolve(
    process.cwd(),
    'src/data/keajaibanKalbuData.ts'
  );
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const KEAJAIBAN_KALBU_VOLUME_ID = 101;
export const KEAJAIBAN_KALBU_MASTER_MP3_URL = '/assets/audio/keajaiban-kalbu-lengkap.mp3';
export const KEAJAIBAN_KALBU_MASTER_DURATION_SEC = ${masterDurSec};
export const KEAJAIBAN_KALBU_MASTER_SIZE_BYTES = ${masterStat.size};

export const KEAJAIBAN_KALBU_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary.map((m) => ({
      id: m.id,
      numberLabel: m.numberLabel,
      title: m.title,
      timeRange: m.timeRange,
      estimatedSeconds: Math.round(m.durationSec),
      paragraphs: m.paragraphs,
      embeddedAudioUrl: m.mp3Url,
      embeddedDurationSec: m.durationSec,
      embeddedSizeBytes: m.sizeBytes,
      embeddedPeaks: m.peaks,
    })),
    null,
    2
  )};

export const KEAJAIBAN_KALBU_VOLUME: VolumeRecord = {
  id: KEAJAIBAN_KALBU_VOLUME_ID,
  category: 'intisari-topik',
  topicTag: 'Kalbu',
  hasArabic: true,
  title: 'Keajaiban Kalbu',
  subtitle:
    'Syarhu ‘Aja’ibil Qalbi — Rubu’ al-Muhlikat, Ihya’ ‘Ulumiddin karya Imam al-Ghazali',
  pdfName: null,
  pdfUrl: null,
  pdfBlob: null,
  pdfPageCount: null,
  embeddedMasterMp3Url: KEAJAIBAN_KALBU_MASTER_MP3_URL,
  embeddedMasterDurationSec: KEAJAIBAN_KALBU_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: KEAJAIBAN_KALBU_MASTER_SIZE_BYTES,
  chapters: KEAJAIBAN_KALBU_CHAPTERS,
  isBuiltIn: true,
  updatedAt: ${Date.now()},
};
`;
  fs.writeFileSync(tsOutPath, tsContent);
  console.log(`Embedded TS module written to ${tsOutPath}`);
}

main().catch((err) => {
  console.error('FATAL:', err);
  process.exit(1);
});
