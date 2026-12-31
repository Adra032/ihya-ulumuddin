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

const CACHE_DIR = '/tmp/pilihan_takabur_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH =
  '/assets/aistudio/7a_Bahaya_Takabur_Ujub_dan_Terpedaya_6f56ceed.pdf';

interface PartScript {
  id: number;
  numberLabel: string;
  title: string;
  displayParagraphs: string[];
  spokenParagraphs: string[];
}

export const TAKABUR_UJUB_PARTS: PartScript[] = [
  {
    id: 1,
    numberLabel: '01',
    title: 'Pembukaan dan Takabur (al-Kibr): Hakikat, Bahaya, Sebab, dan Obatnya',
    displayParagraphs: [
      'Bahaya Takabur, Ujub, dan Terpedaya',
      'Pembukaan',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ.',
      'Hadirin yang dirahmati Allah, ada penyakit yang tidak membuat badan demam dan tidak terlihat dalam pemeriksaan dokter. Bahkan penderitanya sering merasa dirinya paling sehat. Itulah penyakit hati (أَمْرَاضُ الْقُلُوبِ, amrāḍ al-qulūb).',
      'Imam Al-Ghazali membahasnya dalam Iḥyā’ ‘Ulūm ad-Dīn pada bagian Rubu‘ al-Muhlikāt (رُبْعُ الْمُهْلِكَاتِ), seperempat kitab tentang hal-hal yang membinasakan. Malam ini kita mengambil tiga di antaranya: al-kibr (الْكِبْرُ) atau takabur, al-‘ujb (الْعُجْبُ) atau ujub, dan al-ghurūr (الْغُرُورُ) atau terpedaya.',
      'Ketiganya bersaudara. Orang yang ujub mengagumi dirinya. Orang yang takabur merasa dirinya di atas orang lain. Orang yang terpedaya menyangka dirinya sudah selamat. Yang paling berbahaya, ketiganya bisa tumbuh justru di ladang kebaikan: pada ilmu, ibadah, dan sedekah kita.',
      'Takabur, al-kibr',
      'Hakikatnya',
      'Suatu ketika Rasulullah ﷺ ditanya tentang orang yang senang memakai pakaian dan sandal yang bagus. Beliau menjelaskan bahwa Allah itu indah dan menyukai keindahan. Takabur bukan soal pakaian. Takabur adalah:',
      'بَطَرُ الْحَقِّ وَغَمْطُ النَّاسِ',
      '“Menolak kebenaran dan meremehkan manusia.” (HR. Muslim)',
      'Imam Al-Ghazali membedakan antara kibr, rasa besar di dalam hati, dan takabbur (التَّكَبُّرُ), sikap lahir yang memancar darinya: cara berjalan, cara memandang, nada bicara, dan keengganan duduk bersama orang kecil. Kibr butuh pembanding. Ia melihat dirinya, melihat orang lain, lalu memutuskan: aku lebih tinggi.',
      'Bahayanya',
      'Rasulullah ﷺ bersabda:',
      'لَا يَدْخُلُ الْجَنَّةَ مَنْ كَانَ فِي قَلْبِهِ مِثْقَالُ ذَرَّةٍ مِنْ كِبْرٍ',
      '“Tidak masuk surga orang yang di dalam hatinya ada kesombongan seberat zarah.” (HR. Muslim)',
      'Seberat zarah, hadirin. Dalam hadis qudsi, Allah berfirman bahwa kesombongan adalah selendang-Nya (الْكِبْرِيَاءُ رِدَائِي) dan keagungan adalah sarung-Nya. Siapa merebutnya, Allah akan mencampakkannya. Kebesaran hanya pantas bagi Allah. Hamba yang sombong sedang memakai pakaian yang bukan miliknya.',
      'Dosa pertama makhluk yang dikisahkan Al-Qur’an pun lahir dari sini. Iblis berkata:',
      'أَنَا خَيْرٌ مِنْهُ',
      '“Aku lebih baik daripada dia.” (QS. Al-A‘raf: 12)',
      'Iblis bukan tidak kenal Allah. Ia binasa karena merasa lebih baik. Kesombongan menutup pintu akhlak mulia: orang sombong sulit mencintai untuk saudaranya apa yang ia cintai untuk dirinya, sulit menerima nasihat, dan sulit belajar.',
      'Takabur ada tiga sasaran: sombong kepada Allah, seperti Fir‘aun; sombong kepada rasul, seperti kaum yang menolak karena rasulnya manusia biasa; dan sombong kepada sesama manusia. Yang ketiga ini paling sering kita anggap ringan.',
      'Tujuh sebabnya',
      'Menurut Imam Al-Ghazali, orang menyombongkan sesuatu yang ia sangka kesempurnaan. Ada tujuh:',
      '1. Ilmu (الْعِلْمُ). Merasa paling paham, ingin didahulukan dan dihormati. Padahal ilmu yang benar menambah khasyyah (الْخَشْيَةُ), rasa takut kepada Allah.',
      '2. Amal dan ibadah (الْعَمَلُ وَالْعِبَادَةُ). Memandang orang lain celaka dan diri sendiri selamat.',
      '3. Nasab (النَّسَبُ). Membanggakan keturunan, padahal yang dibanggakan adalah jasa orang lain.',
      '4. Ketampanan dan kecantikan (الْجَمَالُ). Paras yang akan berubah oleh sakit dan usia.',
      '5. Harta (الْمَالُ). Titipan yang bisa hilang dalam semalam.',
      '6. Kekuatan (الْقُوَّةُ). Tubuh yang bisa rebah oleh demam sehari.',
      '7. Pengikut dan pendukung (الْأَتْبَاعُ وَالْأَنْصَارُ). Banyaknya murid, anak buah, keluarga, atau di zaman kita, pengikut di media sosial.',
      'Obatnya: tawadu',
      'Obat pertama adalah mengenal diri dan mengenal Allah (مَعْرِفَةُ النَّفْسِ وَمَعْرِفَةُ الرَّبِّ). Asal kita setetes air yang hina, akhir jasad kita menjadi bangkai, dan di antara keduanya kita membawa kotoran ke mana-mana. Lalu apa yang mau disombongkan?',
      'Obat kedua adalah melatih tawāḍu‘ (التَّوَاضُعُ) dengan perbuatan. Ujilah diri. Ketika berdiskusi lalu kebenaran keluar dari lisan lawan bicara, sanggupkah kita berkata, “Anda benar”? Sanggupkah mendahulukan teman sejawat? Sanggupkah membawa barang sendiri, menyapa petugas kebersihan, dan duduk di belakang?',
      'Tawadu bukan menghinakan diri. Tawadu adalah menempatkan diri dengan wajar. Ketika melihat anak kecil, katakan: dosanya lebih sedikit dariku. Melihat orang tua: ibadahnya lebih lama dariku. Melihat pendosa: boleh jadi akhir hidupnya lebih baik dariku, dan aku tidak tahu akhir hidupku sendiri.',
    ],
    spokenParagraphs: [
      'Bahaya Takabur, Ujub, Terpedaya Dunia.',
      'السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
      'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى سَيِّدِنَا مُحَمَّدٍ وَعَلَى آلِهِ وَصَحْبِهِ أَجْمَعِينَ',
      'Hadirin yang dirahmati Allah, ada penyakit yang tidak membuat badan demam dan tidak terlihat dalam pemeriksaan dokter. Bahkan penderitanya sering merasa dirinya paling sehat. Itulah penyakit hati, amradh al-qulub.',
      'Imam Al-Ghazali membahasnya dalam Ihya’ ‘Ulum ad-Din pada bagian Rubu‘ al-Muhlikat, seperempat kitab tentang hal-hal yang membinasakan. Malam ini kita mengambil tiga di antaranya: al-kibr atau takabur, al-‘ujb atau ujub, dan al-ghurur atau terpedaya.',
      'Ketiganya bersaudara. Orang yang ujub mengagumi dirinya. Orang yang takabur merasa dirinya di atas orang lain. Orang yang terpedaya menyangka dirinya sudah selamat. Yang paling berbahaya, ketiganya bisa tumbuh justru di ladang kebaikan: pada ilmu, ibadah, dan sedekah kita.',
      'Takabur, al-kibr. Hakikatnya.',
      'Suatu ketika Rasulullah shallallahu ‘alaihi wasallam ditanya tentang orang yang senang memakai pakaian dan sandal yang bagus. Beliau menjelaskan bahwa Allah itu indah dan menyukai keindahan. Takabur bukan soal pakaian. Takabur adalah:',
      'بَطَرُ الْحَقِّ وَغَمْطُ النَّاسِ',
      '“Menolak kebenaran dan meremehkan manusia.” Hadis riwayat Muslim.',
      'Imam Al-Ghazali membedakan antara kibr, rasa besar di dalam hati, dan takabbur, sikap lahir yang memancar darinya: cara berjalan, cara memandang, nada bicara, dan keengganan duduk bersama orang kecil. Kibr butuh pembanding. Ia melihat dirinya, melihat orang lain, lalu memutuskan: aku lebih tinggi.',
      'Bahayanya.',
      'Rasulullah shallallahu ‘alaihi wasallam bersabda:',
      'لَا يَدْخُلُ الْجَنَّةَ مَنْ كَانَ فِي قَلْبِهِ مِثْقَالُ ذَرَّةٍ مِنْ كِبْرٍ',
      '“Tidak masuk surga orang yang di dalam hatinya ada kesombongan seberat zarah.” Hadis riwayat Muslim.',
      'Seberat zarah, hadirin. Dalam hadis qudsi, Allah berfirman bahwa kesombongan adalah selendang-Nya dan keagungan adalah sarung-Nya. Siapa merebutnya, Allah akan mencampakkannya. Kebesaran hanya pantas bagi Allah. Hamba yang sombong sedang memakai pakaian yang bukan miliknya.',
      'Dosa pertama makhluk yang dikisahkan Al-Qur’an pun lahir dari sini. Iblis berkata:',
      'أَنَا خَيْرٌ مِنْهُ',
      '“Aku lebih baik daripada dia.” Surah Al-A‘raf ayat 12.',
      'Iblis bukan tidak kenal Allah. Ia binasa karena merasa lebih baik. Kesombongan menutup pintu akhlak mulia: orang sombong sulit mencintai untuk saudaranya apa yang ia cintai untuk dirinya, sulit menerima nasihat, dan sulit belajar.',
      'Takabur ada tiga sasaran: sombong kepada Allah, seperti Fir‘aun; sombong kepada rasul, seperti kaum yang menolak karena rasulnya manusia biasa; dan sombong kepada sesama manusia. Yang ketiga ini paling sering kita anggap ringan.',
      'Tujuh sebabnya.',
      'Menurut Imam Al-Ghazali, orang menyombongkan sesuatu yang ia sangka kesempurnaan. Ada tujuh.',
      'Pertama, ilmu. Merasa paling paham, ingin didahulukan dan dihormati. Padahal ilmu yang benar menambah khasyyah, rasa takut kepada Allah.',
      'Kedua, amal dan ibadah. Memandang orang lain celaka dan diri sendiri selamat.',
      'Ketiga, nasab. Membanggakan keturunan, padahal yang dibanggakan adalah jasa orang lain.',
      'Keempat, ketampanan dan kecantikan. Paras yang akan berubah oleh sakit dan usia.',
      'Kelima, harta. Titipan yang bisa hilang dalam semalam.',
      'Keenam, kekuatan. Tubuh yang bisa rebah oleh demam sehari.',
      'Ketujuh, pengikut dan pendukung. Banyaknya murid, anak buah, keluarga, atau di zaman kita, pengikut di media sosial.',
      'Obatnya: tawadu.',
      'Obat pertama adalah mengenal diri dan mengenal Allah. Asal kita setetes air yang hina, akhir jasad kita menjadi bangkai, dan di antara keduanya kita membawa kotoran ke mana-mana. Lalu apa yang mau disombongkan?',
      'Obat kedua adalah melatih tawadhu‘ dengan perbuatan. Ujilah diri. Ketika berdiskusi lalu kebenaran keluar dari lisan lawan bicara, sanggupkah kita berkata, “Anda benar”? Sanggupkah mendahulukan teman sejawat? Sanggupkah membawa barang sendiri, menyapa petugas kebersihan, dan duduk di belakang?',
      'Tawadu bukan menghinakan diri. Tawadu adalah menempatkan diri dengan wajar. Ketika melihat anak kecil, katakan: dosanya lebih sedikit dariku. Melihat orang tua: ibadahnya lebih lama dariku. Melihat pendosa: boleh jadi akhir hidupnya lebih baik dariku, dan aku tidak tahu akhir hidupku sendiri.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Ujub (al-‘Ujb), Terpedaya (al-Ghurūr), Muhasabah, dan Penutup',
    displayParagraphs: [
      'Ujub, al-‘ujb',
      'Hakikatnya',
      'Berbeda dengan takabur, ujub tidak memerlukan orang lain. Seandainya seseorang hidup sendirian, ia masih bisa ujub. Menurut Imam Al-Ghazali, ujub ialah:',
      'اسْتِعْظَامُ النِّعْمَةِ وَالرُّكُونُ إِلَيْهَا مَعَ نِسْيَانِ إِضَافَتِهَا إِلَى الْمُنْعِمِ',
      'memandang besar suatu nikmat dan bersandar kepadanya, sambil lupa menyandarkannya kepada Sang Pemberi nikmat.',
      'Apabila ia melangkah lebih jauh, merasa punya kedudukan di sisi Allah sehingga doanya pasti dikabulkan dan ia berhak atas balasan, itu disebut idlāl (الْإِدْلَالُ), merasa berjasa kepada Allah.',
      'Bahayanya',
      'Rasulullah ﷺ menyebut tiga perkara yang membinasakan (ثَلَاثٌ مُهْلِكَاتٌ):',
      'شُحٌّ مُطَاعٌ، وَهَوًى مُتَّبَعٌ، وَإِعْجَابُ الْمَرْءِ بِنَفْسِهِ',
      '“Kekikiran yang ditaati, hawa nafsu yang diikuti, dan kekaguman seseorang kepada dirinya sendiri.”',
      'Lihatlah pelajaran Perang Hunain:',
      'وَيَوْمَ حُنَيْنٍ إِذْ أَعْجَبَتْكُمْ كَثْرَتُكُمْ فَلَمْ تُغْنِ عَنْكُمْ شَيْئًا',
      '“Dan pada hari Hunain, ketika jumlahmu yang banyak membanggakanmu, tetapi itu tidak berguna sedikit pun bagimu.” (QS. At-Taubah: 25)',
      'Ujub adalah pintu menuju takabur. Ujub membuat orang lupa pada dosanya, sehingga tidak bertobat. Ia merasa amalnya besar, sehingga tidak lagi memeriksa cacatnya. Ia merasa pendapatnya paling benar, sehingga enggan bertanya. Orang yang sakit tetapi merasa sehat tidak akan pernah mencari obat.',
      'Obatnya',
      'Ujub lahir dari kebodohan, maka obatnya ma‘rifah (الْمَعْرِفَةُ), pengetahuan yang benar. Tanyakan: dari mana ilmuku? Siapa yang memberiku akal untuk memahami? Dari mana tenaga untuk salat? Siapa yang menggerakkan hati untuk bersedekah, sementara orang lain tidak digerakkan? Semuanya taufīq (التَّوْفِيقُ) dari Allah.',
      'Orang yang menerima hadiah lalu membanggakan diri atas hadiah itu sungguh keliru. Yang pantas ia lakukan adalah bersyukur (الشُّكْرُ) dan khawatir nikmat itu dicabut.',
      'Maka setiap kali dipuji, ucapkan alhamdulillah dengan hati yang sadar. Pujian itu sebenarnya jatuh kepada Dia yang menutupi aib kita. Seandainya orang tahu seluruh isi hati kita, barangkali pujian itu tidak akan pernah terucap.',
      'Terpedaya, al-ghurūr',
      'Hakikatnya',
      'Allah mengingatkan:',
      'فَلَا تَغُرَّنَّكُمُ الْحَيَاةُ الدُّنْيَا وَلَا يَغُرَّنَّكُمْ بِاللَّهِ الْغَرُورُ',
      '“Maka janganlah kehidupan dunia memperdayakan kamu, dan janganlah (setan) yang pandai menipu memperdayakan kamu tentang Allah.” (QS. Fathir: 5)',
      'Ghurur, menurut Imam Al-Ghazali, adalah tenangnya jiwa pada sesuatu yang sesuai dengan hawa nafsu dan disukai tabiat, karena kesamaran (شُبْهَةٌ, syubhah) dan tipu daya setan. Singkatnya: merasa di jalan yang baik padahal tidak.',
      'Bedakan dengan rajā’ (الرَّجَاءُ), harapan. Orang yang berharap panen akan menanam, menyiram, dan mencabut rumput, lalu menunggu karunia Allah. Orang yang tidak menanam apa-apa tetapi menunggu panen bukan sedang berharap. Ia sedang berangan-angan (أُمْنِيَّةٌ, umniyyah) dan tertipu. Al-Qur’an menyebut orang yang beriman, berhijrah, dan berjihad sebagai orang yang mengharap rahmat Allah (QS. Al-Baqarah: 218). Harapan datang bersama amal.',
      'Empat golongan yang tertipu',
      'Pertama, ahli ilmu (الْعُلَمَاءُ). Di antara mereka ada yang mendalami ilmu tetapi lalai mengamalkannya, dan menyangka ilmunya cukup untuk menyelamatkan. Ada yang pandai menjelaskan bahaya riya, sementara ia sendiri ingin dipuji karena penjelasannya. Ini peringatan pertama bagi yang sedang berbicara di depan Anda.',
      'Kedua, ahli ibadah (الْعُبَّادُ). Ada yang sibuk dengan yang sunah sampai melalaikan yang wajib. Ada yang berlarut-larut dalam waswās (الْوَسْوَاسُ) saat bersuci, tetapi tidak teliti apakah makanannya halal. Ada yang rajin berpuasa, namun lisannya bebas menggunjing.',
      'Ketiga, orang yang mengaku ahli tasawuf (الْمُتَصَوِّفَةُ). Mereka meniru pakaian, istilah, dan gaya orang saleh, tanpa perjuangan membersihkan hati. Penampilannya zuhud, keinginannya tetap dunia.',
      'Keempat, pemilik harta (أَرْبَابُ الْأَمْوَالِ). Ada yang gemar membangun masjid dan ingin namanya terpampang, padahal hartanya belum bersih. Ada yang berkali-kali berangkat haji, sementara tetangganya kelaparan. Ada yang ringan berderma di depan orang banyak, tetapi berat menunaikan zakat dan hak karyawan.',
      'Perhatikan, hadirin. Mereka semua sedang berbuat sesuatu yang tampak baik. Di situlah halusnya tipuan. Setan tidak selalu mengajak kepada maksiat. Kadang ia membiarkan kita beramal, asalkan urutan prioritasnya terbalik atau niatnya bengkok.',
      'Jalan selamat',
      'Imam Al-Ghazali menunjukkan tiga bekal. ‘Aql (الْعَقْلُ), akal yang jernih untuk membedakan. ‘Ilm (الْعِلْمُ), pengetahuan tentang cara beribadah dan tentang penyakit jiwa. Ma‘rifah (الْمَعْرِفَةُ), mengenal diri, mengenal Allah, mengenal dunia, dan mengenal akhirat.',
      'Setelah itu jagalah ikhlāṣ (الْإِخْلَاصُ) dan tetaplah waspada. Orang yang ikhlas pun tidak merasa aman, karena ia tahu bahayanya sampai akhir hayat.',
      'Muhasabah dan penutup',
      'Hadirin, penyakit ini paling mudah kita lihat pada orang lain. Ketika tadi disebut orang sombong, mungkin terbayang wajah seseorang. Malam ini, mari gantikan wajah itu dengan wajah kita sendiri. Inilah muḥāsabah (الْمُحَاسَبَةُ).',
      'Tiga pertanyaan untuk dibawa pulang. Apakah aku tersinggung ketika dinasihati oleh orang yang lebih muda? Itu tanda takabur. Apakah aku sering memutar ulang kebaikanku dalam ingatan? Itu tanda ujub. Apakah aku merasa sudah aman hanya karena rajin pada satu amal? Itu tanda ghurur.',
      'Rasulullah ﷺ bersabda:',
      'الْكَيِّسُ مَنْ دَانَ نَفْسَهُ وَعَمِلَ لِمَا بَعْدَ الْمَوْتِ',
      '“Orang cerdas ialah yang menghisab dirinya dan beramal untuk bekal setelah mati.” (HR. At-Tirmidzi)',
      'Takabur diobati dengan tawadu. Ujub diobati dengan syukur. Ghurur diobati dengan ilmu dan kewaspadaan.',
      'Mari kita berdoa.',
      'اللَّهُمَّ آتِ نَفْسِي تَقْوَاهَا، وَزَكِّهَا أَنْتَ خَيْرُ مَنْ زَكَّاهَا، أَنْتَ وَلِيُّهَا وَمَوْلَاهَا',
      '“Ya Allah, berikanlah ketakwaan kepada jiwaku dan sucikanlah ia. Engkau sebaik-baik yang menyucikannya, Engkaulah Pelindung dan Pemiliknya.”',
      'Ya Allah, bersihkan hati kami dari sombong, dari bangga diri, dan dari tipu daya. Jadikan kami kecil dalam pandangan kami sendiri, dan terimalah amal kami.',
      'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا',
      'وَالسَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ وَبَرَكَاتُهُ',
    ],
    spokenParagraphs: [
      'Ujub, al-‘ujb. Hakikatnya.',
      'Berbeda dengan takabur, ujub tidak memerlukan orang lain. Seandainya seseorang hidup sendirian, ia masih bisa ujub. Menurut Imam Al-Ghazali, ujub ialah:',
      'اسْتِعْظَامُ النِّعْمَةِ وَالرُّكُونُ إِلَيْهَا مَعَ نِسْيَانِ إِضَافَتِهَا إِلَى الْمُنْعِمِ',
      'memandang besar suatu nikmat dan bersandar kepadanya, sambil lupa menyandarkannya kepada Sang Pemberi nikmat.',
      'Apabila ia melangkah lebih jauh, merasa punya kedudukan di sisi Allah sehingga doanya pasti dikabulkan dan ia berhak atas balasan, itu disebut idlal, merasa berjasa kepada Allah.',
      'Bahayanya.',
      'Rasulullah shallallahu ‘alaihi wasallam menyebut tiga perkara yang membinasakan:',
      'شُحٌّ مُطَاعٌ، وَهَوًى مُتَّبَعٌ، وَإِعْجَابُ الْمَرْءِ بِنَفْسِهِ',
      '“Kekikiran yang ditaati, hawa nafsu yang diikuti, dan kekaguman seseorang kepada dirinya sendiri.”',
      'Lihatlah pelajaran Perang Hunain:',
      'وَيَوْمَ حُنَيْنٍ إِذْ أَعْجَبَتْكُمْ كَثْرَتُكُمْ فَلَمْ تُغْنِ عَنْكُمْ شَيْئًا',
      '“Dan pada hari Hunain, ketika jumlahmu yang banyak membanggakanmu, tetapi itu tidak berguna sedikit pun bagimu.” Surah At-Taubah ayat 25.',
      'Ujub adalah pintu menuju takabur. Ujub membuat orang lupa pada dosanya, sehingga tidak bertobat. Ia merasa amalnya besar, sehingga tidak lagi memeriksa cacatnya. Ia merasa pendapatnya paling benar, sehingga enggan bertanya. Orang yang sakit tetapi merasa sehat tidak akan pernah mencari obat.',
      'Obatnya.',
      'Ujub lahir dari kebodohan, maka obatnya ma‘rifah, pengetahuan yang benar. Tanyakan: dari mana ilmuku? Siapa yang memberiku akal untuk memahami? Dari mana tenaga untuk salat? Siapa yang menggerakkan hati untuk bersedekah, sementara orang lain tidak digerakkan? Semuanya taufiq dari Allah.',
      'Orang yang menerima hadiah lalu membanggakan diri atas hadiah itu sungguh keliru. Yang pantas ia lakukan adalah bersyukur dan khawatir nikmat itu dicabut.',
      'Maka setiap kali dipuji, ucapkan alhamdulillah dengan hati yang sadar. Pujian itu sebenarnya jatuh kepada Dia yang menutupi aib kita. Seandainya orang tahu seluruh isi hati kita, barangkali pujian itu tidak akan pernah terucap.',
      'Terpedaya, al-ghurur. Hakikatnya.',
      'Allah mengingatkan:',
      'فَلَا تَغُرَّنَّكُمُ الْحَيَاةُ الدُّنْيَا وَلَا يَغُرَّنَّكُمْ بِاللَّهِ الْغَرُورُ',
      '“Maka janganlah kehidupan dunia memperdayakan kamu, dan janganlah setan yang pandai menipu memperdayakan kamu tentang Allah.” Surah Fathir ayat 5.',
      'Ghurur, menurut Imam Al-Ghazali, adalah tenangnya jiwa pada sesuatu yang sesuai dengan hawa nafsu dan disukai tabiat, karena kesamaran, syubhah, dan tipu daya setan. Singkatnya: merasa di jalan yang baik padahal tidak.',
      'Bedakan dengan raja’, harapan. Orang yang berharap panen akan menanam, menyiram, dan mencabut rumput, lalu menunggu karunia Allah. Orang yang tidak menanam apa-apa tetapi menunggu panen bukan sedang berharap. Ia sedang berangan-angan, umniyyah, dan tertipu. Al-Qur’an menyebut orang yang beriman, berhijrah, dan berjihad sebagai orang yang mengharap rahmat Allah, Surah Al-Baqarah ayat 218. Harapan datang bersama amal.',
      'Empat golongan yang tertipu.',
      'Pertama, ahli ilmu. Di antara mereka ada yang mendalami ilmu tetapi lalai mengamalkannya, dan menyangka ilmunya cukup untuk menyelamatkan. Ada yang pandai menjelaskan bahaya riya, sementara ia sendiri ingin dipuji karena penjelasannya. Ini peringatan pertama bagi yang sedang berbicara di depan Anda.',
      'Kedua, ahli ibadah. Ada yang sibuk dengan yang sunah sampai melalaikan yang wajib. Ada yang berlarut-larut dalam waswas saat bersuci, tetapi tidak teliti apakah makanannya halal. Ada yang rajin berpuasa, namun lisannya bebas menggunjing.',
      'Ketiga, orang yang mengaku ahli tasawuf. Mereka meniru pakaian, istilah, dan gaya orang saleh, tanpa perjuangan membersihkan hati. Penampilannya zuhud, keinginannya tetap dunia.',
      'Keempat, pemilik harta. Ada yang gemar membangun masjid dan ingin namanya terpampang, padahal hartanya belum bersih. Ada yang berkali-kali berangkat haji, sementara tetangganya kelaparan. Ada yang ringan berderma di depan orang banyak, tetapi berat menunaikan zakat dan hak karyawan.',
      'Perhatikan, hadirin. Mereka semua sedang berbuat sesuatu yang tampak baik. Di situlah halusnya tipuan. Setan tidak selalu mengajak kepada maksiat. Kadang ia membiarkan kita beramal, asalkan urutan prioritasnya terbalik atau niatnya bengkok.',
      'Jalan selamat.',
      'Imam Al-Ghazali menunjukkan tiga bekal. ‘Aql, akal yang jernih untuk membedakan. ‘Ilm, pengetahuan tentang cara beribadah dan tentang penyakit jiwa. Ma‘rifah, mengenal diri, mengenal Allah, mengenal dunia, dan mengenal akhirat.',
      'Setelah itu jagalah ikhlas dan tetaplah waspada. Orang yang ikhlas pun tidak merasa aman, karena ia tahu bahayanya sampai akhir hayat.',
      'Muhasabah dan penutup.',
      'Hadirin, penyakit ini paling mudah kita lihat pada orang lain. Ketika tadi disebut orang sombong, mungkin terbayang wajah seseorang. Malam ini, mari gantikan wajah itu dengan wajah kita sendiri. Inilah muhasabah.',
      'Tiga pertanyaan untuk dibawa pulang. Apakah aku tersinggung ketika dinasihati oleh orang yang lebih muda? Itu tanda takabur. Apakah aku sering memutar ulang kebaikanku dalam ingatan? Itu tanda ujub. Apakah aku merasa sudah aman hanya karena rajin pada satu amal? Itu tanda ghurur.',
      'Rasulullah shallallahu ‘alaihi wasallam bersabda:',
      'الْكَيِّسُ مَنْ دَانَ نَفْسَهُ وَعَمِلَ لِمَا بَعْدَ الْمَوْتِ',
      '“Orang cerdas ialah yang menghisab dirinya dan beramal untuk bekal setelah mati.” Hadis riwayat At-Tirmidzi.',
      'Takabur diobati dengan tawadu. Ujub diobati dengan syukur. Ghurur diobati dengan ilmu dan kewaspadaan.',
      'Mari kita berdoa.',
      'اللَّهُمَّ آتِ نَفْسِي تَقْوَاهَا، وَزَكِّهَا أَنْتَ خَيْرُ مَنْ زَكَّاهَا، أَنْتَ وَلِيُّهَا وَمَوْلَاهَا',
      '“Ya Allah, berikanlah ketakwaan kepada jiwaku dan sucikanlah ia. Engkau sebaik-baik yang menyucikannya, Engkaulah Pelindung dan Pemiliknya.”',
      'Ya Allah, bersihkan hati kami dari sombong, dari bangga diri, dan dari tipu daya. Jadikan kami kecil dalam pandangan kami sendiri, dan terimalah amal kami.',
      'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا',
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
    .update(`takabur:${MODEL}:${VOICE}:${text}`)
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
  for (const part of TAKABUR_UJUB_PARTS) {
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Takabur_Part${part.numberLabel}`);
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

  for (let pIdx = 0; pIdx < TAKABUR_UJUB_PARTS.length; pIdx++) {
    const part = TAKABUR_UJUB_PARTS[pIdx];
    const pcm = pcmList[pIdx];

    const wavPath = path.join(CACHE_DIR, `takabur_part_${part.numberLabel}.wav`);
    const mp3Name = `pilihan-takabur-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'takabur_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'pilihan-takabur-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== TAKABUR UJUB MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/takaburUjubData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const TAKABUR_UJUB_VOLUME_ID = 110;
export const TAKABUR_UJUB_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH}';
export const TAKABUR_UJUB_MASTER_MP3_URL = '/assets/audio/pilihan-takabur-lengkap.mp3';
export const TAKABUR_UJUB_MASTER_DURATION_SEC = ${masterDurSec};
export const TAKABUR_UJUB_MASTER_SIZE_BYTES = ${masterStat.size};

export const TAKABUR_UJUB_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const TAKABUR_UJUB_VOLUME: VolumeRecord = {
  id: TAKABUR_UJUB_VOLUME_ID,
  category: 'intisari-topik',
  topicTag: 'Jilid 7',
  hasArabic: true,
  title: 'Bahaya Takabur, Ujub, Terpedaya Dunia',
  subtitle: 'Dari Ihya’ ‘Ulumiddin Rubu‘ al-Muhlikāt karya Imam al-Ghazali',
  pdfName: '7a_Bahaya_Takabur_Ujub_dan_Terpedaya.pdf',
  pdfUrl: TAKABUR_UJUB_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 6,
  embeddedMasterMp3Url: TAKABUR_UJUB_MASTER_MP3_URL,
  embeddedMasterDurationSec: TAKABUR_UJUB_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: TAKABUR_UJUB_MASTER_SIZE_BYTES,
  chapters: TAKABUR_UJUB_EMBEDDED_CHAPTERS,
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
