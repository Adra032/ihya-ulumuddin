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

const CACHE_DIR = '/tmp/pilihan_dzikir_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/2f_Zikir__Doa__dan_Istigfar_42f28545.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const RAHASIA_DZIKIR_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Rahasia Dzikir, Do’a, dan Istighfar: Keutamaan, Adab, Shalawat, dan Penutup',
    displayParagraphs: [
      'Rahasia Zikir, Doa, dan Istigfar (أَسْرَارُ الذِّكْرِ وَالدُّعَاءِ وَالِاسْتِغْفَارِ)',
      'Terjemahan Ihya’ ‘Ulumiddin jilid 2, Bagian Kesembilan.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah,',
      'Dalam sehari, berapa ribu kata keluar dari lisan dan jari kita? Dan berapa yang tertuju kepada Allah? Malam ini kita membahas tiga amalan yang paling ringan dikerjakan, tetapi dalam pandangan Imam al-Ghazali sangat dalam rahasianya: adz-dzikr (الذِّكْرُ), ad-du‘ā’ (الدُّعَاءُ), dan al-istighfār (الِاسْتِغْفَارُ).',
      'Keutamaan zikir',
      'Allah berfirman:',
      'فَاذْكُرُونِي أَذْكُرْكُمْ',
      '“Ingatlah kepada-Ku, niscaya Aku ingat kepadamu” (QS. Al-Baqarah: 152). Tsabit al-Bunani berkata bahwa ia tahu kapan Tuhannya mengingatnya: ketika ia sedang mengingat-Nya.',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا اذْكُرُوا اللَّهَ ذِكْرًا كَثِيرًا',
      '“Wahai orang-orang beriman, ingatlah Allah dengan zikir yang banyak” (QS. Al-Ahzab: 41). Ibnu ‘Abbas menjelaskan: pada malam dan siang, di darat dan laut, saat mukim dan safar, kaya dan miskin, sehat dan sakit, sembunyi dan terang.',
      'Orang yang berzikir di tengah orang yang lalai seperti pohon hijau di tengah rumput kering. Majelis zikir, majālisudz dzikr (مَجَالِسُ الذِّكْرِ), dinaungi malaikat, diliputi rahmat, dan para pesertanya disebut Allah di hadapan malaikat-Nya.',
      'Bacaan yang utama ialah tahlīl (تَهْلِيل):',
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
      'Lalu tasbīḥ (تَسْبِيح), taḥmīd (تَحْمِيد), dan takbīr (تَكْبِير). Nabi ﷺ menyebut dua kalimat yang ringan di lisan, berat di timbangan, dan dicintai Allah Yang Maha Pengasih:',
      'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
      'Ketika orang miskin mengadu karena tidak mampu bersedekah seperti orang kaya, Nabi ﷺ mengajarkan bahwa tasbih, tahmid, takbir, dan tahlil pun sedekah.',
      'Rahasia zikir',
      'Mengapa amal seringan ini bernilai begitu besar? Kuncinya ada pada hadirnya hati, ḥuḍhūrul qalb (حُضُورُ الْقَلْبِ). Zikir lisan dengan hati yang lalai sedikit sekali manfaatnya.',
      'Zikir memiliki awal dan akhir. Awalnya mungkin terasa berat dan dipaksakan. Bila diteruskan, lahirlah keakraban, al-uns (الْأُنْسُ), lalu cinta, al-maḥabbah (الْمَحَبَّةُ). Semula kita berzikir agar cinta, akhirnya kita berzikir karena cinta. Ulama terdahulu ada yang berkata, ia bersusah payah dengan Al-Qur’an selama dua puluh tahun, baru kemudian menikmatinya dua puluh tahun. Jadi jangan berhenti hanya karena belum terasa manis.',
      'Dan ketika maut datang, harta, jabatan, dan keluarga berpisah dari kita. Yang tetap menyertai adalah cinta dan ingatan kepada Allah. Karena itu Imam al-Ghazali mengaitkan puncak zikir dengan ḥusnul khātimah (حُسْنُ الْخَاتِمَةِ).',
      'Al-Hasan al-Bashri menyebut dua zikir: mengingat Allah di dalam hati, dan yang lebih utama, mengingat-Nya ketika hendak bermaksiat lalu mengurungkannya.',
      'Doa dan sepuluh adabnya',
      'وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ',
      '“Tuhanmu berfirman: berdoalah kepada-Ku, niscaya Aku perkenankan bagimu” (QS. Ghafir: 60). Nabi ﷺ bersabda:',
      'الدُّعَاءُ هُوَ الْعِبَادَةُ',
      '“Doa itulah ibadah.” Dalam doa, kita mengakui diri fakir dan Allah Mahakaya. Inilah al-iftiqār (الِافْتِقَارُ). Ada sepuluh adabnya, ādābud du‘ā’ (آدَابُ الدُّعَاءِ).',
      'Pertama, pilih waktu mulia: hari ‘Arafah, Ramadan, Jumat, dan waktu sahur (as-saḥar) (السَّحَر).',
      'Kedua, manfaatkan keadaan mulia: saat sujud, antara azan dan ikamah, ketika hujan turun, dan ketika berpuasa.',
      'Ketiga, menghadap kiblat dan mengangkat tangan.',
      'Keempat, melirihkan suara, khafdhush shaut (خَفْضُ الصَّوْتِ). Yang kita seru tidak tuli dan tidak jauh.',
      'ادْعُوا رَبَّكُمْ تَضَرُّعًا وَخُفْيَةً',
      '“Berdoalah kepada Tuhanmu dengan rendah hati dan suara lembut” (QS. Al-A‘raf: 55).',
      'Kelima, tidak memaksakan kata berbunga atau sajak. Doa bukan lomba pidato. Allah paham doa dalam bahasa Sunda, Jawa, atau Indonesia yang terbata-bata.',
      'Keenam, rendah diri dan khusyuk, di antara harap (ar-rajā’) (الرَّجَاءُ) dan cemas (al-khauf) (الْخَوْفُ).',
      'Ketujuh, mantap dan yakin dikabulkan. Jangan berkata, “Ya Allah, beri aku kalau Engkau mau.” Tidak ada yang bisa memaksa Allah.',
      'Kedelapan, bersungguh-sungguh, mengulang tiga kali, dan tidak tergesa. Jangan berkata, “Aku sudah berdoa tetapi tidak dikabulkan.” Seorang salih berkata ia telah memohon satu hajat selama dua puluh tahun dan tetap berharap.',
      'Kesembilan, memulai dengan zikir dan pujian kepada Allah, lalu shalawat kepada Nabi ﷺ.',
      'Kesepuluh, inilah adab batin yang menjadi pokok: bertobat (at-taubah) (التَّوْبَةُ), mengembalikan hak orang yang dizalimi (raddul maẓālim) (رَدُّ الْمَظَالِمِ), dan menghadap Allah sepenuh hati. Dikisahkan kaum Nabi Musa lama tidak diberi hujan karena di antara mereka ada tukang adu domba. Setelah mereka semua bertobat, hujan turun. Maka sebelum bertanya mengapa doa belum dikabulkan, periksa dulu apa yang kita makan dan hak siapa yang masih kita tahan.',
      'Shalawat',
      'إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ، يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا',
      '“Sesungguhnya Allah dan para malaikat-Nya bershalawat untuk Nabi. Wahai orang beriman, bershalawatlah dan ucapkan salam kepadanya” (QS. Al-Ahzab: 56). Perbanyaklah, terutama pada hari Jumat.',
      'Istigfar',
      'Istighfār berarti memohon maghfirah (مَغْفِرَة), ampunan dan penutupan dosa.',
      'وَمَنْ يَعْمَلْ سُوءًا أَوْ يَظْلِمْ نَفْسَهُ ثُمَّ يَسْتَغْفِرِ اللَّهَ يَجِدِ اللَّهَ غَفُورًا رَحِيمًا',
      '“Siapa berbuat kejahatan atau menzalimi dirinya, kemudian memohon ampun kepada Allah, ia akan mendapati Allah Maha Pengampun, Maha Penyayang” (QS. An-Nisa’: 110).',
      'Rasulullah ﷺ, yang telah diampuni, beristigfar seratus kali sehari. Bagaimana dengan kita? Beliau menjelaskan, setiap dosa menorehkan noda hitam di hati. Bila bertobat, noda itu hilang. Bila diteruskan, noda menumpuk menjadi karat, ar-rān (الرَّانُ), sebagaimana disebut dalam QS. Al-Muthaffifin: 14.',
      'Bacaan terbaik ialah sayyidul istighfār (سَيِّدُ الِاسْتِغْفَارِ):',
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
      '“Ya Allah, Engkau Tuhanku. Tiada Tuhan selain Engkau. Engkau menciptakanku dan aku hamba-Mu. Aku memegang janji-Mu semampuku. Aku berlindung dari keburukan perbuatanku. Aku mengakui nikmat-Mu dan mengakui dosaku. Ampunilah aku, sebab hanya Engkau yang mengampuni dosa.”',
      'Fudhail bin ‘Iyadh mengingatkan bahwa beristigfar tanpa meninggalkan dosa adalah tobatnya para pendusta. Maka istigfar perlu disertai penyesalan (an-nadam) (النَّدَم), berhenti (al-iqlā‘) (الْإِقْلَاع), dan tekad tidak mengulang (al-‘azm) (الْعَزْم). Namun jangan pula menunda istigfar karena merasa belum sempurna. Kalau jatuh lagi, kembali lagi.',
      'Hadirin yang dimuliakan Allah, mari kita buat latihan kecil. Setelah salat, baca tasbih, tahmid, dan takbir dengan hati yang hadir. Sebelum tidur, baca sayyidul istighfār. Di waktu sahur atau sujud, sampaikan satu hajat dengan bahasa sendiri.',
      'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
      '“Ya Allah, tolonglah aku untuk mengingat-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan baik.” Amin.',
      'Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Jilid 2 Bagian Ketujuh: Rahasia Dzikir, Do’a, dan Istighfar.',
      'Terjemahan Ihya’ ‘Ulumiddin jilid 2, Bagian Kesembilan.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah,',
      'Dalam sehari, berapa ribu kata keluar dari lisan dan jari kita? Dan berapa yang tertuju kepada Allah? Malam ini kita membahas tiga amalan yang paling ringan dikerjakan, tetapi dalam pandangan Imam al-Ghazali sangat dalam rahasianya: adz-dzikr, ad-du‘a’, dan al-istighfar.',
      'Keutamaan zikir.',
      'Allah berfirman:',
      'فَاذْكُرُونِي أَذْكُرْكُمْ',
      '“Ingatlah kepada-Ku, niscaya Aku ingat kepadamu” (Surah Al-Baqarah ayat 152). Tsabit al-Bunani berkata bahwa ia tahu kapan Tuhannya mengingatnya: ketika ia sedang mengingat-Nya.',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا اذْكُرُوا اللَّهَ ذِكْرًا كَثِيرًا',
      '“Wahai orang-orang beriman, ingatlah Allah dengan zikir yang banyak” (Surah Al-Ahzab ayat 41). Ibnu ‘Abbas menjelaskan: pada malam dan siang, di darat dan laut, saat mukim dan safar, kaya dan miskin, sehat dan sakit, sembunyi dan terang.',
      'Orang yang berzikir di tengah orang yang lalai seperti pohon hijau di tengah rumput kering. Majelis zikir, majalisudz dzikr, dinaungi malaikat, diliputi rahmat, dan para pesertanya disebut Allah di hadapan malaikat-Nya.',
      'Bacaan yang utama ialah tahlil:',
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
      'Lalu tasbih, tahmid, dan takbir. Nabi shallallahu ‘alaihi wasallam menyebut dua kalimat yang ringan di lisan, berat di timbangan, dan dicintai Allah Yang Maha Pengasih:',
      'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
      'Ketika orang miskin mengadu karena tidak mampu bersedekah seperti orang kaya, Nabi shallallahu ‘alaihi wasallam mengajarkan bahwa tasbih, tahmid, takbir, dan tahlil pun sedekah.',
      'Rahasia zikir.',
      'Mengapa amal seringan ini bernilai begitu besar? Kuncinya ada pada hadirnya hati, hudhurul qalb. Zikir lisan dengan hati yang lalai sedikit sekali manfaatnya.',
      'Zikir memiliki awal dan akhir. Awalnya mungkin terasa berat dan dipaksakan. Bila diteruskan, lahirlah keakraban, al-uns, lalu cinta, al-mahabbah. Semula kita berzikir agar cinta, akhirnya kita berzikir karena cinta. Ulama terdahulu ada yang berkata, ia bersusah payah dengan Al-Qur’an selama dua puluh tahun, baru kemudian menikmatinya dua puluh tahun. Jadi jangan berhenti hanya karena belum terasa manis.',
      'Dan ketika maut datang, harta, jabatan, dan keluarga berpisah dari kita. Yang tetap menyertai adalah cinta dan ingatan kepada Allah. Karena itu Imam al-Ghazali mengaitkan puncak zikir dengan husnul khatimah.',
      'Al-Hasan al-Bashri menyebut dua zikir: mengingat Allah di dalam hati, dan yang lebih utama, mengingat-Nya ketika hendak bermaksiat lalu mengurungkannya.',
      'Doa dan sepuluh adabnya.',
      'وَقَالَ رَبُّكُمُ ادْعُونِي أَسْتَجِبْ لَكُمْ',
      '“Tuhanmu berfirman: berdoalah kepada-Ku, niscaya Aku perkenankan bagimu” (Surah Ghafir ayat 60). Nabi shallallahu ‘alaihi wasallam bersabda:',
      'الدُّعَاءُ هُوَ الْعِبَادَةُ',
      '“Doa itulah ibadah.” Dalam doa, kita mengakui diri fakir dan Allah Mahakaya. Inilah al-iftiqar. Ada sepuluh adabnya, adabud du‘a’.',
      'Pertama, pilih waktu mulia: hari ‘Arafah, Ramadan, Jumat, dan waktu sahur, as-sahar.',
      'Kedua, manfaatkan keadaan mulia: saat sujud, antara azan dan ikamah, ketika hujan turun, dan ketika berpuasa.',
      'Ketiga, menghadap kiblat dan mengangkat tangan.',
      'Keempat, melirihkan suara, khafdhush shaut. Yang kita seru tidak tuli dan tidak jauh.',
      'ادْعُوا رَبَّكُمْ تَضَرُّعًا وَخُفْيَةً',
      '“Berdoalah kepada Tuhanmu dengan rendah hati dan suara lembut” (Surah Al-A‘raf ayat 55).',
      'Kelima, tidak memaksakan kata berbunga atau sajak. Doa bukan lomba pidato. Allah paham doa dalam bahasa Sunda, Jawa, atau Indonesia yang terbata-bata.',
      'Keenam, rendah diri dan khusyuk, di antara harap, ar-raja’, dan cemas, al-khauf.',
      'Ketujuh, mantap dan yakin dikabulkan. Jangan berkata, “Ya Allah, beri aku kalau Engkau mau.” Tidak ada yang bisa memaksa Allah.',
      'Kedelapan, bersungguh-sungguh, mengulang tiga kali, dan tidak tergesa. Jangan berkata, “Aku sudah berdoa tetapi tidak dikabulkan.” Seorang salih berkata ia telah memohon satu hajat selama dua puluh tahun dan tetap berharap.',
      'Kesembilan, memulai dengan zikir dan pujian kepada Allah, lalu shalawat kepada Nabi shallallahu ‘alaihi wasallam.',
      'Kesepuluh, inilah adab batin yang menjadi pokok: bertobat, at-taubah, mengembalikan hak orang yang dizalimi, raddul mazhalim, dan menghadap Allah sepenuh hati. Dikisahkan kaum Nabi Musa lama tidak diberi hujan karena di antara mereka ada tukang adu domba. Setelah mereka semua bertobat, hujan turun. Maka sebelum bertanya mengapa doa belum dikabulkan, periksa dulu apa yang kita makan dan hak siapa yang masih kita tahan.',
      'Shalawat.',
      'إِنَّ اللَّهَ وَمَلَائِكَتَهُ يُصَلُّونَ عَلَى النَّبِيِّ، يَا أَيُّهَا الَّذِينَ آمَنُوا صَلُّوا عَلَيْهِ وَسَلِّمُوا تَسْلِيمًا',
      '“Sesungguhnya Allah dan para malaikat-Nya bershalawat untuk Nabi. Wahai orang beriman, bershalawatlah dan ucapkan salam kepadanya” (Surah Al-Ahzab ayat 56). Perbanyaklah, terutama pada hari Jumat.',
      'Istigfar.',
      'Istighfar berarti memohon maghfirah, ampunan dan penutupan dosa.',
      'وَمَنْ يَعْمَلْ سُوءًا أَوْ يَظْلِمْ نَفْسَهُ ثُمَّ يَسْتَغْفِرِ اللَّهَ يَجِدِ اللَّهَ غَفُورًا رَحِيمًا',
      '“Siapa berbuat kejahatan atau menzalimi dirinya, kemudian memohon ampun kepada Allah, ia akan mendapati Allah Maha Pengampun, Maha Penyayang” (Surah An-Nisa’ ayat 110).',
      'Rasulullah shallallahu ‘alaihi wasallam, yang telah diampuni, beristigfar seratus kali sehari. Bagaimana dengan kita? Beliau menjelaskan, setiap dosa menorehkan noda hitam di hati. Bila bertobat, noda itu hilang. Bila diteruskan, noda menumpuk menjadi karat, ar-ran, sebagaimana disebut dalam Surah Al-Muthaffifin ayat 14.',
      'Bacaan terbaik ialah sayyidul istighfar:',
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
      '“Ya Allah, Engkau Tuhanku. Tiada Tuhan selain Engkau. Engkau menciptakanku dan aku hamba-Mu. Aku memegang janji-Mu semampuku. Aku berlindung dari keburukan perbuatanku. Aku mengakui nikmat-Mu dan mengakui dosaku. Ampunilah aku, sebab hanya Engkau yang mengampuni dosa.”',
      'Fudhail bin ‘Iyadh mengingatkan bahwa beristigfar tanpa meninggalkan dosa adalah tobatnya para pendusta. Maka istigfar perlu disertai penyesalan, an-nadam, berhenti, al-iqla‘, dan tekad tidak mengulang, al-‘azm. Namun jangan pula menunda istigfar karena merasa belum sempurna. Kalau jatuh lagi, kembali lagi.',
      'Hadirin yang dimuliakan Allah, mari kita buat latihan kecil. Setelah salat, baca tasbih, tahmid, dan takbir dengan hati yang hadir. Sebelum tidur, baca sayyidul istighfar. Di waktu sahur atau sujud, sampaikan satu hajat dengan bahasa sendiri.',
      'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
      '“Ya Allah, tolonglah aku untuk mengingat-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan baik.” Amin.',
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
    .update(`dzikir:${MODEL}:${VOICE}:${text}`)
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
  for (const part of RAHASIA_DZIKIR_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Dzikir_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < RAHASIA_DZIKIR_PARTS.length; pIdx++) {
    const part = RAHASIA_DZIKIR_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `dzikir_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-dzikir-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'dzikir_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-dzikir-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== RAHASIA DZIKIR MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/rahasiaDzikirData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const RAHASIA_DZIKIR_VOLUME_ID = 108;
export const RAHASIA_DZIKIR_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const RAHASIA_DZIKIR_MASTER_MP3_URL = '/assets/audio/pilihan-dzikir-lengkap.mp3';
export const RAHASIA_DZIKIR_MASTER_DURATION_SEC = ${masterDurSec};
export const RAHASIA_DZIKIR_MASTER_SIZE_BYTES = ${masterStat.size};

export const RAHASIA_DZIKIR_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const RAHASIA_DZIKIR_VOLUME: VolumeRecord = {
  id: RAHASIA_DZIKIR_VOLUME_ID,
  category: 'intisari-jilid',
  topicTag: 'Jilid 2',
  hasArabic: true,
  title: 'Jilid 2 Bagian Ketujuh: Rahasia Dzikir, Do’a, dan Istighfar',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Jilid 2 karya Imam al-Ghazali',
  pdfName: '2f_Zikir_Doa_dan_Istigfar.pdf',
  pdfUrl: RAHASIA_DZIKIR_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 3,
  embeddedMasterMp3Url: RAHASIA_DZIKIR_MASTER_MP3_URL,
  embeddedMasterDurationSec: RAHASIA_DZIKIR_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: RAHASIA_DZIKIR_MASTER_SIZE_BYTES,
  chapters: RAHASIA_DZIKIR_EMBEDDED_CHAPTERS,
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
