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

const CACHE_DIR = '/tmp/pilihan_haji_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/2g_Rahasia_Haji__Ihya__Ulumiddin__7ea072da.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const RAHASIA_HAJI_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Rahasia Haji: Panggilan, Kerangka Lahir, Manasik Batin, dan Penutup',
    displayParagraphs: [
      'Rahasia Haji (أَسْرَارُ الْحَجِّ)',
      'Terjemahan Ihya’ ‘Ulumiddin jilid 2, Bagian Ketujuh.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah,',
      'Banyak di antara kita menabung bertahun-tahun dan menunggu antrean panjang untuk berhaji. Ada yang sudah berangkat, ada yang masih menanti, ada pula yang baru berniat. Imam al-Ghazali mengingatkan bahwa haji bukan sekadar berpindahnya badan ke Makkah. Ia adalah perjalanan hati menuju Allah, safarun ilallāh (سَفَرٌ إِلَى اللَّهِ).',
      'Al-ḥajj (الْحَجُّ) secara bahasa berarti menuju dengan sengaja, al-qashd (الْقَصْدُ). Ia rukun Islam yang wajib sekali seumur hidup bagi yang mampu. Pada haji perpisahan, hajjatul wadā‘ (حَجَّةُ الْوَدَاعِ), turunlah firman Allah:',
      'الْيَوْمَ أَكْمَلْتُ لَكُمْ دِينَكُمْ وَأَتْمَمْتُ عَلَيْكُمْ نِعْمَتِي وَرَضِيتُ لَكُمُ الْإِسْلَامَ دِينًا',
      '“Pada hari ini telah Aku sempurnakan agamamu, Aku cukupkan nikmat-Ku, dan Aku ridai Islam sebagai agamamu” (QS. Al-Ma’idah: 3).',
      'Panggilan dan keutamaan',
      'Allah memerintahkan Nabi Ibrahim ‘alaihis salām:',
      'وَأَذِّنْ فِي النَّاسِ بِالْحَجِّ يَأْتُوكَ رِجَالًا وَعَلَىٰ كُلِّ ضَامِرٍ يَأْتِينَ مِنْ كُلِّ فَجٍّ عَمِيقٍ',
      '“Serulah manusia untuk berhaji, niscaya mereka datang kepadamu dengan berjalan kaki dan mengendarai unta yang kurus, dari segenap penjuru yang jauh” (QS. Al-Hajj: 27).',
      'Ribuan tahun berlalu, seruan itu masih dijawab. Rasulullah ﷺ bersabda:',
      'مَنْ حَجَّ فَلَمْ يَرْفُثْ وَلَمْ يَفْسُقْ رَجَعَ كَيَوْمِ وَلَدَتْهُ أُمُّهُ',
      '“Siapa yang berhaji, lalu tidak berkata kotor dan tidak berbuat fasik, ia pulang seperti pada hari dilahirkan ibunya.” Dan sabda beliau:',
      'الْحَجُّ الْمَبْرُورُ لَيْسَ لَهُ جَزَاءٌ إِلَّا الْجَنَّةُ',
      '“Haji mabrur tidak ada balasannya selain surga.”',
      'Perhatikan syaratnya. Janji itu bukan untuk siapa saja yang sampai di Makkah, tetapi untuk yang hajinya mabrūr (مَبْرُور): menjaga diri dari rafats (رَفَث), fusūq (فُسُوق), dan jidāl (جِدَال), yaitu ucapan kotor, kefasikan, dan pertengkaran.',
      'Kerangka lahir dan bekal',
      'Rukun haji dalam kitab ini ada lima: ihrām (إِحْرَام), thawāf (طَوَاف), sa‘i (سَعْي), wuqūf (وُقُوف) di ‘Arafah, dan tahallul (تَحَلُّل) dengan bercukur. Cara pelaksanaannya tiga: ifrād (إِفْرَاد), qirān (قِرَان), dan tamattu‘ (تَمَتُّع).',
      'Sebelum berangkat ada adabnya. Bertobat, at-taubah (التَّوْبَة). Meminta maaf. Melunasi utang. Mencukupi nafkah keluarga yang ditinggalkan. Mengembalikan hak orang. Membawa bekal yang halal. Memilih teman perjalanan yang saleh. Orang yang berangkat dengan harta haram atau meninggalkan hak orang lain sedang membawa beban yang tidak bisa dititipkan di bagasi.',
      'Rahasia batin: niat, bekal, dan ihram',
      'Sekarang kita masuk ke inti. Imam Al-Ghazali mengajak agar setiap gerakan haji mengingatkan pada perjalanan akhirat.',
      'Niat dan rindu. Awalnya adalah al-fahm (الْفَهْم), memahami bahwa kita hendak menghadap Raja segala raja. Dari pemahaman lahir asy-syauq (الشَّوْق), kerinduan, lalu al-‘azm (الْعَزْم), tekad. Bersihkan niat dari keinginan dipanggil “Pak Haji” atau “Bu Hajjah”.',
      'Bekal dan kendaraan. Saat menyiapkan koper, ingatlah bekal yang lebih panjang perjalanannya:',
      'وَتَزَوَّدُوا فَإِنَّ خَيْرَ الزَّادِ التَّقْوَىٰ',
      '“Berbekallah, dan sesungguhnya sebaik-baik bekal adalah takwa” (QS. Al-Baqarah: 197). Saat menaiki kendaraan, ingatlah keranda yang kelak mengusung kita.',
      'Ihram. Dua lembar kain putih tanpa jahitan itu mirip kain kafan, al-kafan (الْكَفَن). Pangkat, seragam, dan merek ditanggalkan. Direktur dan petani tampak sama. Seakan Allah berkata: datanglah kepada-Ku sebagaimana kelak engkau akan kembali.',
      'Talbiyah.',
      'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
      '“Aku penuhi panggilan-Mu, ya Allah. Tiada sekutu bagi-Mu. Segala puji, nikmat, dan kerajaan milik-Mu.” Dikisahkan ‘Ali Zainal ‘Abidin pucat dan gemetar ketika hendak bertalbiyah, karena takut dijawab: “Tidak ada sambutan bagimu.” Maka ucapkan talbiyah antara harap dan takut.',
      'Makkah, Ka’bah, thawaf, dan sa’i',
      'Memasuki Tanah Haram. Berharaplah mendapat keamanan dari azab Allah, sambil cemas kalau-kalau diri belum layak.',
      'Memandang Ka’bah. Ka’bah disebut Baitullāh (بَيْتُ اللَّهِ), rumah Allah, sebagai pemuliaan. Allah tidak bertempat di dalamnya. Ketika mata memandangnya, hadirkan harapan: sebagaimana Allah mengizinkanku melihat rumah-Nya, semoga Dia mengizinkanku memandang-Nya di akhirat.',
      'Hajar Aswad. Menyentuhnya, istilām (إِسْتِلَام), ibarat memperbarui baiat untuk taat. Kitab ini menukil doa:',
      'اللَّهُمَّ أَمَانَتِي أَدَّيْتُهَا، وَمِيثَاقِي تَعَاهَدْتُهُ',
      '“Ya Allah, amanahku telah kutunaikan dan janjiku telah kupenuhi.” ‘Umar radhiyallahu ‘anhu berkata bahwa beliau tahu itu hanya batu, dan beliau menciumnya semata karena melihat Rasulullah ﷺ menciumnya. Maka jangan sampai menyikut saudara sendiri demi sebuah sunah. Menyakiti itu haram.',
      'Thawaf. Tujuh putaran ini seperti salat. Kita meniru para malaikat yang mengelilingi ‘Arsy (الْعَرْش). Yang dituju bukan hanya badan yang berputar, tetapi hati yang berpusat kepada Pemilik Ka’bah. Di Multazam (الْمُلْتَزَم), bayangkan seorang hamba bersalah yang berpegang pada ujung pakaian tuannya, memohon ampun, dan tidak mau pergi sebelum dimaafkan.',
      'Sa’i. Berjalan antara Shafa dan Marwah seperti hamba yang mondar-mandir di halaman istana, berharap dipandang dengan kasih. Ingat pula dua daun timbangan amal, al-mīzān (الْمِيزَان): ke mana yang lebih berat?',
      '‘Arafah, jumrah, dan kurban',
      'Wuquf. Inilah puncak haji:',
      'الْحَجُّ عَرَفَةُ',
      '“Haji itu ‘Arafah.” Lautan manusia, aneka bahasa, panas dan lelah. Semua menunggu keputusan. Itu gambaran Padang Mahsyar, al-maḥsyar (الْمَحْشَر). Perbanyak zikir, tobat, dan doa, dengan sangka baik bahwa rahmat Allah turun.',
      'Muzdalifah. Setelah matahari terbenam, jamaah bergerak untuk bermalam, mabīt (مَبِيت), dan berzikir. Seakan Allah telah mengizinkan kita mendekat setelah berdiri memohon.',
      'Melempar jumrah. Ramyul jamār (رَمْيُ الْجِمَار) adalah kepatuhan murni, ta‘abbud (تَعَبُّد), sekaligus meneladani Ibrahim yang menolak godaan. Lahirnya kita melempar kerikil ke tiang, batinnya kita melempar muka setan dengan ketaatan. Percuma melempar di Mina bila sepulangnya kita kembali menuruti bisikannya.',
      'Kurban. Menyembelih hadyu (هَدْي) adalah taqarrub (تَقَرُّب), mendekatkan diri. Niatkan pula menyembelih keserakahan.',
      'Tahallul. Saat rambut jatuh, mohonlah agar dosa ikut gugur.',
      'Ziarah Madinah dan tanda mabrur',
      'Di Madinah, ingatlah bahwa tanah ini pernah diinjak Rasulullah ﷺ. Masuklah dengan tenang dan rendah hati, ucapkan salam:',
      'السَّلَامُ عَلَيْكَ يَا رَسُولَ اللَّهِ',
      'Lalu salam kepada Abu Bakar dan ‘Umar. Nabi ﷺ bersabda:',
      'مَا بَيْنَ بَيْتِي وَمِنْبَرِي رَوْضَةٌ مِنْ رِيَاضِ الْجَنَّةِ',
      '“Antara rumahku dan mimbarku ada taman dari taman-taman surga.”',
      'Lalu apa tanda haji diterima? Para ulama menyebut: sepulangnya ia lebih zuhud terhadap dunia, lebih rindu akhirat, lebih baik akhlaknya, dan meninggalkan maksiat yang dulu akrab. Gelar bisa dipasang di depan nama, tetapi kemabruran terlihat di rumah, di pasar, dan di kantor.',
      'Hadirin yang dimuliakan Allah, tiga bekal untuk dibawa pulang. Pertama, luruskan niat dan halalkan bekal. Kedua, hadirkan hati di setiap manasik. Ketiga, buktikan kemabruran setelah pulang.',
      'Bagi yang belum berangkat, rahasia haji sudah bisa dilatih hari ini: tanggalkan kesombongan, penuhi panggilan salat, dan lawan bisikan setan.',
      'اللَّهُمَّ ارْزُقْنَا حَجًّا مَبْرُورًا، وَسَعْيًا مَشْكُورًا، وَذَنْبًا مَغْفُورًا',
      '“Ya Allah, karuniakan kepada kami haji yang mabrur, usaha yang diterima, dan dosa yang diampuni.” Amin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Jilid 2 Bagian Kelima: Rahasia Haji.',
      'Terjemahan Ihya’ ‘Ulumiddin jilid 2, Bagian Ketujuh.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah,',
      'Banyak di antara kita menabung bertahun-tahun dan menunggu antrean panjang untuk berhaji. Ada yang sudah berangkat, ada yang masih menanti, ada pula yang baru berniat. Imam al-Ghazali mengingatkan bahwa haji bukan sekadar berpindahnya badan ke Makkah. Ia adalah perjalanan hati menuju Allah, safarun ilallah.',
      'Al-hajj secara bahasa berarti menuju dengan sengaja, al-qashd. Ia rukun Islam yang wajib sekali seumur hidup bagi yang mampu. Pada haji perpisahan, hajjatul wada‘, turunlah firman Allah:',
      'الْيَوْمَ أَكْمَلْتُ لَكُمْ دِينَكُمْ وَأَتْمَمْتُ عَلَيْكُمْ نِعْمَتِي وَرَضِيتُ لَكُمُ الْإِسْلَامَ دِينًا',
      '“Pada hari ini telah Aku sempurnakan agamamu, Aku cukupkan nikmat-Ku, dan Aku ridai Islam sebagai agamamu” (Surah Al-Ma’idah ayat 3).',
      'Panggilan dan keutamaan.',
      'Allah memerintahkan Nabi Ibrahim ‘alaihis salam:',
      'وَأَذِّنْ فِي النَّاسِ بِالْحَجِّ يَأْتُوكَ رِجَالًا وَعَلَىٰ كُلِّ ضَامِرٍ يَأْتِينَ مِنْ كُلِّ فَجٍّ عَمِيقٍ',
      '“Serulah manusia untuk berhaji, niscaya mereka datang kepadamu dengan berjalan kaki dan mengendarai unta yang kurus, dari segenap penjuru yang jauh” (Surah Al-Hajj ayat 27).',
      'Ribuan tahun berlalu, seruan itu masih dijawab. Rasulullah shallallahu ‘alaihi wasallam bersabda:',
      'مَنْ حَجَّ فَلَمْ يَرْفُثْ وَلَمْ يَفْسُقْ رَجَعَ كَيَوْمِ وَلَدَتْهُ أُمُّهُ',
      '“Siapa yang berhaji, lalu tidak berkata kotor dan tidak berbuat fasik, ia pulang seperti pada hari dilahirkan ibunya.” Dan sabda beliau:',
      'الْحَجُّ الْمَبْرُورُ لَيْسَ لَهُ جَزَاءٌ إِلَّا الْجَنَّةُ',
      '“Haji mabrur tidak ada balasannya selain surga.”',
      'Perhatikan syaratnya. Janji itu bukan untuk siapa saja yang sampai di Makkah, tetapi untuk yang hajinya mabrur: menjaga diri dari rafats, fusuq, dan jidal, yaitu ucapan kotor, kefasikan, dan pertengkaran.',
      'Kerangka lahir dan bekal.',
      'Rukun haji dalam kitab ini ada lima: ihram, thawaf, sa‘i, wuquf di ‘Arafah, dan tahallul dengan bercukur. Cara pelaksanaannya tiga: ifrad, qiran, dan tamattu‘.',
      'Sebelum berangkat ada adabnya. Bertobat, at-taubah. Meminta maaf. Melunasi utang. Mencukupi nafkah keluarga yang ditinggalkan. Mengembalikan hak orang. Membawa bekal yang halal. Memilih teman perjalanan yang saleh. Orang yang berangkat dengan harta haram atau meninggalkan hak orang lain sedang membawa beban yang tidak bisa dititipkan di bagasi.',
      'Rahasia batin: niat, bekal, dan ihram.',
      'Sekarang kita masuk ke inti. Imam Al-Ghazali mengajak agar setiap gerakan haji mengingatkan pada perjalanan akhirat.',
      'Niat dan rindu. Awalnya adalah al-fahm, memahami bahwa kita hendak menghadap Raja segala raja. Dari pemahaman lahir asy-syauq, kerinduan, lalu al-‘azm, tekad. Bersihkan niat dari keinginan dipanggil “Pak Haji” atau “Bu Hajjah”.',
      'Bekal dan kendaraan. Saat menyiapkan koper, ingatlah bekal yang lebih panjang perjalanannya:',
      'وَتَزَوَّدُوا فَإِنَّ خَيْرَ الزَّادِ التَّقْوَىٰ',
      '“Berbekallah, dan sesungguhnya sebaik-baik bekal adalah takwa” (Surah Al-Baqarah ayat 197). Saat menaiki kendaraan, ingatlah keranda yang kelak mengusung kita.',
      'Ihram. Dua lembar kain putih tanpa jahitan itu mirip kain kafan, al-kafan. Pangkat, seragam, dan merek ditanggalkan. Direktur dan petani tampak sama. Seakan Allah berkata: datanglah kepada-Ku sebagaimana kelak engkau akan kembali.',
      'Talbiyah.',
      'لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ، لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ، إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ، لَا شَرِيكَ لَكَ',
      '“Aku penuhi panggilan-Mu, ya Allah. Tiada sekutu bagi-Mu. Segala puji, nikmat, dan kerajaan milik-Mu.” Dikisahkan ‘Ali Zainal ‘Abidin pucat dan gemetar ketika hendak bertalbiyah, karena takut dijawab: “Tidak ada sambutan bagimu.” Maka ucapkan talbiyah antara harap dan takut.',
      'Makkah, Ka’bah, thawaf, dan sa’i.',
      'Memasuki Tanah Haram. Berharaplah mendapat keamanan dari azab Allah, sambil cemas kalau-kalau diri belum layak.',
      'Memandang Ka’bah. Ka’bah disebut Baitullah, rumah Allah, sebagai pemuliaan. Allah tidak bertempat di dalamnya. Ketika mata memandangnya, hadirkan harapan: sebagaimana Allah mengizinkanku melihat rumah-Nya, semoga Dia mengizinkanku memandang-Nya di akhirat.',
      'Hajar Aswad. Menyentuhnya, istilam, ibarat memperbarui baiat untuk taat. Kitab ini menukil doa:',
      'اللَّهُمَّ أَمَانَتِي أَدَّيْتُهَا، وَمِيثَاقِي تَعَاهَدْتُهُ',
      '“Ya Allah, amanahku telah kutunaikan dan janjiku telah kupenuhi.” ‘Umar radhiyallahu ‘anhu berkata bahwa beliau tahu itu hanya batu, dan beliau menciumnya semata karena melihat Rasulullah shallallahu ‘alaihi wasallam menciumnya. Maka jangan sampai menyikut saudara sendiri demi sebuah sunah. Menyakiti itu haram.',
      'Thawaf. Tujuh putaran ini seperti salat. Kita meniru para malaikat yang mengelilingi ‘Arsy. Yang dituju bukan hanya badan yang berputar, tetapi hati yang berpusat kepada Pemilik Ka’bah. Di Multazam, bayangkan seorang hamba bersalah yang berpegang pada ujung pakaian tuannya, memohon ampun, dan tidak mau pergi sebelum dimaafkan.',
      'Sa’i. Berjalan antara Shafa dan Marwah seperti hamba yang mondar-mandir di halaman istana, berharap dipandang dengan kasih. Ingat pula dua daun timbangan amal, al-mizan: ke mana yang lebih berat?',
      '‘Arafah, jumrah, dan kurban.',
      'Wuquf. Inilah puncak haji:',
      'الْحَجُّ عَرَفَةُ',
      '“Haji itu ‘Arafah.” Lautan manusia, aneka bahasa, panas dan lelah. Semua menunggu keputusan. Itu gambaran Padang Mahsyar, al-mahsyar. Perbanyak zikir, tobat, dan doa, dengan sangka baik bahwa rahmat Allah turun.',
      'Muzdalifah. Setelah matahari terbenam, jamaah bergerak untuk bermalam, mabit, dan berzikir. Seakan Allah telah mengizinkan kita mendekat setelah berdiri memohon.',
      'Melempar jumrah. Ramyul jamar adalah kepatuhan murni, ta‘abbud, sekaligus meneladani Ibrahim yang menolak godaan. Lahirnya kita melempar kerikil ke tiang, batinnya kita melempar muka setan dengan ketaatan. Percuma melempar di Mina bila sepulangnya kita kembali menuruti bisikannya.',
      'Kurban. Menyembelih hadyu adalah taqarrub, mendekatkan diri. Niatkan pula menyembelih keserakahan.',
      'Tahallul. Saat rambut jatuh, mohonlah agar dosa ikut gugur.',
      'Ziarah Madinah dan tanda mabrur.',
      'Di Madinah, ingatlah bahwa tanah ini pernah diinjak Rasulullah shallallahu ‘alaihi wasallam. Masuklah dengan tenang dan rendah hati, ucapkan salam:',
      'السَّلَامُ عَلَيْكَ يَا رَسُولَ اللَّهِ',
      'Lalu salam kepada Abu Bakar dan ‘Umar. Nabi shallallahu ‘alaihi wasallam bersabda:',
      'مَا بَيْنَ بَيْتِي وَمِنْبَرِي رَوْضَةٌ مِنْ رِيَاضِ الْجَنَّةِ',
      '“Antara rumahku dan mimbarku ada taman dari taman-taman surga.”',
      'Lalu apa tanda haji diterima? Para ulama menyebut: sepulangnya ia lebih zuhud terhadap dunia, lebih rindu akhirat, lebih baik akhlaknya, dan meninggalkan maksiat yang dulu akrab. Gelar bisa dipasang di depan nama, tetapi kemabruran terlihat di rumah, di pasar, dan di kantor.',
      'Hadirin yang dimuliakan Allah, tiga bekal untuk dibawa pulang. Pertama, luruskan niat dan halalkan bekal. Kedua, hadirkan hati di setiap manasik. Ketiga, buktikan kemabruran setelah pulang.',
      'Bagi yang belum berangkat, rahasia haji sudah bisa dilatih hari ini: tanggalkan kesombongan, penuhi panggilan salat, dan lawan bisikan setan.',
      'اللَّهُمَّ ارْزُقْنَا حَجًّا مَبْرُورًا، وَسَعْيًا مَشْكُورًا، وَذَنْبًا مَغْفُورًا',
      '“Ya Allah, karuniakan kepada kami haji yang mabrur, usaha yang diterima, dan dosa yang diampuni.” Amin.',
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
    .update(`haji:${MODEL}:${VOICE}:${text}`)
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
  for (const part of RAHASIA_HAJI_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Haji_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < RAHASIA_HAJI_PARTS.length; pIdx++) {
    const part = RAHASIA_HAJI_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `haji_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-haji-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'haji_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-haji-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== RAHASIA HAJI MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/rahasiaHajiData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const RAHASIA_HAJI_VOLUME_ID = 106;
export const RAHASIA_HAJI_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const RAHASIA_HAJI_MASTER_MP3_URL = '/assets/audio/pilihan-haji-lengkap.mp3';
export const RAHASIA_HAJI_MASTER_DURATION_SEC = ${masterDurSec};
export const RAHASIA_HAJI_MASTER_SIZE_BYTES = ${masterStat.size};

export const RAHASIA_HAJI_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const RAHASIA_HAJI_VOLUME: VolumeRecord = {
  id: RAHASIA_HAJI_VOLUME_ID,
  category: 'intisari-jilid',
  topicTag: 'Jilid 2',
  hasArabic: true,
  title: 'Jilid 2 Bagian Kelima: Rahasia Haji',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: '2g_Rahasia_Haji_Ihya_Ulumiddin.pdf',
  pdfUrl: RAHASIA_HAJI_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 4,
  embeddedMasterMp3Url: RAHASIA_HAJI_MASTER_MP3_URL,
  embeddedMasterDurationSec: RAHASIA_HAJI_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: RAHASIA_HAJI_MASTER_SIZE_BYTES,
  chapters: RAHASIA_HAJI_EMBEDDED_CHAPTERS,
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
