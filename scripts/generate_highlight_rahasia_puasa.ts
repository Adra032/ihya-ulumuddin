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

const CACHE_DIR = '/tmp/pilihan_puasa_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/2b_Narasi_20_Menit_Intisari_Rahasia_Puasa_adb3ecc9.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const RAHASIA_PUASA_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Pembuka, Keistimewaan, Kerangka Lahir, dan Tiga Tingkatan Puasa',
    displayParagraphs: [
      'Narasi 20 Menit: Intisari Rahasia Puasa',
      'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali.',
      '1. Pembuka',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Sudah berapa Ramadhan kita lewati? Sepuluh, dua puluh, lima puluh? Setiap tahun kita sahur, menahan lapar, menunggu adzan Maghrib, lalu berbuka. Tetapi coba tanyakan: setelah sekian banyak Ramadhan, apa yang berubah? Lisan kita makin terjaga, atau sama saja? Hati kita makin lembut, atau hanya jadwal makan yang pindah?',
      'Imam al-Ghazali menamai pembahasan ini asrar ash-shaum (أَسْرَارُ الصَّوْمِ), rahasia puasa. Shaum (صَوْم) atau shiyam (صِيَام) secara bahasa berarti menahan. Dalam syariat, ia menahan diri dari hal yang membatalkan, sejak terbit fajar sampai matahari terbenam, disertai niat. Al-Ghazali menerima pengertian itu, lalu bertanya lebih jauh: apa saja yang seharusnya ditahan?',
      'Malam ini kita akan membahas keutamaan puasa, hukum lahirnya, tiga tingkatannya, enam adab batinnya, lalu puasa sunnah. Mari dengarkan dengan tenang.',
      '2. Keistimewaan puasa',
      'Dalam hadis qudsi, Allah berfirman: ash-shaumu li wa ana ajzi bih (الصَّوْمُ لِي وَأَنَا أَجْزِي بِهِ), puasa itu untuk-Ku, dan Aku sendiri yang akan membalasnya. Amal kebaikan lain dilipatgandakan sepuluh sampai tujuh ratus kali. Puasa diberi tempat tersendiri.',
      'Bukankah semua ibadah untuk Allah? Benar. Lalu apa istimewanya puasa? Al-Ghazali menjelaskan dua hal. Pertama, puasa adalah menahan, dan ia tidak terlihat. Orang shalat tampak gerakannya. Orang bersedekah bisa tampak pemberiannya. Tetapi orang berpuasa bisa saja minum diam-diam tanpa ada yang tahu. Kalau ia tetap menahan diri, saksinya hanya Allah. Di situlah ikhlas (إِخْلَاص) diuji.',
      'Kedua, puasa memukul senjata setan, yaitu hawa nafsu. Nabi mengingatkan bahwa setan menyusup dalam diri manusia seperti aliran darah. Nafsu tumbuh subur oleh makan dan minum tanpa kendali. Ketika perut diatur, jalan itu menyempit.',
      'Puasa juga dekat dengan shabr (صَبْر), kesabaran. Al-Qur’an dalam surah Az-Zumar ayat 10 menjanjikan pahala tanpa batas bagi orang yang sabar.',
      'Al-Qur’an juga berkata dalam surah As-Sajdah ayat 17 bahwa tidak seorang pun tahu kesenangan yang disembunyikan untuk mereka sebagai balasan amal. Sebagian ulama mengaitkan ayat ini dengan orang yang berpuasa. Ibadahnya tersembunyi, balasannya pun disimpan sebagai kejutan. Jadi ketika tenggorokan kering di tengah hari dan tidak seorang pun memuji kita, ingatlah: ada yang melihat, dan Dia tidak pernah lupa.',
      'Ada pintu surga bernama Ar-Rayyan (الرَّيَّان), khusus bagi orang yang berpuasa. Ada dua kegembiraan bagi mereka: saat berbuka, dan saat berjumpa dengan Tuhannya. Bahkan bau mulut orang berpuasa lebih disukai Allah daripada harum kasturi. Yang tampak tidak sedap di mata manusia, mulia di sisi Allah, karena lahir dari ketaatan.',
      'Dan ketika Ramadhan (رَمَضَان) tiba, pintu surga dibuka, pintu neraka ditutup, setan dibelenggu. Jalannya dimudahkan. Tinggal kita: mau melangkah atau tidak?',
      '3. Kerangka lahir puasa',
      'Sebelum menyelami batin, luruskan dulu yang lahir. Awal Ramadhan ditetapkan dengan ru’yatul hilal (رُؤْيَةُ الْهِلَالِ), melihat bulan sabit. Jika tertutup, bulan Sya’ban disempurnakan tiga puluh hari.',
      'Kemudian niat (نِيَّة). Untuk puasa wajib, niat dipasang pada malam hari, dan dalam mazhab Syafi’i diperbarui setiap malam. Niat adalah tekad di hati: besok saya berpuasa Ramadhan karena Allah.',
      'Lalu imsak (إِمْسَاك), menahan diri. Puasa batal antara lain karena sengaja makan dan minum, memasukkan sesuatu ke dalam tubuh melalui rongga yang terbuka, berhubungan suami istri, sengaja mengeluarkan mani, dan sengaja muntah. Yang tidak disengaja atau karena lupa, seperti minum karena benar-benar lupa, tidak membatalkan.',
      'Bagi yang meninggalkan puasa ada ketentuannya. Qadha’ (قَضَاء), mengganti di hari lain, misalnya karena sakit, safar, atau haid. Fidyah (فِدْيَة), memberi makan orang miskin, antara lain bagi orang tua renta yang tidak lagi mampu. Ibu hamil dan menyusui punya rincian tersendiri. Dan kaffarah (كَفَّارَة), tebusan berat bagi yang merusak puasa Ramadhan dengan hubungan suami istri di siang hari.',
      'Ingat, keringanan itu rahmat. Orang yang sakit, hamil, atau lanjut usia jangan memaksakan diri. Tanyakan kepada dokter tentang keadaan badan, dan kepada ulama tentang kewajiban penggantinya.',
      'Adapun sunnahnya: mengakhirkan sahur (سَحُور) dan menyegerakan ifthar (إِفْطَار), berbuka, dengan kurma atau air sebelum shalat Maghrib. Doa berbuka yang masyhur: dzahabazh zhama’u wabtallatil ‘uruqu wa tsabatal ajru insya Allah (ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ), telah hilang dahaga, telah basah urat-urat, dan telah tetap pahala, jika Allah menghendaki.',
      '4. Tiga tingkatan puasa',
      'Sekarang kita sampai pada bagian yang paling terkenal. Al-Ghazali membagi puasa menjadi tiga tingkatan.',
      'Pertama, shaumul ‘umum (صَوْمُ الْعُمُومِ), puasa orang kebanyakan. Menahan perut dan kemaluan dari syahwatnya. Ini sah, tetapi tingkatan paling dasar.',
      'Kedua, shaumul khushush (صَوْمُ الْخُصُوصِ), puasa orang khusus, puasanya orang saleh. Ditambah menahan pendengaran, penglihatan, lisan, tangan, kaki, dan seluruh anggota dari dosa.',
      'Ketiga, shaumu khushushil khushush (صَوْمُ خُصُوصِ الْخُصُوصِ), puasa yang paling khusus. Hati pun berpuasa dari keinginan rendah dan pikiran yang memalingkan dari Allah. Ini derajat para nabi, shiddiqin (صِدِّيقِين), dan muqarrabin (مُقَرَّبِين), orang-orang yang didekatkan.',
      'Dalam kitab ini dikutip ucapan seorang arif: orang yang sepanjang siang sibuk memikirkan menu berbuka, puasanya sudah berkurang. Kedengarannya berat. Kita mungkin belum sampai ke tingkat ketiga. Tidak apa-apa. Tetapi jangan betah di tingkat pertama. Target yang realistis bagi kita adalah naik ke tingkat kedua. Caranya ada enam.',
      'Bayangkan dua orang yang sama-sama berpuasa. Keduanya sahur pada jam yang sama dan berbuka pada jam yang sama. Yang pertama mengisi siangnya dengan keluhan, tontonan tanpa henti, dan amarah dengan alasan sedang lapar. Yang kedua menahan diri, tetap bekerja dengan jujur, dan meluangkan waktu untuk mengingat Allah. Di mata manusia, keduanya berpuasa. Di sisi Allah, nilainya bisa sangat jauh berbeda. Kita mau menjadi yang mana?',
    ],
    spokenParagraphs: [
      'Jilid 2 Bagian Keempat: Rahasia Puasa.',
      'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali.',
      'Pembuka.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Sudah berapa Ramadhan kita lewati? Sepuluh, dua puluh, lima puluh? Setiap tahun kita sahur, menahan lapar, menunggu adzan Maghrib, lalu berbuka. Tetapi coba tanyakan: setelah sekian banyak Ramadhan, apa yang berubah? Lisan kita makin terjaga, atau sama saja? Hati kita makin lembut, atau hanya jadwal makan yang pindah?',
      'Imam al-Ghazali menamai pembahasan ini asrar ash-shaum, rahasia puasa. Shaum atau shiyam secara bahasa berarti menahan. Dalam syariat, ia menahan diri dari hal yang membatalkan, sejak terbit fajar sampai matahari terbenam, disertai niat. Al-Ghazali menerima pengertian itu, lalu bertanya lebih jauh: apa saja yang seharusnya ditahan?',
      'Malam ini kita akan membahas keutamaan puasa, hukum lahirnya, tiga tingkatannya, enam adab batinnya, lalu puasa sunnah. Mari dengarkan dengan tenang.',
      'Keistimewaan puasa.',
      'Dalam hadis qudsi, Allah berfirman: ash-shaumu li wa ana ajzi bih, puasa itu untuk-Ku, dan Aku sendiri yang akan membalasnya. Amal kebaikan lain dilipatgandakan sepuluh sampai tujuh ratus kali. Puasa diberi tempat tersendiri.',
      'Bukankah semua ibadah untuk Allah? Benar. Lalu apa istimewanya puasa? Al-Ghazali menjelaskan dua hal. Pertama, puasa adalah menahan, dan ia tidak terlihat. Orang shalat tampak gerakannya. Orang bersedekah bisa tampak pemberiannya. Tetapi orang berpuasa bisa saja minum diam-diam tanpa ada yang tahu. Kalau ia tetap menahan diri, saksinya hanya Allah. Di situlah ikhlas diuji.',
      'Kedua, puasa memukul senjata setan, yaitu hawa nafsu. Nabi mengingatkan bahwa setan menyusup dalam diri manusia seperti aliran darah. Nafsu tumbuh subur oleh makan dan minum tanpa kendali. Ketika perut diatur, jalan itu menyempit.',
      'Puasa juga dekat dengan shabr, kesabaran. Al-Qur’an dalam surah Az-Zumar ayat 10 menjanjikan pahala tanpa batas bagi orang yang sabar.',
      'Al-Qur’an juga berkata dalam surah As-Sajdah ayat 17 bahwa tidak seorang pun tahu kesenangan yang disembunyikan untuk mereka sebagai balasan amal. Sebagian ulama mengaitkan ayat ini dengan orang yang berpuasa. Ibadahnya tersembunyi, balasannya pun disimpan sebagai kejutan. Jadi ketika tenggorokan kering di tengah hari dan tidak seorang pun memuji kita, ingatlah: ada yang melihat, dan Dia tidak pernah lupa.',
      'Ada pintu surga bernama Ar-Rayyan, khusus bagi orang yang berpuasa. Ada dua kegembiraan bagi mereka: saat berbuka, dan saat berjumpa dengan Tuhannya. Bahkan bau mulut orang berpuasa lebih disukai Allah daripada harum kasturi. Yang tampak tidak sedap di mata manusia, mulia di sisi Allah, karena lahir dari ketaatan.',
      'Dan ketika Ramadhan tiba, pintu surga dibuka, pintu neraka ditutup, setan dibelenggu. Jalannya dimudahkan. Tinggal kita: mau melangkah atau tidak?',
      'Kerangka lahir puasa.',
      'Sebelum menyelami batin, luruskan dulu yang lahir. Awal Ramadhan ditetapkan dengan ru’yatul hilal, melihat bulan sabit. Jika tertutup, bulan Sya’ban disempurnakan tiga puluh hari.',
      'Kemudian niat. Untuk puasa wajib, niat dipasang pada malam hari, dan dalam mazhab Syafi’i diperbarui setiap malam. Niat adalah tekad di hati: besok saya berpuasa Ramadhan karena Allah.',
      'Lalu imsak, menahan diri. Puasa batal antara lain karena sengaja makan dan minum, memasukkan sesuatu ke dalam tubuh melalui rongga yang terbuka, berhubungan suami istri, sengaja mengeluarkan mani, dan sengaja muntah. Yang tidak disengaja atau karena lupa, seperti minum karena benar-benar lupa, tidak membatalkan.',
      'Bagi yang meninggalkan puasa ada ketentuannya. Qadha’, mengganti di hari lain, misalnya karena sakit, safar, atau haid. Fidyah, memberi makan orang miskin, antara lain bagi orang tua renta yang tidak lagi mampu. Ibu hamil dan menyusui punya rincian tersendiri. Dan kaffarah, tebusan berat bagi yang merusak puasa Ramadhan dengan hubungan suami istri di siang hari.',
      'Ingat, keringanan itu rahmat. Orang yang sakit, hamil, atau lanjut usia jangan memaksakan diri. Tanyakan kepada dokter tentang keadaan badan, dan kepada ulama tentang kewajiban penggantinya.',
      'Adapun sunnahnya: mengakhirkan sahur dan menyegerakan ifthar, berbuka, dengan kurma atau air sebelum shalat Maghrib. Doa berbuka yang masyhur: dzahabazh zhama’u wabtallatil ‘uruqu wa tsabatal ajru insya Allah, telah hilang dahaga, telah basah urat-urat, dan telah tetap pahala, jika Allah menghendaki.',
      'Tiga tingkatan puasa.',
      'Sekarang kita sampai pada bagian yang paling terkenal. Al-Ghazali membagi puasa menjadi tiga tingkatan.',
      'Pertama, shaumul ‘umum, puasa orang kebanyakan. Menahan perut dan kemaluan dari syahwatnya. Ini sah, tetapi tingkatan paling dasar.',
      'Kedua, shaumul khushush, puasa orang khusus, puasanya orang saleh. Ditambah menahan pendengaran, penglihatan, lisan, tangan, kaki, dan seluruh anggota dari dosa.',
      'Ketiga, shaumu khushushil khushush, puasa yang paling khusus. Hati pun berpuasa dari keinginan rendah dan pikiran yang memalingkan dari Allah. Ini derajat para nabi, shiddiqin, dan muqarrabin, orang-orang yang didekatkan.',
      'Dalam kitab ini dikutip ucapan seorang arif: orang yang sepanjang siang sibuk memikirkan menu berbuka, puasanya sudah berkurang. Kedengarannya berat. Kita mungkin belum sampai ke tingkat ketiga. Tidak apa-apa. Tetapi jangan betah di tingkat pertama. Target yang realistis bagi kita adalah naik ke tingkat kedua. Caranya ada enam.',
      'Bayangkan dua orang yang sama-sama berpuasa. Keduanya sahur pada jam yang sama dan berbuka pada jam yang sama. Yang pertama mengisi siangnya dengan keluhan, tontonan tanpa henti, dan amarah dengan alasan sedang lapar. Yang kedua menahan diri, tetap bekerja dengan jujur, dan meluangkan waktu untuk mengingat Allah. Di mata manusia, keduanya berpuasa. Di sisi Allah, nilainya bisa sangat jauh berbeda. Kita mau menjadi yang mana?',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Enam Adab Batin, Menghidupkan Ramadhan, Puasa Sunnah, dan Penutup',
    displayParagraphs: [
      '5. Adab pertama dan kedua: mata dan lisan',
      'Pertama, ghadhdhul bashar (غَضُّ الْبَصَرِ), menundukkan pandangan. Jaga mata dari yang haram, yang tercela, dan yang melalaikan dari mengingat Allah. Hari ini pintu pandangan ada di genggaman kita. Jari menggulir layar, mata menelan apa saja. Kalau perut berpuasa tetapi mata berpesta, apa yang sedang kita latih?',
      'Kedua, hifzhul lisan (حِفْظُ اللِّسَانِ), menjaga lisan. Jauhi kadzib (كَذِب) atau dusta, ghibah (غِيبَة) atau menggunjing, namimah (نَمِيمَة) atau adu domba, sumpah palsu, kata kotor, hinaan, dan pertengkaran. Ganti dengan dzikir dan bacaan Al-Qur’an. Kalau tidak ada yang baik untuk diucapkan, diam.',
      'Nabi mengajarkan bahwa puasa adalah junnah (جُنَّة), perisai. Maka jangan berkata keji dan jangan bertindak bodoh. Jika ada yang memaki atau mengajak bertengkar, katakan: inni sha’im (إِنِّي صَائِمٌ), sesungguhnya aku sedang berpuasa. Kalimat itu bukan hanya untuk lawan bicara. Itu juga pengingat untuk diri sendiri.',
      'Termasuk lisan adalah jempol. Komentar pedas, pesan berantai yang belum jelas, sindiran di status, semuanya ucapan kita. Perisai yang kita lubangi sendiri tidak akan melindungi.',
      'Sufyan ats-Tsauri dan Mujahid mengingatkan bahwa gunjingan dan dusta merusak puasa. Para ulama menjelaskan bahwa yang rusak terutama adalah nilai dan pahalanya; secara fikih puasanya umumnya tetap dipandang sah. Tetapi jangan jadikan itu alasan untuk merasa aman. Apa gunanya gugur kewajiban, kalau kita pulang dengan tangan kosong? Sebelum berbicara, saringlah tiga hal: benarkah, perlukah, dan akankah melukai?',
      '6. Adab ketiga dan keempat: telinga dan seluruh badan',
      'Ketiga, menjaga pendengaran. Apa yang haram diucapkan, haram pula dinikmati untuk didengar. Al-Qur’an dalam surah An-Nisa ayat 140 memperingatkan orang yang duduk bersama pelaku keburukan dalam ucapan, bahwa ia bisa serupa dengan mereka. Ketika obrolan berubah menjadi gunjingan, kita punya tiga pilihan yang baik: mengingatkan dengan lembut, mengalihkan pembicaraan, atau pergi.',
      'Keempat, menjaga tangan, kaki, perut, dan anggota lainnya. Termasuk menjauhkan makanan berbuka dari yang haram (حَرَام) dan syubhat (شُبْهَة), yang tidak jelas halalnya. Apa artinya seharian menahan yang halal, lalu berbuka dengan yang haram? Al-Ghazali mengumpamakannya seperti orang yang membangun istana dengan menghancurkan sebuah kota.',
      'Nabi bersabda, banyak orang berpuasa tidak memperoleh dari puasanya selain lapar dan haus. Kalimat ini seharusnya membuat kita gelisah. Jangan-jangan kita lelah seharian, sementara pahalanya bocor lewat dosa yang kita anggap ringan. Harta yang diambil dengan curang, timbangan yang dikurangi, jam kerja yang dikorupsi dengan alasan lemas, semua itu perlu kita periksa.',
      '7. Adab kelima: jangan balas dendam di meja makan',
      'Kelima, tidak berlebihan saat berbuka, sekalipun makanannya halal. Perut yang penuh sesak bukan hal yang terpuji.',
      'Pikirkan baik-baik. Tujuan puasa adalah melemahkan dorongan nafsu dan menguatkan taqwa (تَقْوَى). Kalau siang ditahan, lalu malam dibalas berlipat, dengan hidangan yang lebih banyak daripada bulan biasa, di mana latihannya? Lapar siang hari justru menjadi persiapan untuk pesta malam.',
      'Maka ambil secukupnya. Sisakan ruang agar badan masih ringan untuk tarawih, membaca Al-Qur’an, dan bangun malam. Dan ingat orang lain. Rasa lapar yang kita rasakan beberapa jam adalah keadaan harian bagi sebagian saudara kita. Kelebihan makanan kita bisa menjadi ifthar mereka.',
      'Cobalah cara sederhana. Berbukalah dengan yang ringan, lalu shalat Maghrib. Sesudah itu makan dengan tenang, satu porsi yang wajar. Jangan memasak atau membeli karena lapar mata. Makanan yang akhirnya terbuang adalah tanda bahwa nafsu sedang memimpin. Bila satu rumah sepakat menyederhanakan hidangan, ibu atau siapa pun yang memasak juga punya waktu untuk beribadah. Ramadhan milik seluruh keluarga, bukan hanya milik orang yang duduk menunggu di meja.',
      '8. Adab keenam: antara takut dan harap',
      'Keenam, menjaga hati sesudah berbuka, antara khauf (خَوْف), takut, dan raja’ (رَجَاء), harap. Kita tidak tahu apakah puasa hari ini diterima atau ditolak. Takut membuat kita tidak sombong. Harap membuat kita tidak putus asa.',
      'Al-Hasan al-Bashri dikisahkan melewati orang-orang yang tertawa-tawa dalam kelalaian di siang Ramadhan. Ia mengingatkan bahwa bulan ini adalah arena berlomba dalam ketaatan. Perlombaan itu belum selesai saat adzan Maghrib.',
      'Puasa juga amanah (أَمَانَة). Pendengaran, penglihatan, dan lisan adalah titipan. Dengan menahan diri, manusia meneladani para malaikat yang taat. Dengan menuruti nafsu tanpa batas, ia turun mendekati derajat hewan. Kita diberi akal untuk memilih.',
      'Maka tutup setiap hari puasa dengan pemeriksaan singkat. Siapa yang tadi saya lukai? Apa yang tadi saya lihat? Kapan hati saya paling jauh dari Allah? Lalu beristighfar, dan rencanakan perbaikan untuk esok. Tiga puluh hari pemeriksaan seperti ini akan membentuk kebiasaan yang jauh lebih berharga daripada sekadar turunnya berat badan.',
      '9. Menghidupkan Ramadhan',
      'Di samping menahan, ada amal yang diperbanyak. Shadaqah (صَدَقَة), sedekah. Tilawah (تِلَاوَة) disertai tadabbur (تَدَبُّر), membaca Al-Qur’an dan merenunginya. Dan i’tikaf (اِعْتِكَاف), berdiam di masjid untuk beribadah, terutama pada sepuluh malam terakhir.',
      'Nabi makin bersungguh-sungguh pada sepuluh malam itu dan membangunkan keluarganya. Di sanalah diharapkan lailatul qadr (لَيْلَةُ الْقَدْرِ), malam yang lebih baik daripada seribu bulan. Sering kali justru pada hari-hari itu kita sibuk dengan pusat belanja. Aturlah urusan hari raya lebih awal, agar akhir Ramadhan tidak habis di antrean.',
      '10. Puasa sunnah',
      'Latihan tidak berhenti di bulan Ramadhan. Setiap tahun ada puasa ‘Arafah (عَرَفَة) bagi yang tidak sedang wukuf, puasa ‘Asyura (عَاشُورَاء), serta memperbanyak puasa di bulan Muharram dan Sya’ban.',
      'Setiap bulan ada ayyamul bidh (أَيَّامُ الْبِيضِ), tanggal tiga belas, empat belas, dan lima belas. Setiap pekan ada Senin dan Kamis. Hari Jumat juga mulia, tetapi jangan dikhususkan sendirian untuk berpuasa; sertai dengan hari sebelum atau sesudahnya.',
      'Puasa sunnah yang paling utama adalah shaumu Dawud (صَوْمُ دَاوُدَ), sehari puasa sehari berbuka. Ketika ada sahabat ingin lebih dari itu, Nabi menahannya. Artinya, semangat pun perlu batas. Pilih yang sanggup kita jaga, tanpa menelantarkan keluarga, pekerjaan, dan kesehatan.',
      'Mengapa puasa sunnah perlu? Karena nafsu yang dilatih sebulan bisa liar kembali dalam sebelas bulan. Satu hari puasa di tengah kesibukan mengingatkan bahwa kita sanggup berkata tidak kepada diri sendiri. Bila masih punya utang puasa Ramadhan, dahulukan melunasinya. Dan bagi suami atau istri, ibadah sunnah pun dijalankan dengan memperhatikan hak pasangan. Ibadah yang benar tidak membuat orang di sekitar kita terlantar.',
      '11. Penutup',
      'Rahasia puasa bisa diringkas dalam satu kalimat: tahan perutmu, lalu tahan juga dirimu.',
      'Pada puasa berikutnya, pilih satu anggota badan yang paling sering membuat kita tergelincir. Mata, lisan, atau jempol. Jaga yang satu itu sungguh-sungguh, dari fajar sampai terbenam matahari. Lalu teruskan sesudahnya.',
      'Semoga Allah menerima puasa kita, mengampuni kekurangannya, mempertemukan kita dengan Ramadhan berikutnya, dan memasukkan kita melalui pintu Ar-Rayyan. Aamiin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Adab pertama dan kedua: mata dan lisan.',
      'Pertama, ghadhdhul bashar, menundukkan pandangan. Jaga mata dari yang haram, yang tercela, dan yang melalaikan dari mengingat Allah. Hari ini pintu pandangan ada di genggaman kita. Jari menggulir layar, mata menelan apa saja. Kalau perut berpuasa tetapi mata berpesta, apa yang sedang kita latih?',
      'Kedua, hifzhul lisan, menjaga lisan. Jauhi kadzib atau dusta, ghibah atau menggunjing, namimah atau adu domba, sumpah palsu, kata kotor, hinaan, dan pertengkaran. Ganti dengan dzikir dan bacaan Al-Qur’an. Kalau tidak ada yang baik untuk diucapkan, diam.',
      'Nabi mengajarkan bahwa puasa adalah junnah, perisai. Maka jangan berkata keji dan jangan bertindak bodoh. Jika ada yang memaki atau mengajak bertengkar, katakan: inni sha’im, sesungguhnya aku sedang berpuasa. Kalimat itu bukan hanya untuk lawan bicara. Itu juga pengingat untuk diri sendiri.',
      'Termasuk lisan adalah jempol. Komentar pedas, pesan berantai yang belum jelas, sindiran di status, semuanya ucapan kita. Perisai yang kita lubangi sendiri tidak akan melindungi.',
      'Sufyan ats-Tsauri dan Mujahid mengingatkan bahwa gunjingan dan dusta merusak puasa. Para ulama menjelaskan bahwa yang rusak terutama adalah nilai dan pahalanya; secara fikih puasanya umumnya tetap dipandang sah. Tetapi jangan jadikan itu alasan untuk merasa aman. Apa gunanya gugur kewajiban, kalau kita pulang dengan tangan kosong? Sebelum berbicara, saringlah tiga hal: benarkah, perlukah, dan akankah melukai?',
      'Adab ketiga dan keempat: telinga dan seluruh badan.',
      'Ketiga, menjaga pendengaran. Apa yang haram diucapkan, haram pula dinikmati untuk didengar. Al-Qur’an dalam surah An-Nisa ayat 140 memperingatkan orang yang duduk bersama pelaku keburukan dalam ucapan, bahwa ia bisa serupa dengan mereka. Ketika obrolan berubah menjadi gunjingan, kita punya tiga pilihan yang baik: mengingatkan dengan lembut, mengalihkan pembicaraan, atau pergi.',
      'Keempat, menjaga tangan, kaki, perut, dan anggota lainnya. Termasuk menjauhkan makanan berbuka dari yang haram dan syubhat, yang tidak jelas halalnya. Apa artinya seharian menahan yang halal, lalu berbuka dengan yang haram? Al-Ghazali mengumpamakannya seperti orang yang membangun istana dengan menghancurkan sebuah kota.',
      'Nabi bersabda, banyak orang berpuasa tidak memperoleh dari puasanya selain lapar dan haus. Kalimat ini seharusnya membuat kita gelisah. Jangan-jangan kita lelah seharian, sementara pahalanya bocor lewat dosa yang kita anggap ringan. Harta yang diambil dengan curang, timbangan yang dikurangi, jam kerja yang dikorupsi dengan alasan lemas, semua itu perlu kita periksa.',
      'Adab kelima: jangan balas dendam di meja makan.',
      'Kelima, tidak berlebihan saat berbuka, sekalipun makanannya halal. Perut yang penuh sesak bukan hal yang terpuji.',
      'Pikirkan baik-baik. Tujuan puasa adalah melemahkan dorongan nafsu dan menguatkan taqwa. Kalau siang ditahan, lalu malam dibalas berlipat, dengan hidangan yang lebih banyak daripada bulan biasa, di mana latihannya? Lapar siang hari justru menjadi persiapan untuk pesta malam.',
      'Maka ambil secukupnya. Sisakan ruang agar badan masih ringan untuk tarawih, membaca Al-Qur’an, dan bangun malam. Dan ingat orang lain. Rasa lapar yang kita rasakan beberapa jam adalah keadaan harian bagi sebagian saudara kita. Kelebihan makanan kita bisa menjadi ifthar mereka.',
      'Cobalah cara sederhana. Berbukalah dengan yang ringan, lalu shalat Maghrib. Sesudah itu makan dengan tenang, satu porsi yang wajar. Jangan memasak atau membeli karena lapar mata. Makanan yang akhirnya terbuang adalah tanda bahwa nafsu sedang memimpin. Bila satu rumah sepakat menyederhanakan hidangan, ibu atau siapa pun yang memasak juga punya waktu untuk beribadah. Ramadhan milik seluruh keluarga, bukan hanya milik orang yang duduk menunggu di meja.',
      'Adab keenam: antara takut dan harap.',
      'Keenam, menjaga hati sesudah berbuka, antara khauf, takut, dan raja’, harap. Kita tidak tahu apakah puasa hari ini diterima atau ditolak. Takut membuat kita tidak sombong. Harap membuat kita tidak putus asa.',
      'Al-Hasan al-Bashri dikisahkan melewati orang-orang yang tertawa-tawa dalam kelalaian di siang Ramadhan. Ia mengingatkan bahwa bulan ini adalah arena berlomba dalam ketaatan. Perlombaan itu belum selesai saat adzan Maghrib.',
      'Puasa juga amanah. Pendengaran, penglihatan, dan lisan adalah titipan. Dengan menahan diri, manusia meneladani para malaikat yang taat. Dengan menuruti nafsu tanpa batas, ia turun mendekati derajat hewan. Kita diberi akal untuk memilih.',
      'Maka tutup setiap hari puasa dengan pemeriksaan singkat. Siapa yang tadi saya lukai? Apa yang tadi saya lihat? Kapan hati saya paling jauh dari Allah? Lalu beristighfar, dan rencanakan perbaikan untuk esok. Tiga puluh hari pemeriksaan seperti ini akan membentuk kebiasaan yang jauh lebih berharga daripada sekadar turunnya berat badan.',
      'Menghidupkan Ramadhan.',
      'Di samping menahan, ada amal yang diperbanyak. Shadaqah, sedekah. Tilawah disertai tadabbur, membaca Al-Qur’an dan merenunginya. Dan i’tikaf, berdiam di masjid untuk beribadah, terutama pada sepuluh malam terakhir.',
      'Nabi makin bersungguh-sungguh pada sepuluh malam itu dan membangunkan keluarganya. Di sanalah diharapkan lailatul qadr, malam yang lebih baik daripada seribu bulan. Sering kali justru pada hari-hari itu kita sibuk dengan pusat belanja. Aturlah urusan hari raya lebih awal, agar akhir Ramadhan tidak habis di antrean.',
      'Puasa sunnah.',
      'Latihan tidak berhenti di bulan Ramadhan. Setiap tahun ada puasa ‘Arafah bagi yang tidak sedang wukuf, puasa ‘Asyura, serta memperbanyak puasa di bulan Muharram dan Sya’ban.',
      'Setiap bulan ada ayyamul bidh, tanggal tiga belas, empat belas, dan lima belas. Setiap pekan ada Senin dan Kamis. Hari Jumat juga mulia, tetapi jangan dikhususkan sendirian untuk berpuasa; sertai dengan hari sebelum atau sesudahnya.',
      'Puasa sunnah yang paling utama adalah shaumu Dawud, sehari puasa sehari berbuka. Ketika ada sahabat ingin lebih dari itu, Nabi menahannya. Artinya, semangat pun perlu batas. Pilih yang sanggup kita jaga, tanpa menelantarkan keluarga, pekerjaan, dan kesehatan.',
      'Mengapa puasa sunnah perlu? Karena nafsu yang dilatih sebulan bisa liar kembali dalam sebelas bulan. Satu hari puasa di tengah kesibukan mengingatkan bahwa kita sanggup berkata tidak kepada diri sendiri. Bila masih punya utang puasa Ramadhan, dahulukan melunasinya. Dan bagi suami atau istri, ibadah sunnah pun dijalankan dengan memperhatikan hak pasangan. Ibadah yang benar tidak membuat orang di sekitar kita terlantar.',
      'Penutup.',
      'Rahasia puasa bisa diringkas dalam satu kalimat: tahan perutmu, lalu tahan juga dirimu.',
      'Pada puasa berikutnya, pilih satu anggota badan yang paling sering membuat kita tergelincir. Mata, lisan, atau jempol. Jaga yang satu itu sungguh-sungguh, dari fajar sampai terbenam matahari. Lalu teruskan sesudahnya.',
      'Semoga Allah menerima puasa kita, mengampuni kekurangannya, mempertemukan kita dengan Ramadhan berikutnya, dan memasukkan kita melalui pintu Ar-Rayyan. Aamiin.',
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
    .update(`puasa:${MODEL}:${VOICE}:${text}`)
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
  for (const part of RAHASIA_PUASA_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Puasa_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < RAHASIA_PUASA_PARTS.length; pIdx++) {
    const part = RAHASIA_PUASA_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `puasa_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-puasa-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'puasa_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-puasa-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== RAHASIA PUASA MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/rahasiaPuasaData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const RAHASIA_PUASA_VOLUME_ID = 105;
export const RAHASIA_PUASA_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const RAHASIA_PUASA_MASTER_MP3_URL = '/assets/audio/pilihan-puasa-lengkap.mp3';
export const RAHASIA_PUASA_MASTER_DURATION_SEC = ${masterDurSec};
export const RAHASIA_PUASA_MASTER_SIZE_BYTES = ${masterStat.size};

export const RAHASIA_PUASA_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const RAHASIA_PUASA_VOLUME: VolumeRecord = {
  id: RAHASIA_PUASA_VOLUME_ID,
  category: 'intisari-jilid',
  topicTag: 'Jilid 2',
  hasArabic: true,
  title: 'Jilid 2 Bagian Keempat: Rahasia Puasa',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: '2b_Narasi_20_Menit_Intisari_Rahasia_Puasa.pdf',
  pdfUrl: RAHASIA_PUASA_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 6,
  embeddedMasterMp3Url: RAHASIA_PUASA_MASTER_MP3_URL,
  embeddedMasterDurationSec: RAHASIA_PUASA_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: RAHASIA_PUASA_MASTER_SIZE_BYTES,
  chapters: RAHASIA_PUASA_EMBEDDED_CHAPTERS,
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
