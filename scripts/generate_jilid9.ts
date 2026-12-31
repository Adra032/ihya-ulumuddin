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

const CACHE_DIR = '/tmp/jilid9_bab9_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH_J9 =
  '/assets/aistudio/Bab_9_Zuhud_Cinta_dan_Kematian_7a49ffc0.pdf';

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
    title: 'Pembuka, Fakir, dan Zuhud',
    displayParagraphs: [
      'Zuhud, Cinta, dan Kematian',
      'Ringkasan Iḥyā’ ‘Ulūmiddīn Jilid 9 karya Imam al-Ghazali.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Saya ingin mulai dengan satu kepastian. Kita semua akan mati. Bukan mungkin, bukan barangkali. Pasti. Yang belum kita tahu hanya kapan, di mana, dan dalam keadaan bagaimana.',
      'Lalu coba lihat hidup kita. Untuk perjalanan beberapa hari saja, kita menyiapkan tiket, pakaian, dan bekal. Untuk perjalanan yang tidak ada jalan pulangnya, apa yang sudah kita siapkan?',
      'Jilid kesembilan Iḥyā’ ‘Ulūmiddīn adalah penutup karya besar Imam al-Ghazali. Isinya bukan teori yang jauh di awang-awang. Ia berbicara tentang harta di saku kita, kecemasan di kepala kita, cinta di hati kita, niat di balik amal kita, dan akhirnya, liang yang menunggu kita.',
      'Kita akan menempuh tujuh tema: zuhud, tawakal, cinta dan ridha, niat dan ikhlas, mawas diri, tafakur, lalu kematian. Duduklah dengan tenang. Dengarkan bukan untuk menilai orang lain, tetapi untuk memeriksa diri sendiri.',
      'Fakir: siapa yang sebenarnya butuh?',
      'Imam Al-Ghazali memulai dari kata fakir. Fakir artinya membutuhkan. Kalau begitu, siapa yang fakir? Semua yang selain Allah. Orang miskin butuh makan. Orang kaya juga butuh makan, butuh napas, butuh kesehatan, butuh waktu. Hanya Allah Yang Mahakaya, dan kita semua membutuhkan-Nya.',
      'Ini tamparan bagi kesombongan. Saldo boleh besar, jabatan boleh tinggi, tetapi satu napas pun tidak bisa kita ciptakan sendiri.',
      'Lalu bagaimana dengan orang yang kekurangan harta? Imam Al-Ghazali memuliakan orang fakir yang menjaga kehormatan dirinya. Paling tidak, ia tidak menggugat ketetapan Allah. Lebih tinggi lagi, ia ridha. Ia boleh tidak menyukai kesempitan, sebagaimana orang berobat tidak menyukai rasa sakit, tetapi ia tidak membenci Dzat yang mengaturnya.',
      'Ia juga berhati-hati dalam meminta. Kemiskinan bukan kehinaan. Yang menghinakan adalah menggadaikan harga diri padahal masih mampu berusaha.',
      'Zuhud: dunia di tangan, bukan di hati',
      'Sekarang, zuhud. Banyak yang mengira zuhud berarti baju lusuh, rumah reyot, dan menjauhi manusia. Bukan itu intinya. Zuhud adalah hati yang berpaling dari sesuatu karena menginginkan yang jauh lebih baik.',
      'Imam Al-Ghazali membaginya menjadi tiga tingkatan. Pertama, orang yang masih menyukai dunia, tetapi berjuang menahan diri. Ia belum ringan, tetapi ia melawan. Kedua, orang yang meninggalkan dunia dengan ringan, namun masih merasa telah berkorban. Di sini ada bahaya: bangga pada kezuhudan sendiri. Ketiga, yang tertinggi, orang yang tidak lagi merasa meninggalkan apa-apa. Ia seperti orang yang meletakkan pecahan tembikar untuk mengambil mutiara. Siapa yang merasa rugi dengan pertukaran seperti itu?',
      'Ada perumpamaan yang tajam. Seseorang hendak masuk menemui raja, tetapi dihadang seekor anjing di pintu. Ia melemparkan sepotong roti, anjing itu sibuk, lalu ia masuk dan memperoleh anugerah yang besar. Pantaskah ia berkata, “Lihat, betapa besar pengorbananku, aku sudah kehilangan sepotong roti”? Begitulah nilai dunia dibandingkan kedekatan kepada Allah.',
      'Zuhud juga sangat praktis. Imam Al-Ghazali menyebut enam kebutuhan: makan, pakaian, tempat tinggal, perabot, pernikahan, serta harta dan kedudukan. Semuanya boleh dipenuhi. Persoalannya ada pada kadar. Di mana batas antara perlu dan pamer? Kita membeli untuk memakai, atau untuk dilihat?',
      'Ambil contoh kendaraan. Kendaraan untuk mengantar kita bekerja adalah kebutuhan. Tetapi ketika yang dikejar adalah kebanggaan saat menungganginya, padahal yang lebih sederhana sudah mencukupi, di situ kelebihan mulai menguasai hati. Zaman Imam al-Ghazali berbicara tentang kuda. Zaman kita berbicara tentang mobil, ponsel, dan merek. Bendanya berganti, penyakitnya sama.',
      'Hati-hati pula dengan zuhud palsu. Orang bisa berpenampilan sederhana justru agar dipuji sederhana. Itu bukan meninggalkan dunia. Itu hanya menukar satu kemegahan dengan kemegahan lain. Tanda zuhud yang jujur: tidak melambung saat mendapat, tidak hancur saat kehilangan, dan tidak diperbudak pujian maupun celaan.',
    ],
    spokenParagraphs: [
      'Zuhud, Cinta, dan Kematian.',
      'Ringkasan Ihya’ ‘Ulumiddin Jilid 9 karya Imam al-Ghazali.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Saya ingin mulai dengan satu kepastian. Kita semua akan mati. Bukan mungkin, bukan barangkali. Pasti. Yang belum kita tahu hanya kapan, di mana, dan dalam keadaan bagaimana.',
      'Lalu coba lihat hidup kita. Untuk perjalanan beberapa hari saja, kita menyiapkan tiket, pakaian, dan bekal. Untuk perjalanan yang tidak ada jalan pulangnya, apa yang sudah kita siapkan?',
      'Jilid kesembilan Ihya’ ‘Ulumiddin adalah penutup karya besar Imam al-Ghazali. Isinya bukan teori yang jauh di awang-awang. Ia berbicara tentang harta di saku kita, kecemasan di kepala kita, cinta di hati kita, niat di balik amal kita, dan akhirnya, liang yang menunggu kita.',
      'Kita akan menempuh tujuh tema: zuhud, tawakal, cinta dan ridha, niat dan ikhlas, mawas diri, tafakur, lalu kematian. Duduklah dengan tenang. Dengarkan bukan untuk menilai orang lain, tetapi untuk memeriksa diri sendiri.',
      'Fakir: siapa yang sebenarnya butuh?',
      'Imam Al-Ghazali memulai dari kata fakir. Fakir artinya membutuhkan. Kalau begitu, siapa yang fakir? Semua yang selain Allah. Orang miskin butuh makan. Orang kaya juga butuh makan, butuh napas, butuh kesehatan, butuh waktu. Hanya Allah Yang Mahakaya, dan kita semua membutuhkan-Nya.',
      'Ini tamparan bagi kesombongan. Saldo boleh besar, jabatan boleh tinggi, tetapi satu napas pun tidak bisa kita ciptakan sendiri.',
      'Lalu bagaimana dengan orang yang kekurangan harta? Imam Al-Ghazali memuliakan orang fakir yang menjaga kehormatan dirinya. Paling tidak, ia tidak menggugat ketetapan Allah. Lebih tinggi lagi, ia ridha. Ia boleh tidak menyukai kesempitan, sebagaimana orang berobat tidak menyukai rasa sakit, tetapi ia tidak membenci Dzat yang mengaturnya.',
      'Ia juga berhati-hati dalam meminta. Kemiskinan bukan kehinaan. Yang menghinakan adalah menggadaikan harga diri padahal masih mampu berusaha.',
      'Zuhud: dunia di tangan, bukan di hati.',
      'Sekarang, zuhud. Banyak yang mengira zuhud berarti baju lusuh, rumah reyot, dan menjauhi manusia. Bukan itu intinya. Zuhud adalah hati yang berpaling dari sesuatu karena menginginkan yang jauh lebih baik.',
      'Imam Al-Ghazali membaginya menjadi tiga tingkatan. Pertama, orang yang masih menyukai dunia, tetapi berjuang menahan diri. Ia belum ringan, tetapi ia melawan. Kedua, orang yang meninggalkan dunia dengan ringan, namun masih merasa telah berkorban. Di sini ada bahaya: bangga pada kezuhudan sendiri. Ketiga, yang tertinggi, orang yang tidak lagi merasa meninggalkan apa-apa. Ia seperti orang yang meletakkan pecahan tembikar untuk mengambil mutiara. Siapa yang merasa rugi dengan pertukaran seperti itu?',
      'Ada perumpamaan yang tajam. Seseorang hendak masuk menemui raja, tetapi dihadang seekor anjing di pintu. Ia melemparkan sepotong roti, anjing itu sibuk, lalu ia masuk dan memperoleh anugerah yang besar. Pantaskah ia berkata, “Lihat, betapa besar pengorbananku, aku sudah kehilangan sepotong roti”? Begitulah nilai dunia dibandingkan kedekatan kepada Allah.',
      'Zuhud juga sangat praktis. Imam Al-Ghazali menyebut enam kebutuhan: makan, pakaian, tempat tinggal, perabot, pernikahan, serta harta dan kedudukan. Semuanya boleh dipenuhi. Persoalannya ada pada kadar. Di mana batas antara perlu dan pamer? Kita membeli untuk memakai, atau untuk dilihat?',
      'Ambil contoh kendaraan. Kendaraan untuk mengantar kita bekerja adalah kebutuhan. Tetapi ketika yang dikejar adalah kebanggaan saat menungganginya, padahal yang lebih sederhana sudah mencukupi, di situ kelebihan mulai menguasai hati. Zaman Imam al-Ghazali berbicara tentang kuda. Zaman kita berbicara tentang mobil, ponsel, dan merek. Bendanya berganti, penyakitnya sama.',
      'Hati-hati pula dengan zuhud palsu. Orang bisa berpenampilan sederhana justru agar dipuji sederhana. Itu bukan meninggalkan dunia. Itu hanya menukar satu kemegahan dengan kemegahan lain. Tanda zuhud yang jujur: tidak melambung saat mendapat, tidak hancur saat kehilangan, dan tidak diperbudak pujian maupun celaan.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Tawakal, Cinta, Ridha, serta Niat dan Ikhlas',
    displayParagraphs: [
      'Tawakal: berusaha tanpa diperbudak sebab',
      'Tema kedua: tawakal. Akarnya adalah tauhid, keyakinan bahwa segala sesuatu berada dalam kekuasaan Allah. Kata tawakal satu akar dengan wakil. Kita menyerahkan urusan kepada Yang Mewakili.',
      'Coba pikirkan. Kalau Anda punya perkara, dan menemukan pembela yang sangat paham, sangat berani, sangat fasih, dan sangat sayang kepada Anda, bukankah hati menjadi tenang? Lalu bagaimana dengan Allah, yang ilmu, kuasa, dan kasih sayang-Nya sempurna?',
      'Tetapi dengarkan baik-baik, sebab di sinilah banyak orang tergelincir. Tawakal bukan bermalas-malasan. Imam Al-Ghazali dengan tegas menolak anggapan bahwa tawakal berarti berhenti berusaha lalu tergeletak seperti kain usang di tanah. Anggapan itu keliru, bahkan terlarang.',
      'Orang bertawakal tetap bekerja untuk memperoleh manfaat. Ia menyimpan untuk menjaga apa yang ada. Ia mengunci pintu dan menghindari bahaya. Ketika sakit, ia boleh berobat. Bedanya ada di hati. Tangannya memegang sebab, tetapi hatinya tidak menyembah sebab. Gaji adalah jalan, bukan pemberi rezeki. Obat adalah jalan, bukan pemberi sembuh.',
      'Bayangkan seorang pedagang. Ia membuka toko sejak pagi, mencatat dengan rapi, dan melayani dengan jujur. Itu ikhtiarnya. Lalu hari itu dagangannya sepi. Ia tidak menipu, tidak memaki keadaan, dan tidak merasa Allah melupakannya. Ia mengevaluasi, memperbaiki, lalu membuka toko lagi esok hari dengan hati yang lapang. Di situlah tawakal terlihat: sungguh-sungguh dalam usaha, tenang menghadapi hasil.',
      'Dalam kitab ini dikutip hadis tentang tujuh puluh ribu umat Nabi yang masuk surga tanpa hisab, karena sempurnanya tawakal mereka kepada Allah. Ujian tawakal kita sederhana. Ketika rencana gagal, apakah kita ikut runtuh? Jika ya, mungkin selama ini sandaran kita adalah rencana itu, bukan Allah.',
      'Cinta: puncak perjalanan',
      'Tema ketiga adalah yang paling indah: mahabbah, cinta kepada Allah. Menurut Imam al-Ghazali, inilah puncak dari seluruh tingkatan. Taubat, sabar, dan zuhud adalah jalan menuju ke sana. Rindu dan ridha adalah buahnya.',
      'Seorang Arab pedalaman bertanya kepada Nabi, kapan kiamat terjadi. Nabi balik bertanya, apa yang sudah kamu siapkan? Ia menjawab bahwa ia tidak punya banyak shalat dan puasa tambahan, tetapi ia mencintai Allah dan Rasul-Nya. Nabi bersabda bahwa seseorang akan bersama yang ia cintai. Kabar ini membahagiakan sekaligus mengguncang. Jadi, siapa yang paling kita cintai?',
      'Mengapa manusia mencintai? Kita mencintai diri dan kelangsungan hidup kita. Kita mencintai orang yang berbuat baik kepada kita. Kita mengagumi kebaikan dan keindahan. Kita condong kepada yang punya keterikatan dengan kita. Imam Al-Ghazali menunjukkan bahwa semua sebab cinta itu terkumpul secara sempurna hanya pada Allah. Dia yang memberi kita wujud. Dia yang menjaganya. Setiap kebaikan yang datang lewat tangan manusia berasal dari-Nya.',
      'Maka mencintai Nabi, ulama, orang tua, dan orang saleh karena Allah adalah bagian dari mencintai Allah.',
      'Bagaimana menumbuhkannya? Dengan mengenal-Nya, dan dengan mengurangi kekuasaan dunia atas hati. Sulit mencintai yang tidak kita kenal. Sulit pula mengisi bejana yang sudah penuh. Cinta itu bisa naik dan turun, seiring dalamnya pengenalan dan kuatnya keterikatan pada dunia. Jadi ia harus dirawat.',
      'Ridha: tenang, tetapi tidak pasrah pada keburukan',
      'Dari cinta lahir ridha. Al-Qur’an berkata, Allah ridha kepada mereka dan mereka pun ridha kepada-Nya. Bahkan keridhaan Allah disebut lebih besar daripada kenikmatan surga itu sendiri.',
      'Ridha berarti hati menerima ketetapan Allah tanpa menggugat. Namun jangan salah paham. Ridha bukan berarti membiarkan maksiat dan kezaliman. Menjauhi tempat yang menyeret kita kepada dosa bukanlah lari dari takdir. Berdoa agar dikeluarkan dari keadaan yang buruk juga bukan tanda tidak ridha.',
      'Contohnya wabah. Nabi melarang orang keluar dari negeri yang terkena wabah. Di antara hikmahnya, agar yang sakit tidak terlantar tanpa ada yang merawat. Lihat, iman tidak hanya memikirkan keselamatan diri. Iman juga memikirkan orang lain.',
      'Niat, ikhlas, dan kejujuran',
      'Tema keempat menyentuh jantung semua amal. Ada ungkapan yang keras: semua orang binasa kecuali yang berilmu, yang berilmu binasa kecuali yang beramal, yang beramal binasa kecuali yang ikhlas, dan yang ikhlas pun masih berada dalam bahaya besar. Artinya, jangan pernah merasa sudah aman.',
      'Niat adalah dorongan hati yang menggerakkan perbuatan. Ia bukan sekadar kalimat di lidah. Karena niat, orang yang terhalang udzur bisa memperoleh pahala bersama mereka yang beramal. Sebaliknya, amal yang tampak megah bisa kosong jika digerakkan oleh keinginan dipuji.',
      'Ikhlas artinya murni. Al-Qur’an menggambarkan susu yang bersih, padahal keluar di antara kotoran dan darah, tanpa tercampur keduanya. Seperti itulah amal yang diminta dari kita: keluar dari tengah hiruk-pikuk dunia, tetapi tidak tercemar riya’.',
      'Lalu bagaimana jika niat kita bercampur? Imam Al-Ghazali menimbang kekuatan dorongannya. Jika dorongan pamer lebih kuat, amal itu membahayakan. Jika sama kuat, keduanya saling menggugurkan. Jika dorongan kebaikan lebih kuat, masih tersisa nilainya sesudah dikurangi oleh campuran tadi. Jadi jangan berhenti berbuat baik hanya karena takut riya’. Teruskan amalnya, bersihkan niatnya.',
      'Orang salaf memberi ukuran yang menohok: orang yang ikhlas menyembunyikan kebaikannya sebagaimana ia menyembunyikan keburukannya. Coba tanyakan pada diri. Kalau sedekah kita tidak diketahui siapa pun, tidak difoto, tidak disebut namanya, masihkah kita bersemangat? Kalau bantuan kita tidak dibalas ucapan terima kasih, apakah kita kecewa? Jawaban jujur atas pertanyaan itu menunjukkan untuk siapa sebenarnya kita beramal.',
      'Setelah ikhlas, ada shidq, kejujuran. Jujur bukan hanya pada ucapan, tetapi juga pada tekad. Ada orang yang berkata, “Kalau saya punya harta, saya akan banyak bersedekah.” Ketika harta datang, tekad itu menguap. Orang yang benar adalah yang tekadnya bulat, lalu dibuktikan.',
    ],
    spokenParagraphs: [
      'Tawakal: berusaha tanpa diperbudak sebab.',
      'Tema kedua: tawakal. Akarnya adalah tauhid, keyakinan bahwa segala sesuatu berada dalam kekuasaan Allah. Kata tawakal satu akar dengan wakil. Kita menyerahkan urusan kepada Yang Mewakili.',
      'Coba pikirkan. Kalau Anda punya perkara, dan menemukan pembela yang sangat paham, sangat berani, sangat fasih, dan sangat sayang kepada Anda, bukankah hati menjadi tenang? Lalu bagaimana dengan Allah, yang ilmu, kuasa, dan kasih sayang-Nya sempurna?',
      'Tetapi dengarkan baik-baik, sebab di sinilah banyak orang tergelincir. Tawakal bukan bermalas-malasan. Imam Al-Ghazali dengan tegas menolak anggapan bahwa tawakal berarti berhenti berusaha lalu tergeletak seperti kain usang di tanah. Anggapan itu keliru, bahkan terlarang.',
      'Orang bertawakal tetap bekerja untuk memperoleh manfaat. Ia menyimpan untuk menjaga apa yang ada. Ia mengunci pintu dan menghindari bahaya. Ketika sakit, ia boleh berobat. Bedanya ada di hati. Tangannya memegang sebab, tetapi hatinya tidak menyembah sebab. Gaji adalah jalan, bukan pemberi rezeki. Obat adalah jalan, bukan pemberi sembuh.',
      'Bayangkan seorang pedagang. Ia membuka toko sejak pagi, mencatat dengan rapi, dan melayani dengan jujur. Itu ikhtiarnya. Lalu hari itu dagangannya sepi. Ia tidak menipu, tidak memaki keadaan, dan tidak merasa Allah melupakannya. Ia mengevaluasi, memperbaiki, lalu membuka toko lagi esok hari dengan hati yang lapang. Di situlah tawakal terlihat: sungguh-sungguh dalam usaha, tenang menghadapi hasil.',
      'Dalam kitab ini dikutip hadis tentang tujuh puluh ribu umat Nabi yang masuk surga tanpa hisab, karena sempurnanya tawakal mereka kepada Allah. Ujian tawakal kita sederhana. Ketika rencana gagal, apakah kita ikut runtuh? Jika ya, mungkin selama ini sandaran kita adalah rencana itu, bukan Allah.',
      'Cinta: puncak perjalanan.',
      'Tema ketiga adalah yang paling indah: mahabbah, cinta kepada Allah. Menurut Imam al-Ghazali, inilah puncak dari seluruh tingkatan. Taubat, sabar, dan zuhud adalah jalan menuju ke sana. Rindu dan ridha adalah buahnya.',
      'Seorang Arab pedalaman bertanya kepada Nabi, kapan kiamat terjadi. Nabi balik bertanya, apa yang sudah kamu siapkan? Ia menjawab bahwa ia tidak punya banyak shalat dan puasa tambahan, tetapi ia mencintai Allah dan Rasul-Nya. Nabi bersabda bahwa seseorang akan bersama yang ia cintai. Kabar ini membahagiakan sekaligus mengguncang. Jadi, siapa yang paling kita cintai?',
      'Mengapa manusia mencintai? Kita mencintai diri dan kelangsungan hidup kita. Kita mencintai orang yang berbuat baik kepada kita. Kita mengagumi kebaikan dan keindahan. Kita condong kepada yang punya keterikatan dengan kita. Imam Al-Ghazali menunjukkan bahwa semua sebab cinta itu terkumpul secara sempurna hanya pada Allah. Dia yang memberi kita wujud. Dia yang menjaganya. Setiap kebaikan yang datang lewat tangan manusia berasal dari-Nya.',
      'Maka mencintai Nabi, ulama, orang tua, dan orang saleh karena Allah adalah bagian dari mencintai Allah.',
      'Bagaimana menumbuhkannya? Dengan mengenal-Nya, dan dengan mengurangi kekuasaan dunia atas hati. Sulit mencintai yang tidak kita kenal. Sulit pula mengisi bejana yang sudah penuh. Cinta itu bisa naik dan turun, seiring dalamnya pengenalan dan kuatnya keterikatan pada dunia. Jadi ia harus dirawat.',
      'Ridha: tenang, tetapi tidak pasrah pada keburukan.',
      'Dari cinta lahir ridha. Al-Qur’an berkata, Allah ridha kepada mereka dan mereka pun ridha kepada-Nya. Bahkan keridhaan Allah disebut lebih besar daripada kenikmatan surga itu sendiri.',
      'Ridha berarti hati menerima ketetapan Allah tanpa menggugat. Namun jangan salah paham. Ridha bukan berarti membiarkan maksiat dan kezaliman. Menjauhi tempat yang menyeret kita kepada dosa bukanlah lari dari takdir. Berdoa agar dikeluarkan dari keadaan yang buruk juga bukan tanda tidak ridha.',
      'Contohnya wabah. Nabi melarang orang keluar dari negeri yang terkena wabah. Di antara hikmahnya, agar yang sakit tidak terlantar tanpa ada yang merawat. Lihat, iman tidak hanya memikirkan keselamatan diri. Iman juga memikirkan orang lain.',
      'Niat, ikhlas, dan kejujuran.',
      'Tema keempat menyentuh jantung semua amal. Ada ungkapan yang keras: semua orang binasa kecuali yang berilmu, yang berilmu binasa kecuali yang beramal, yang beramal binasa kecuali yang ikhlas, dan yang ikhlas pun masih berada dalam bahaya besar. Artinya, jangan pernah merasa sudah aman.',
      'Niat adalah dorongan hati yang menggerakkan perbuatan. Ia bukan sekadar kalimat di lidah. Karena niat, orang yang terhalang udzur bisa memperoleh pahala bersama mereka yang beramal. Sebaliknya, amal yang tampak megah bisa kosong jika digerakkan oleh keinginan dipuji.',
      'Ikhlas artinya murni. Al-Qur’an menggambarkan susu yang bersih, padahal keluar di antara kotoran dan darah, tanpa tercampur keduanya. Seperti itulah amal yang diminta dari kita: keluar dari tengah hiruk-pikuk dunia, tetapi tidak tercemar riya’.',
      'Lalu bagaimana jika niat kita bercampur? Imam Al-Ghazali menimbang kekuatan dorongannya. Jika dorongan pamer lebih kuat, amal itu membahayakan. Jika sama kuat, keduanya saling menggugurkan. Jika dorongan kebaikan lebih kuat, masih tersisa nilainya sesudah dikurangi oleh campuran tadi. Jadi jangan berhenti berbuat baik hanya karena takut riya’. Teruskan amalnya, bersihkan niatnya.',
      'Orang salaf memberi ukuran yang menohok: orang yang ikhlas menyembunyikan kebaikannya sebagaimana ia menyembunyikan keburukannya. Coba tanyakan pada diri. Kalau sedekah kita tidak diketahui siapa pun, tidak difoto, tidak disebut namanya, masihkah kita bersemangat? Kalau bantuan kita tidak dibalas ucapan terima kasih, apakah kita kecewa? Jawaban jujur atas pertanyaan itu menunjukkan untuk siapa sebenarnya kita beramal.',
      'Setelah ikhlas, ada shidq, kejujuran. Jujur bukan hanya pada ucapan, tetapi juga pada tekad. Ada orang yang berkata, “Kalau saya punya harta, saya akan banyak bersedekah.” Ketika harta datang, tekad itu menguap. Orang yang benar adalah yang tekadnya bulat, lalu dibuktikan.',
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Mawas Diri, Tafakur, Kematian, dan Penutup',
    displayParagraphs: [
      'Mawas diri: menjadi pengawas bagi diri sendiri',
      'Tema kelima: muraqabah dan muhasabah. Muraqabah adalah kesadaran bahwa Allah selalu mengawasi. Muhasabah adalah menghitung diri.',
      'Imam Al-Ghazali memakai bahasa perdagangan. Modal kita adalah umur. Mitra dagang kita adalah diri sendiri. Maka setiap pagi, sesudah shalat Subuh, ambil waktu sebentar. Buat perjanjian dengan diri: hari ini lisan dijaga, mata dijaga, kewajiban ditunaikan. Itu langkah pertama.',
      'Langkah kedua, awasi sepanjang hari. Sebelum berbuat, tanya: ini untuk siapa? Langkah ketiga, hitung di malam hari: mana untung, mana rugi? Langkah keempat, beri sanksi yang mendidik dan dibenarkan syariat ketika diri lalai, misalnya menambah amal kebaikan. Tujuannya meluruskan, bukan menyiksa.',
      'Setiap tarikan napas adalah permata yang tidak ada gantinya. Uang hilang bisa dicari. Satu jam yang hilang, ke mana mencarinya? Kita sangat teliti menghitung kembalian belanja. Sudahkah seteliti itu menghitung umur?',
      'Tafakur: berpikir yang mengubah hidup',
      'Tema keenam: tafakur. Imam Al-Ghazali menyebutnya kunci cahaya dan jalan terbukanya mata hati.',
      'Caranya jelas. Hadirkan dua pengetahuan, lalu lahirkan yang ketiga. Pertama, yang lebih kekal lebih layak diutamakan. Kedua, akhirat lebih kekal daripada dunia. Kesimpulannya, akhirat lebih layak diutamakan. Orang yang hanya ikut-ikutan berkata akhirat itu penting. Orang yang bertafakur benar-benar meyakininya, lalu hidupnya berubah.',
      'Apa yang direnungkan? Diri kita: ketaatan, dosa, sifat yang membinasakan, dan sifat yang menyelamatkan. Juga kebesaran Allah melalui ciptaan-Nya di langit dan di bumi. Sediakan waktu hening. Tanpa gawai, tanpa suara. Sepuluh menit yang jujur bisa membongkar kelalaian bertahun-tahun.',
      'Kematian: nasihat yang paling jujur',
      'Sekarang kita sampai pada tema terakhir. Imam Al-Ghazali menggambarkan bagaimana kematian memindahkan manusia dari istana ke kubur, dari tempat tidur empuk ke tanah yang keras. Raja mengalaminya. Rakyat mengalaminya. Tidak ada benteng yang bisa menahannya.',
      'Ada tiga macam orang. Yang tenggelam dalam dunia enggan mengingat mati, dan kalau teringat, ia hanya menyesali dunia yang akan ditinggalkan. Orang yang bertaubat banyak mengingatnya agar tumbuh rasa takut dan ia segera memperbaiki diri. Orang yang mengenal Allah mengingatnya sebagai saat berjumpa dengan yang dicintai.',
      'Penyakit kita adalah panjang angan-angan. “Nanti saja taubatnya, kalau sudah tua.” Siapa yang menjamin kita sampai tua? Orang yang merasa masih punya setahun akan menunda. Orang yang sadar bisa dipanggil hari ini akan bersegera.',
      'Coba ingat orang-orang yang dahulu duduk bersama kita, lalu kini sudah tiada. Mereka juga punya rencana. Ada janji yang belum ditepati, pekerjaan yang belum selesai, maaf yang belum diucapkan. Kematian tidak menunggu semua itu rampung. Maka selagi ada waktu, bayarlah utang, kembalikan hak orang, hubungi orang tua, dan mintalah maaf. Mengingat mati bukan membuat hidup berhenti. Ia membuat hidup menjadi terarah.',
      'Beratnya sakaratul maut digambarkan dengan sangat kuat dalam kitab ini. Bahkan Rasulullah, kekasih Allah, merasakan beratnya sakit menjelang wafat. Ajalnya tidak ditunda. Kalau manusia termulia saja melewati pintu itu, atas dasar apa kita merasa akan dikecualikan?',
      'Sesudahnya ada alam kubur, pertanyaan Munkar dan Nakir, kebangkitan, padang mahsyar, hisab, timbangan, lalu surga atau neraka. Imam Al-Ghazali tidak bermaksud membuat kita putus asa. Ia meminta kita menggiring diri dengan cambuk rasa takut dan menuntunnya dengan tali harapan. Takut saja bisa mematahkan. Harap saja bisa melalaikan. Keduanya harus berjalan bersama.',
      'Karena itu Islam menganjurkan ziarah kubur. Bukan untuk berkata yang bukan-bukan, melainkan agar hati yang keras menjadi lunak dan ingat akhirat.',
      'Menjelang akhir kitabnya, Imam al-Ghazali, ulama sebesar itu, memohon ampun atas ucapannya yang tidak sesuai dengan perbuatannya, dan atas ilmu serta amal yang tercampur niat lain. Kalau beliau saja begitu, bagaimana dengan kita?',
      'Maka malam ini, lakukan tiga hal. Lepaskan satu kelebihan yang mengikat hati. Kerjakan satu kebaikan yang tidak diketahui siapa pun. Dan sebelum tidur, hitung diri, lalu bertaubatlah, seakan tidak ada jaminan bangun esok pagi.',
      'Semoga Allah mengaruniakan kepada kita hati yang zuhud, tawakal yang benar, cinta yang tulus, amal yang ikhlas, dan akhir hidup yang baik. Aamiin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Mawas diri: menjadi pengawas bagi diri sendiri.',
      'Tema kelima: muraqabah dan muhasabah. Muraqabah adalah kesadaran bahwa Allah selalu mengawasi. Muhasabah adalah menghitung diri.',
      'Imam Al-Ghazali memakai bahasa perdagangan. Modal kita adalah umur. Mitra dagang kita adalah diri sendiri. Maka setiap pagi, sesudah shalat Subuh, ambil waktu sebentar. Buat perjanjian dengan diri: hari ini lisan dijaga, mata dijaga, kewajiban ditunaikan. Itu langkah pertama.',
      'Langkah kedua, awasi sepanjang hari. Sebelum berbuat, tanya: ini untuk siapa? Langkah ketiga, hitung di malam hari: mana untung, mana rugi? Langkah keempat, beri sanksi yang mendidik dan dibenarkan syariat ketika diri lalai, misalnya menambah amal kebaikan. Tujuannya meluruskan, bukan menyiksa.',
      'Setiap tarikan napas adalah permata yang tidak ada gantinya. Uang hilang bisa dicari. Satu jam yang hilang, ke mana mencarinya? Kita sangat teliti menghitung kembalian belanja. Sudahkah seteliti itu menghitung umur?',
      'Tafakur: berpikir yang mengubah hidup.',
      'Tema keenam: tafakur. Imam Al-Ghazali menyebutnya kunci cahaya dan jalan terbukanya mata hati.',
      'Caranya jelas. Hadirkan dua pengetahuan, lalu lahirkan yang ketiga. Pertama, yang lebih kekal lebih layak diutamakan. Kedua, akhirat lebih kekal daripada dunia. Kesimpulannya, akhirat lebih layak diutamakan. Orang yang hanya ikut-ikutan berkata akhirat itu penting. Orang yang bertafakur benar-benar meyakininya, lalu hidupnya berubah.',
      'Apa yang direnungkan? Diri kita: ketaatan, dosa, sifat yang membinasakan, dan sifat yang menyelamatkan. Juga kebesaran Allah melalui ciptaan-Nya di langit dan di bumi. Sediakan waktu hening. Tanpa gawai, tanpa suara. Sepuluh menit yang jujur bisa membongkar kelalaian bertahun-tahun.',
      'Kematian: nasihat yang paling jujur.',
      'Sekarang kita sampai pada tema terakhir. Imam Al-Ghazali menggambarkan bagaimana kematian memindahkan manusia dari istana ke kubur, dari tempat tidur empuk ke tanah yang keras. Raja mengalaminya. Rakyat mengalaminya. Tidak ada benteng yang bisa menahannya.',
      'Ada tiga macam orang. Yang tenggelam dalam dunia enggan mengingat mati, dan kalau teringat, ia hanya menyesali dunia yang akan ditinggalkan. Orang yang bertaubat banyak mengingatnya agar tumbuh rasa takut dan ia segera memperbaiki diri. Orang yang mengenal Allah mengingatnya sebagai saat berjumpa dengan yang dicintai.',
      'Penyakit kita adalah panjang angan-angan. “Nanti saja taubatnya, kalau sudah tua.” Siapa yang menjamin kita sampai tua? Orang yang merasa masih punya setahun akan menunda. Orang yang sadar bisa dipanggil hari ini akan bersegera.',
      'Coba ingat orang-orang yang dahulu duduk bersama kita, lalu kini sudah tiada. Mereka juga punya rencana. Ada janji yang belum ditepati, pekerjaan yang belum selesai, maaf yang belum diucapkan. Kematian tidak menunggu semua itu rampung. Maka selagi ada waktu, bayarlah utang, kembalikan hak orang, hubungi orang tua, dan mintalah maaf. Mengingat mati bukan membuat hidup berhenti. Ia membuat hidup menjadi terarah.',
      'Beratnya sakaratul maut digambarkan dengan sangat kuat dalam kitab ini. Bahkan Rasulullah, kekasih Allah, merasakan beratnya sakit menjelang wafat. Ajalnya tidak ditunda. Kalau manusia termulia saja melewati pintu itu, atas dasar apa kita merasa akan dikecualikan?',
      'Sesudahnya ada alam kubur, pertanyaan Munkar dan Nakir, kebangkitan, padang mahsyar, hisab, timbangan, lalu surga atau neraka. Imam Al-Ghazali tidak bermaksud membuat kita putus asa. Ia meminta kita menggiring diri dengan cambuk rasa takut dan menuntunnya dengan tali harapan. Takut saja bisa mematahkan. Harap saja bisa melalaikan. Keduanya harus berjalan bersama.',
      'Karena itu Islam menganjurkan ziarah kubur. Bukan untuk berkata yang bukan-bukan, melainkan agar hati yang keras menjadi lunak dan ingat akhirat.',
      'Menjelang akhir kitabnya, Imam al-Ghazali, ulama sebesar itu, memohon ampun atas ucapannya yang tidak sesuai dengan perbuatannya, dan atas ilmu serta amal yang tercampur niat lain. Kalau beliau saja begitu, bagaimana dengan kita?',
      'Maka malam ini, lakukan tiga hal. Lepaskan satu kelebihan yang mengikat hati. Kerjakan satu kebaikan yang tidak diketahui siapa pun. Dan sebelum tidur, hitung diri, lalu bertaubatlah, seakan tidak ada jaminan bangun esok pagi.',
      'Semoga Allah mengaruniakan kepada kita hati yang zuhud, tawakal yang benar, cinta yang tulus, amal yang ikhlas, dan akhir hidup yang baik. Aamiin.',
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
    .update(`v1:${VOICE}:${text}`)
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
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Jilid9_Part${part.numberLabel}`);

    const wavPath = path.join(CACHE_DIR, `j9_part_${part.numberLabel}.wav`);
    const mp3Name = `jilid-9-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'jilid_9_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'jilid-9-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== JILID 9 MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/jilid9EmbeddedData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const JILID_9_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH_J9}';
export const JILID_9_MASTER_MP3_URL = '/assets/audio/jilid-9-lengkap.mp3';
export const JILID_9_MASTER_DURATION_SEC = ${masterDurSec};
export const JILID_9_MASTER_SIZE_BYTES = ${masterStat.size};

export const JILID_9_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const JILID_9_EMBEDDED_VOLUME: VolumeRecord = {
  id: 9,
  category: 'volume',
  topicTag: null,
  hasArabic: false,
  title: 'Zuhud, Cinta, dan Kematian',
  subtitle: 'Ringkasan Ihya’ ‘Ulumiddin Jilid 9 karya Imam al-Ghazali',
  pdfName: 'Bab_9_Zuhud_Cinta_dan_Kematian.pdf',
  pdfUrl: JILID_9_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 7,
  embeddedMasterMp3Url: JILID_9_MASTER_MP3_URL,
  embeddedMasterDurationSec: JILID_9_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: JILID_9_MASTER_SIZE_BYTES,
  chapters: JILID_9_EMBEDDED_CHAPTERS,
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
