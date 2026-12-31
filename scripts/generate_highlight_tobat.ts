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

const CACHE_DIR = '/tmp/pilihan_tobat_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/7b_Tobat_Narasi_20_Menit_70a84750.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const TOBAT_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Pembukaan, Hakikat dan Kewajiban Tobat, serta Dosa yang Harus Ditobati',
    displayParagraphs: [
      'Tobat (At-Taubah)',
      'Pembukaan',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ غَافِرِ الذَّنْبِ وَقَابِلِ التَّوْبِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
      'Hadirin yang dirahmati Allah, seandainya malam ini ada pintu yang menghapus semua catatan buruk kita, berapa orang yang akan berdiri dan berebut memasukinya? Pintu itu ada. Terbuka siang dan malam. Namanya at-taubah (التَّوْبَةُ).',
      'Imam Al-Ghazali menempatkan Kitāb at-Taubah (كِتَابُ التَّوْبَةِ) sebagai kitab pertama dalam Rubu‘ al-Munjiyāt (رُبْعُ الْمُنْجِيَاتِ), seperempat bagian tentang hal-hal yang menyelamatkan. Urutan ini penting. Sebelum bicara sabar, syukur, takut, harap, dan cinta, kita harus membersihkan diri dahulu. Tobat adalah awal jalan para sālik (السَّالِكِينَ), orang-orang yang berjalan menuju Allah.',
      'Secara bahasa, taubah berarti kembali. Kembali dari yang jauh menuju yang dekat, dari maksiat menuju taat. Orang yang bertobat disebut tā’ib (التَّائِبُ). Allah berfirman:',
      'وَتُوبُوا إِلَى اللَّهِ جَمِيعًا أَيُّهَ الْمُؤْمِنُونَ لَعَلَّكُمْ تُفْلِحُونَ',
      '“Bertobatlah kamu semua kepada Allah, wahai orang-orang yang beriman, agar kamu beruntung.” (QS. An-Nur: 31)',
      'Perhatikan, yang dipanggil adalah orang beriman, dan kata yang dipakai adalah jamī‘an, semuanya. Bukan hanya para pelaku dosa besar. Saya, Anda, kita semua.',
      'Hakikat dan kewajiban tobat',
      'Tiga unsur tobat',
      'Menurut Imam Al-Ghazali, tobat tersusun dari tiga hal yang berurutan: ‘ilm (عِلْمٌ), ḥāl (حَالٌ), dan fi‘l (فِعْلٌ). Ilmu, keadaan hati, dan perbuatan.',
      'Pertama, ilmu. Kita menyadari bahwa dosa itu racun yang membahayakan, dan menjadi ḥijāb (حِجَابٌ), penghalang antara hamba dan Dzat yang dicintainya.',
      'Kedua, keadaan hati. Dari kesadaran itu lahir rasa sakit dalam hati karena takut kehilangan yang dicintai. Inilah nadam (النَّدَمُ), penyesalan. Rasulullah ﷺ bersabda:',
      'النَّدَمُ تَوْبَةٌ',
      '“Penyesalan adalah tobat.” (HR. Ibnu Majah dan Ahmad)',
      'Ketiga, perbuatan. Penyesalan yang jujur menggerakkan tiga sikap menurut tiga waktu. Untuk sekarang, meninggalkan dosa. Untuk masa depan, ‘azm (الْعَزْمُ), tekad kuat tidak mengulanginya. Untuk masa lalu, tadāruk (التَّدَارُكُ), memperbaiki yang telah rusak.',
      'Seperti orang yang sadar telah menelan racun. Begitu tahu, ia cemas. Karena cemas, ia berhenti, berusaha mengeluarkannya, dan tidak mau menyentuhnya lagi. Kalau ada orang berkata “saya menyesal” tetapi tangannya masih meraih racun yang sama, kita ragu apakah ia benar-benar tahu bahwa itu racun.',
      'Wajib, segera, dan terus-menerus',
      'Imam Al-Ghazali menegaskan bahwa tobat itu wājib (وَاجِبَةٌ), dan wajibnya ‘alā al-faur (عَلَى الْفَوْرِ), segera. Menunda tobat, atau taswīf (التَّسْوِيفُ), berkata “nanti saja”, adalah bahaya tersendiri. Dosa ibarat pohon. Hari ini masih kecil dan kita menunda mencabutnya. Tahun depan akarnya makin dalam, sementara tenaga kita makin lemah. Lalu siapa yang menjamin kita sampai pada tahun depan?',
      'Tobat juga wajib bagi setiap orang dan dalam setiap keadaan. Tidak ada manusia yang sepi dari kekurangan: kalau bukan dosa anggota badan, ada lintasan hati; kalau bukan itu, ada kelalaian dari mengingat Allah. Rasulullah ﷺ, yang terjaga dari dosa, bersabda bahwa beliau memohon ampun dan bertobat kepada Allah lebih dari tujuh puluh kali dalam sehari (HR. Bukhari). Dalam riwayat lain, seratus kali (HR. Muslim). Lalu bagaimana dengan kita?',
      'Diterima atau tidak?',
      'Tobat yang memenuhi syarat, insya Allah, diterima. Allah berfirman:',
      'وَهُوَ الَّذِي يَقْبَلُ التَّوْبَةَ عَنْ عِبَادِهِ',
      '“Dan Dialah yang menerima tobat dari hamba-hamba-Nya.” (QS. Asy-Syura: 25)',
      'Imam Al-Ghazali mengibaratkan hati seperti cermin atau kain. Dosa mengotorinya. Penyesalan dan ketaatan mencucinya, sebagaimana sabun membersihkan kain. Maka yang perlu kita khawatirkan bukanlah apakah Allah mau menerima, tetapi apakah kita sungguh-sungguh mencuci.',
      'Dosa yang harus ditobati',
      'Akar dosa',
      'Dosa, adz-dzunūb (الذُّنُوبُ), menurut Imam Al-Ghazali tumbuh dari empat sifat dalam diri manusia:',
      '1. Rubūbiyyah (رُبُوبِيَّةٌ), sifat ingin seperti Tuhan: sombong, gila pujian, ingin berkuasa.',
      '2. Syaiṭāniyyah (شَيْطَانِيَّةٌ), sifat setan: dengki, menipu, mengadu domba.',
      '3. Bahīmiyyah (بَهِيمِيَّةٌ), sifat hewan ternak: rakus dan menuruti syahwat.',
      '4. Sabu‘iyyah (سَبُعِيَّةٌ), sifat binatang buas: marah, menyakiti, menyerang.',
      'Kenali, sifat mana yang paling sering menguasai kita. Di situlah tobat kita harus dimulai.',
      'Hak Allah dan hak manusia',
      'Ada dosa yang menyangkut ḥaqqullāh (حَقُّ اللَّهِ), seperti meninggalkan salat, puasa, atau zakat. Tobatnya disertai mengganti kewajiban yang ditinggalkan sesuai ketentuan fikih.',
      'Ada dosa yang menyangkut ḥuqūq al-‘ibād (حُقُوقُ الْعِبَادِ), hak sesama. Ini lebih berat. Harta yang diambil harus dikembalikan. Kalau pemiliknya tidak ditemukan, serahkan kepada ahli warisnya, atau sedekahkan atas namanya. Orang yang pernah digunjing atau disakiti dimintai maaf. Jika meminta maaf secara terbuka justru menimbulkan luka atau keributan baru, doakan dan mohonkan ampun untuknya, serta perbanyak amal baik.',
      'Jangan sampai dahi kita hitam karena sujud, tetapi utang belum dibayar dan hak karyawan masih ditahan.',
      'Besar dan kecil',
      'Ada kabā’ir (الْكَبَائِرُ), dosa besar, seperti syirik, durhaka kepada orang tua, dan sumpah palsu. Ada ṣaghā’ir (الصَّغَائِرُ), dosa kecil, yang dapat terhapus dengan salat lima waktu dan amal saleh selama dosa besar dijauhi.',
      'Namun hati-hati. Dosa kecil bisa menjadi besar karena beberapa sebab:',
      '• Terus-menerus (الْإِصْرَارُ, al-iṣrār). Tetesan air yang tidak henti dapat melubangi batu.',
      '• Meremehkannya. Ibnu Mas‘ud menggambarkan bahwa orang beriman melihat dosanya seperti gunung yang hendak menimpanya, sedang pendosa melihatnya seperti lalat di ujung hidung.',
      '• Gembira dan bangga setelah melakukannya.',
      '• Merasa aman karena Allah masih menutupi dan menunda hukuman.',
      '• Menampakkannya (الْمُجَاهَرَةُ, al-mujāharah), menceritakan dosa yang sudah Allah tutupi.',
      '• Dilakukan oleh panutan, seperti guru, ulama, atau pemimpin, lalu ditiru orang.',
      'Di zaman ini, satu unggahan bisa ditonton ribuan orang. Dosanya mungkin selesai kita lakukan dalam semenit, tetapi jejaknya terus berjalan. Alangkah rugi orang yang sudah wafat, sementara dosanya masih hidup.',
    ],
    spokenParagraphs: [
      'Tobat, at-taubah.',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ غَافِرِ الذَّنْبِ وَقَابِلِ التَّوْبِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah, seandainya malam ini ada pintu yang menghapus semua catatan buruk kita, berapa orang yang akan berdiri dan berebut memasukinya? Pintu itu ada. Terbuka siang dan malam. Namanya at-taubah.',
      'Imam Al-Ghazali menempatkan Kitab at-Taubah sebagai kitab pertama dalam Rubu‘ al-Munjiyat, seperempat bagian tentang hal-hal yang menyelamatkan. Urutan ini penting. Sebelum bicara sabar, syukur, takut, harap, dan cinta, kita harus membersihkan diri dahulu. Tobat adalah awal jalan para salik, orang-orang yang berjalan menuju Allah.',
      'Secara bahasa, taubah berarti kembali. Kembali dari yang jauh menuju yang dekat, dari maksiat menuju taat. Orang yang bertobat disebut ta’ib. Allah berfirman:',
      'وَتُوبُوا إِلَى اللَّهِ جَمِيعًا أَيُّهَ الْمُؤْمِنُونَ لَعَلَّكُمْ تُفْلِحُونَ',
      '“Bertobatlah kamu semua kepada Allah, wahai orang-orang yang beriman, agar kamu beruntung.” Surah An-Nur ayat 31.',
      'Perhatikan, yang dipanggil adalah orang beriman, dan kata yang dipakai adalah jami‘an, semuanya. Bukan hanya para pelaku dosa besar. Saya, Anda, kita semua.',
      'Hakikat dan kewajiban tobat. Tiga unsur tobat.',
      'Menurut Imam Al-Ghazali, tobat tersusun dari tiga hal yang berurutan: ‘ilm, hal, dan fi‘l. Ilmu, keadaan hati, dan perbuatan.',
      'Pertama, ilmu. Kita menyadari bahwa dosa itu racun yang membahayakan, dan menjadi hijab, penghalang antara hamba dan Dzat yang dicintainya.',
      'Kedua, keadaan hati. Dari kesadaran itu lahir rasa sakit dalam hati karena takut kehilangan yang dicintai. Inilah nadam, penyesalan. Rasulullah shallallahu ‘alaihi wasallam bersabda:',
      'النَّدَمُ تَوْبَةٌ',
      '“Penyesalan adalah tobat.” Hadis riwayat Ibnu Majah dan Ahmad.',
      'Ketiga, perbuatan. Penyesalan yang jujur menggerakkan tiga sikap menurut tiga waktu. Untuk sekarang, meninggalkan dosa. Untuk masa depan, ‘azm, tekad kuat tidak mengulanginya. Untuk masa lalu, tadaruk, memperbaiki yang telah rusak.',
      'Seperti orang yang sadar telah menelan racun. Begitu tahu, ia cemas. Karena cemas, ia berhenti, berusaha mengeluarkannya, dan tidak mau menyentuhnya lagi. Kalau ada orang berkata “saya menyesal” tetapi tangannya masih meraih racun yang sama, kita ragu apakah ia benar-benar tahu bahwa itu racun.',
      'Wajib, segera, dan terus-menerus.',
      'Imam Al-Ghazali menegaskan bahwa tobat itu wajib, dan wajibnya ‘ala al-faur, segera. Menunda tobat, atau taswif, berkata “nanti saja”, adalah bahaya tersendiri. Dosa ibarat pohon. Hari ini masih kecil dan kita menunda mencabutnya. Tahun depan akarnya makin dalam, sementara tenaga kita makin lemah. Lalu siapa yang menjamin kita sampai pada tahun depan?',
      'Tobat juga wajib bagi setiap orang dan dalam setiap keadaan. Tidak ada manusia yang sepi dari kekurangan: kalau bukan dosa anggota badan, ada lintasan hati; kalau bukan itu, ada kelalaian dari mengingat Allah. Rasulullah shallallahu ‘alaihi wasallam, yang terjaga dari dosa, bersabda bahwa beliau memohon ampun dan bertobat kepada Allah lebih dari tujuh puluh kali dalam sehari, hadis riwayat Bukhari. Dalam riwayat lain, seratus kali, hadis riwayat Muslim. Lalu bagaimana dengan kita?',
      'Diterima atau tidak?',
      'Tobat yang memenuhi syarat, insya Allah, diterima. Allah berfirman:',
      'وَهُوَ الَّذِي يَقْبَلُ التَّوْبَةَ عَنْ عِبَادِهِ',
      '“Dan Dialah yang menerima tobat dari hamba-hamba-Nya.” Surah Asy-Syura ayat 25.',
      'Imam Al-Ghazali mengibaratkan hati seperti cermin atau kain. Dosa mengotorinya. Penyesalan dan ketaatan mencucinya, sebagaimana sabun membersihkan kain. Maka yang perlu kita khawatirkan bukanlah apakah Allah mau menerima, tetapi apakah kita sungguh-sungguh mencuci.',
      'Dosa yang harus ditobati. Akar dosa.',
      'Dosa, adz-dzunub, menurut Imam Al-Ghazali tumbuh dari empat sifat dalam diri manusia.',
      'Pertama, rububiyyah, sifat ingin seperti Tuhan: sombong, gila pujian, ingin berkuasa.',
      'Kedua, syaithaniyyah, sifat setan: dengki, menipu, mengadu domba.',
      'Ketiga, bahimiyyah, sifat hewan ternak: rakus dan menuruti syahwat.',
      'Keempat, sabu‘iyyah, sifat binatang buas: marah, menyakiti, menyerang.',
      'Kenali, sifat mana yang paling sering menguasai kita. Di situlah tobat kita harus dimulai.',
      'Hak Allah dan hak manusia.',
      'Ada dosa yang menyangkut haqqullah, seperti meninggalkan salat, puasa, atau zakat. Tobatnya disertai mengganti kewajiban yang ditinggalkan sesuai ketentuan fikih.',
      'Ada dosa yang menyangkut huquq al-‘ibad, hak sesama. Ini lebih berat. Harta yang diambil harus dikembalikan. Kalau pemiliknya tidak ditemukan, serahkan kepada ahli warisnya, atau sedekahkan atas namanya. Orang yang pernah digunjing atau disakiti dimintai maaf. Jika meminta maaf secara terbuka justru menimbulkan luka atau keributan baru, doakan dan mohonkan ampun untuknya, serta perbanyak amal baik.',
      'Jangan sampai dahi kita hitam karena sujud, tetapi utang belum dibayar dan hak karyawan masih ditahan.',
      'Besar dan kecil.',
      'Ada kaba’ir, dosa besar, seperti syirik, durhaka kepada orang tua, dan sumpah palsu. Ada shagha’ir, dosa kecil, yang dapat terhapus dengan salat lima waktu dan amal saleh selama dosa besar dijauhi.',
      'Namun hati-hati. Dosa kecil bisa menjadi besar karena beberapa sebab.',
      'Pertama, terus-menerus, al-ishrar. Tetesan air yang tidak henti dapat melubangi batu.',
      'Kedua, meremehkannya. Ibnu Mas‘ud menggambarkan bahwa orang beriman melihat dosanya seperti gunung yang hendak menimpanya, sedang pendosa melihatnya seperti lalat di ujung hidung.',
      'Ketiga, gembira dan bangga setelah melakukannya.',
      'Keempat, merasa aman karena Allah masih menutupi dan menunda hukuman.',
      'Kelima, menampakkannya, al-mujaharah, menceritakan dosa yang sudah Allah tutupi.',
      'Keenam, dilakukan oleh panutan, seperti guru, ulama, atau pemimpin, lalu ditiru orang.',
      'Di zaman ini, satu unggahan bisa ditonton ribuan orang. Dosanya mungkin selesai kita lakukan dalam semenit, tetapi jejaknya terus berjalan. Alangkah rugi orang yang sudah wafat, sementara dosanya masih hidup.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Kesempurnaan Tobat, Tingkatan Tā’ib, Obat bagi yang Terus Berdosa, dan Penutup',
    displayParagraphs: [
      'Kesempurnaan tobat dan tingkatan tā’ib',
      'Allah memerintahkan taubatan naṣūḥā (تَوْبَةً نَصُوحًا):',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا تُوبُوا إِلَى اللَّهِ تَوْبَةً نَصُوحًا',
      '“Wahai orang-orang yang beriman, bertobatlah kepada Allah dengan tobat yang semurni-murninya.” (QS. At-Tahrim: 8)',
      'Tobat yang sempurna bukan hanya basah di lisan. Ada penyesalan yang mendalam, ada dosa yang ditinggalkan, ada hak yang dikembalikan, dan ada kebaikan yang dikerjakan untuk mengimbangi keburukan. Sedapat mungkin, imbangi dosa dengan kebaikan yang sejenis. Lalai karena hiburan, imbangi dengan mendengarkan Al-Qur’an. Menyakiti dengan lisan, imbangi dengan memuji kebaikan orang dan mendoakannya. Makan yang haram, imbangi dengan memberi makan dari yang halal. Rasulullah ﷺ bersabda:',
      'وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا',
      '“Iringilah keburukan dengan kebaikan, niscaya ia menghapusnya.” (HR. At-Tirmidzi)',
      'Empat tingkatan',
      'Imam Al-Ghazali membagi orang yang bertobat menjadi empat ṭabaqāt (طَبَقَاتٌ).',
      'Pertama, orang yang bertobat dan istiqamah sampai akhir hayat. Ia tidak kembali kepada dosanya, selain kekhilafan yang memang sulit dihindari manusia. Inilah tobat nasuha, dan jiwanya disebut an-nafs al-muṭma’innah (النَّفْسُ الْمُطْمَئِنَّةُ), jiwa yang tenang.',
      'Kedua, orang yang istiqamah dalam ketaatan pokok dan menjauhi dosa besar, tetapi masih tergelincir tanpa sengaja. Setiap kali jatuh, ia mencela dirinya dan bangkit. Ini an-nafs al-lawwāmah (النَّفْسُ اللَّوَّامَةُ), jiwa yang suka menyesali diri.',
      'Ketiga, orang yang bertobat, lalu pada suatu waktu dikalahkan syahwat dan sengaja berbuat dosa. Ia tetap taat dalam banyak hal dan berharap suatu hari mampu meninggalkannya. Ini an-nafs al-mas’ūlah (النَّفْسُ الْمَسْؤُولَةُ), jiwa yang akan dimintai pertanggungjawaban. Bahayanya ada pada kata “nanti”, sebab ajal bisa datang lebih dulu.',
      'Keempat, orang yang bertobat lalu kembali tenggelam dalam dosa tanpa penyesalan. Ini an-nafs al-ammārah bis-sū’ (النَّفْسُ الْأَمَّارَةُ بِالسُّوءِ), jiwa yang menyuruh kepada keburukan. Ia dikhawatirkan berakhir dengan sū’ul khātimah (سُوءُ الْخَاتِمَةِ).',
      'Hadirin, di tingkat manakah kita? Jawab dalam hati. Di mana pun posisinya, pintu untuk naik masih terbuka.',
      'Obat bagi yang terus berdosa dan penutup',
      'Ada yang berkata, “Saya sudah berkali-kali tobat, tetapi jatuh lagi.” Imam Al-Ghazali menyebut obatnya adalah memutus ‘uqdat al-iṣrār (عُقْدَةُ الْإِصْرَارِ), simpul yang membuat kita terus mengulang dosa. Simpul itu terikat oleh kelalaian (ghaflah, الْغَفْلَةُ) dan syahwat (syahwah, الشَّهْوَةُ). Maka obatnya ilmu dan ṣabr (الصَّبْرُ).',
      'Ilmu melawan lalai: hadirilah majelis, baca Al-Qur’an, ingat kematian, renungkan akibat dosa. Sabar melawan syahwat: jauhi pemicunya. Kalau dosa datang lewat ponsel, atur ponselnya. Kalau lewat pergaulan, pilih teman yang lain. Kalau lewat kesendirian, jangan biarkan waktu kosong.',
      'Dan kalau masih jatuh, bertobatlah lagi. Jatuh berulang bukan alasan untuk berhenti bangkit. Yang berbahaya adalah berdamai dengan dosa. Jangan pula putus asa:',
      'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنْفُسِهِمْ لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ',
      '“Katakanlah, wahai hamba-hamba-Ku yang melampaui batas terhadap diri mereka sendiri, janganlah kamu berputus asa dari rahmat Allah.” (QS. Az-Zumar: 53)',
      'Rasulullah ﷺ menggambarkan bahwa Allah lebih gembira dengan tobat hamba-Nya daripada seorang musafir yang kehilangan unta beserta bekalnya di padang tandus, lalu mendadak menemukannya kembali (HR. Bukhari dan Muslim).',
      'Empat langkah malam ini',
      'Berwudulah dan salat tobat dua rakaat. Sebutkan dalam hati dosa yang paling membebani, sesalilah, dan bertekad meninggalkannya. Catat hak orang yang harus dikembalikan, lalu tentukan kapan menunaikannya. Singkirkan satu pintu yang selama ini mengantar kita kepada dosa.',
      'Mari kita berdoa dengan Sayyid al-Istighfār (سَيِّدُ الِاسْتِغْفَارِ):',
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
      '“Ya Allah, Engkau Tuhanku, tiada Tuhan selain Engkau. Engkau menciptakanku dan aku hamba-Mu. Aku memegang janji-Mu semampuku. Aku berlindung dari keburukan perbuatanku. Aku mengakui nikmat-Mu dan mengakui dosaku, maka ampunilah aku. Tiada yang mengampuni dosa selain Engkau.” (HR. Bukhari)',
      'وَالسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
    ],
    spokenParagraphs: [
      'Kesempurnaan tobat dan tingkatan ta’ib.',
      'Allah memerintahkan taubatan nashuha:',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا تُوبُوا إِلَى اللَّهِ تَوْبَةً نَصُوحًا',
      '“Wahai orang-orang yang beriman, bertobatlah kepada Allah dengan tobat yang semurni-murninya.” Surah At-Tahrim ayat 8.',
      'Tobat yang sempurna bukan hanya basah di lisan. Ada penyesalan yang mendalam, ada dosa yang ditinggalkan, ada hak yang dikembalikan, dan ada kebaikan yang dikerjakan untuk mengimbangi keburukan. Sedapat mungkin, imbangi dosa dengan kebaikan yang sejenis. Lalai karena hiburan, imbangi dengan mendengarkan Al-Qur’an. Menyakiti dengan lisan, imbangi dengan memuji kebaikan orang dan mendoakannya. Makan yang haram, imbangi dengan memberi makan dari yang halal. Rasulullah shallallahu ‘alaihi wasallam bersabda:',
      'وَأَتْبِعِ السَّيِّئَةَ الْحَسَنَةَ تَمْحُهَا',
      '“Iringilah keburukan dengan kebaikan, niscaya ia menghapusnya.” Hadis riwayat At-Tirmidzi.',
      'Empat tingkatan.',
      'Imam Al-Ghazali membagi orang yang bertobat menjadi empat thabaqat.',
      'Pertama, orang yang bertobat dan istiqamah sampai akhir hayat. Ia tidak kembali kepada dosanya, selain kekhilafan yang memang sulit dihindari manusia. Inilah tobat nasuha, dan jiwanya disebut an-nafs al-muthma’innah, jiwa yang tenang.',
      'Kedua, orang yang istiqamah dalam ketaatan pokok dan menjauhi dosa besar, tetapi masih tergelincir tanpa sengaja. Setiap kali jatuh, ia mencela dirinya dan bangkit. Ini an-nafs al-lawwamah, jiwa yang suka menyesali diri.',
      'Ketiga, orang yang bertobat, lalu pada suatu waktu dikalahkan syahwat dan sengaja berbuat dosa. Ia tetap taat dalam banyak hal dan berharap suatu hari mampu meninggalkannya. Ini an-nafs al-mas’ulah, jiwa yang akan dimintai pertanggungjawaban. Bahayanya ada pada kata “nanti”, sebab ajal bisa datang lebih dulu.',
      'Keempat, orang yang bertobat lalu kembali tenggelam dalam dosa tanpa penyesalan. Ini an-nafs al-ammarah bis-su’, jiwa yang menyuruh kepada keburukan. Ia dikhawatirkan berakhir dengan su’ul khatimah.',
      'Hadirin, di tingkat manakah kita? Jawab dalam hati. Di mana pun posisinya, pintu untuk naik masih terbuka.',
      'Obat bagi yang terus berdosa dan penutup.',
      'Ada yang berkata, “Saya sudah berkali-kali tobat, tetapi jatuh lagi.” Imam Al-Ghazali menyebut obatnya adalah memutus ‘uqdat al-ishrar, simpul yang membuat kita terus mengulang dosa. Simpul itu terikat oleh kelalaian, ghaflah, dan syahwat, syahwah. Maka obatnya ilmu dan shabr.',
      'Ilmu melawan lalai: hadirilah majelis, baca Al-Qur’an, ingat kematian, renungkan akibat dosa. Sabar melawan syahwat: jauhi pemicunya. Kalau dosa datang lewat ponsel, atur ponselnya. Kalau lewat pergaulan, pilih teman yang lain. Kalau lewat kesendirian, jangan biarkan waktu kosong.',
      'Dan kalau masih jatuh, bertobatlah lagi. Jatuh berulang bukan alasan untuk berhenti bangkit. Yang berbahaya adalah berdamai dengan dosa. Jangan pula putus asa:',
      'قُلْ يَا عِبَادِيَ الَّذِينَ أَسْرَفُوا عَلَىٰ أَنْفُسِهِمْ لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ',
      '“Katakanlah, wahai hamba-hamba-Ku yang melampaui batas terhadap diri mereka sendiri, janganlah kamu berputus asa dari rahmat Allah.” Surah Az-Zumar ayat 53.',
      'Rasulullah shallallahu ‘alaihi wasallam menggambarkan bahwa Allah lebih gembira dengan tobat hamba-Nya daripada seorang musafir yang kehilangan unta beserta bekalnya di padang tandus, lalu mendadak menemukannya kembali, hadis riwayat Bukhari dan Muslim.',
      'Empat langkah malam ini.',
      'Berwudulah dan salat tobat dua rakaat. Sebutkan dalam hati dosa yang paling membebani, sesalilah, dan bertekad meninggalkannya. Catat hak orang yang harus dikembalikan, lalu tentukan kapan menunaikannya. Singkirkan satu pintu yang selama ini mengantar kita kepada dosa.',
      'Mari kita berdoa dengan Sayyid al-Istighfar:',
      'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
      '“Ya Allah, Engkau Tuhanku, tiada Tuhan selain Engkau. Engkau menciptakanku dan aku hamba-Mu. Aku memegang janji-Mu semampuku. Aku berlindung dari keburukan perbuatanku. Aku mengakui nikmat-Mu dan mengakui dosaku, maka ampunilah aku. Tiada yang mengampuni dosa selain Engkau.” Hadis riwayat Bukhari.',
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
    .update(`tobat:${MODEL}:${VOICE}:${text}`)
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
  for (const part of TOBAT_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Tobat_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < TOBAT_PARTS.length; pIdx++) {
    const part = TOBAT_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `tobat_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-tobat-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'tobat_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-tobat-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== TOBAT MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/tobatData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const TOBAT_VOLUME_ID = 111;
export const TOBAT_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const TOBAT_MASTER_MP3_URL = '/assets/audio/pilihan-tobat-lengkap.mp3';
export const TOBAT_MASTER_DURATION_SEC = ${masterDurSec};
export const TOBAT_MASTER_SIZE_BYTES = ${masterStat.size};

export const TOBAT_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const TOBAT_VOLUME: VolumeRecord = {
  id: TOBAT_VOLUME_ID,
  category: 'intisari-topik',
  topicTag: 'Jilid 7',
  hasArabic: true,
  title: 'Tobat',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Rubu‘ al-Munjiyāt karya Imam al-Ghazali',
  pdfName: '7b_Tobat_Narasi_20_Menit.pdf',
  pdfUrl: TOBAT_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 5,
  embeddedMasterMp3Url: TOBAT_MASTER_MP3_URL,
  embeddedMasterDurationSec: TOBAT_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: TOBAT_MASTER_SIZE_BYTES,
  chapters: TOBAT_EMBEDDED_CHAPTERS,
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
