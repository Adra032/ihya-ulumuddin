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
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk pembacaan materi keislaman. Apabila menemui tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, serta jeda sekitar setengah detik (550 ms) di setiap pergantian paragraf baru, dan jeda sekitar 0,9 detik di setiap pergantian bab, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);
const INTER_PART_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 22000;

const CACHE_DIR = '/tmp/jilid8_lite_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH_J8 =
  '/assets/aistudio/8_Sabar_dan_Syukur_605c178f.pdf';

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
    title: 'Pembuka dan Hakikat Sabar',
    displayParagraphs: [
      'Sabar dan Syukur',
      'Bismillahirrahmanirrahim.',
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      'Coba ingat dua saat dalam hidup Anda. Saat pertama, ketika sesuatu yang sangat Anda harapkan tidak terjadi. Dada terasa sempit, dan malam terasa panjang. Saat kedua, ketika sesuatu yang baik datang: rezeki yang lapang, tubuh yang sehat, keluarga yang berkumpul. Hati terasa ringan.',
      'Dua saat itu tampak berlawanan. Tetapi sesungguhnya keduanya adalah ujian. Yang pertama meminta sabar. Yang kedua meminta syukur. Dan hampir tidak ada satu detik pun dalam hidup kita yang berada di luar keduanya.',
      'Imam Abu Hamid Al-Ghazali membahasnya dalam Ihya Ulumiddin, pada satu kitab berjudul Kitabush shabri wasy syukri, kitab tentang sabar dan syukur. Ia termasuk dalam rubu al-munjiyat, seperempat bagian tentang sifat-sifat yang menyelamatkan.',
      'كِتَابُ الصَّبْرِ وَالشُّكْرِ • رُبْعُ الْمُنْجِيَاتِ',
      'Mengapa keduanya disatukan? Imam Al-Ghazali mengingatkan sebuah ungkapan yang masyhur: al-imanu nishfani, nishfun shabrun wa nishfun syukrun. Iman itu dua bagian, separuhnya sabar, dan separuhnya syukur.',
      'الْإِيمَانُ نِصْفَانِ: نِصْفُ صَبْرٍ وَنِصْفُ شُكْرٍ',
      'Rasulullah shallallahu alaihi wasallam pun bersabda, ajaban li amril mumin, inna amrahu kullahu khair. Sungguh menakjubkan urusan seorang mukmin, seluruh urusannya baik. Jika mendapat kelapangan, ia bersyukur, maka itu baik baginya. Jika ditimpa kesempitan, ia bersabar, maka itu pun baik baginya.',
      'عَجَبًا لِأَمْرِ الْمُؤْمِنِ، إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ',
      'Mari kita mulai dari separuh yang pertama: ash-shabr.',
      'Allah menyebut sabar berulang kali dalam Al-Quran. Dalam surah Al-Baqarah, ya ayyuhalladzina amanus tainu bish shabri wash shalah, innallaha maash shabirin. Wahai orang-orang beriman, mohonlah pertolongan dengan sabar dan salat. Sungguh, Allah bersama orang-orang yang sabar.',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
      'Dan dalam surah Az-Zumar, innama yuwaffash shabiruna ajrahum bi ghairi hisab. Hanya orang-orang yang sabarlah yang disempurnakan pahalanya tanpa batas.',
      'إِنَّمَا يُوَفَّى الصَّابِرُونَ أَجْرَهُمْ بِغَيْرِ حِسَابٍ',
      'Menurut Imam Al-Ghazali, setiap kedudukan dalam agama tersusun dari tiga unsur: al-maarif, pengetahuan; al-ahwal, keadaan hati; dan al-amal, perbuatan. Pengetahuan ibarat pohon, keadaan hati ibarat dahan, dan perbuatan ibarat buahnya.',
      'الْمَعَارِفُ • الْأَحْوَالُ • الْأَعْمَالُ',
      'Lalu apa itu sabar? Sabar adalah tsabatu baitsid din fi muqabalati baitsil hawa. Teguhnya dorongan agama ketika berhadapan dengan dorongan hawa nafsu.',
      'ثَبَاتُ بَاعِثِ الدِّينِ فِي مُقَابَلَةِ بَاعِثِ الْهَوَى',
      'Jadi sabar bukan sekadar diam. Bukan pula pasrah tanpa usaha. Sabar adalah sebuah pertarungan. Di satu sisi, ada keinginan yang menarik. Di sisi lain, ada kesadaran iman yang menahan. Sabar adalah ketika yang kedua tetap berdiri.',
      'Inilah keistimewaan manusia. Hewan tidak memikul sabar, karena ia digerakkan oleh syahwatnya tanpa ada yang melawan. Malaikat tidak memerlukan sabar, karena mereka tidak diganggu syahwat. Hanya manusia yang di dalam dirinya ada dua pasukan yang saling berhadapan.',
      'Karena itu, jika malam ini Anda merasa di dalam diri sedang ada perang, jangan kira itu tanda bahwa iman Anda hilang. Justru perang itu menunjukkan masih ada yang membela.',
      'Sabar memiliki banyak nama, sesuai medan pertarungannya. Menahan syahwat perut dan kemaluan disebut iffah. Tegar di medan perjuangan disebut syajaah, keberanian. Menahan amarah disebut hilm. Menyimpan rahasia disebut kitmanus sirr. Menahan diri dari kemewahan disebut zuhud. Merasa cukup dengan bagian yang sedikit disebut qanaah. Ternyata, sebagian besar akhlak mulia berakar pada sabar.',
      'الْعِفَّةُ • الشَّجَاعَةُ • الْحِلْمُ • كِتْمَانُ السِّرِّ • الزُّهْدُ • الْقَنَاعَةُ',
      'Dalam pertarungan itu, manusia berada pada tiga keadaan. Pertama, dorongan agama menang sepenuhnya, sehingga jiwa menjadi tenang, an-nafsul muthmainnah. Kedua, hawa nafsu menang, dan jiwa menyerah tanpa perlawanan. Ketiga, perang yang silih berganti: kadang menang, kadang kalah. Inilah orang yang mencampur amal baik dengan amal buruk, dan jiwanya sering mencela diri, an-nafsul lawwamah.',
      'النَّفْسُ الْمُطْمَئِنَّةُ • النَّفْسُ اللُّوَّامَةُ',
      'Mari kita lihat satu contoh yang sederhana. Azan subuh berkumandang, sementara selimut terasa hangat. Seketika dua pasukan berhadapan. Yang satu berkata, sebentar lagi. Yang lain berkata, bangunlah. Pertarungan itu mungkin hanya berlangsung beberapa detik, tidak ada yang menyaksikan, dan tidak ada yang bertepuk tangan. Tetapi di situlah sabar hidup. Setiap kali dorongan agama menang, ia menjadi sedikit lebih kuat untuk pertarungan berikutnya. Setiap kali ia terus mengalah, lawannya pun semakin berani.',
      'Imam Al-Ghazali juga mengingatkan perbedaan antara sabar yang masih berat dan sabar yang sudah menjadi ringan. Pada mulanya, seseorang harus memaksa dirinya. Ini disebut tashabbur, berusaha untuk sabar. Jika terus dilatih, perjuangan itu berubah menjadi kebiasaan, bahkan bisa menjadi keridhaan. Jadi jangan berkecil hati bila hari ini sabar Anda masih terasa pahit. Rasa pahit itu bagian dari latihan.',
      'التَّصَبُّرُ • الرِّضَا',
    ],
    spokenParagraphs: [
      'Sabar dan Syukur.',
      'Bismillahirrahmanirrahim.',
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      'Coba ingat dua saat dalam hidup Anda. Saat pertama, ketika sesuatu yang sangat Anda harapkan tidak terjadi. Dada terasa sempit, dan malam terasa panjang. Saat kedua, ketika sesuatu yang baik datang: rezeki yang lapang, tubuh yang sehat, keluarga yang berkumpul. Hati terasa ringan.',
      'Dua saat itu tampak berlawanan. Tetapi sesungguhnya keduanya adalah ujian. Yang pertama meminta sabar. Yang kedua meminta syukur. Dan hampir tidak ada satu detik pun dalam hidup kita yang berada di luar keduanya.',
      'Imam Abu Hamid Al-Ghazali membahasnya dalam Ihya Ulumiddin, pada satu kitab berjudul Kitabush shabri wasy syukri, kitab tentang sabar dan syukur. Ia termasuk dalam rubu al-munjiyat, seperempat bagian tentang sifat-sifat yang menyelamatkan.',
      'كِتَابُ الصَّبْرِ وَالشُّكْرِ، رُبْعُ الْمُنْجِيَاتِ',
      'Mengapa keduanya disatukan? Imam Al-Ghazali mengingatkan sebuah ungkapan yang masyhur: al-imanu nishfani, nishfun shabrun wa nishfun syukrun. Iman itu dua bagian, separuhnya sabar, dan separuhnya syukur.',
      'الْإِيمَانُ نِصْفَانِ: نِصْفُ صَبْرٍ وَنِصْفُ شُكْرٍ',
      'Rasulullah shallallahu alaihi wasallam pun bersabda, ajaban li amril mumin, inna amrahu kullahu khair. Sungguh menakjubkan urusan seorang mukmin, seluruh urusannya baik. Jika mendapat kelapangan, ia bersyukur, maka itu baik baginya. Jika ditimpa kesempitan, ia bersabar, maka itu pun baik baginya.',
      'عَجَبًا لِأَمْرِ الْمُؤْمِنِ، إِنَّ أَمْرَهُ كُلَّهُ خَيْرٌ',
      'Mari kita mulai dari separuh yang pertama: ash-shabr.',
      'Allah menyebut sabar berulang kali dalam Al-Quran. Dalam surah Al-Baqarah, ya ayyuhalladzina amanus tainu bish shabri wash shalah, innallaha maash shabirin. Wahai orang-orang beriman, mohonlah pertolongan dengan sabar dan salat. Sungguh, Allah bersama orang-orang yang sabar.',
      'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
      'Dan dalam surah Az-Zumar, innama yuwaffash shabiruna ajrahum bi ghairi hisab. Hanya orang-orang yang sabarlah yang disempurnakan pahalanya tanpa batas.',
      'إِنَّمَا يُوَفَّى الصَّابِرُونَ أَجْرَهُمْ بِغَيْرِ حِسَابٍ',
      'Menurut Imam Al-Ghazali, setiap kedudukan dalam agama tersusun dari tiga unsur: al-maarif, pengetahuan; al-ahwal, keadaan hati; dan al-amal, perbuatan. Pengetahuan ibarat pohon, keadaan hati ibarat dahan, dan perbuatan ibarat buahnya.',
      'الْمَعَارِفُ، الْأَحْوَالُ، الْأَعْمَالُ',
      'Lalu apa itu sabar? Sabar adalah tsabatu baitsid din fi muqabalati baitsil hawa. Teguhnya dorongan agama ketika berhadapan dengan dorongan hawa nafsu.',
      'ثَبَاتُ بَاعِثِ الدِّينِ فِي مُقَابَلَةِ بَاعِثِ الْهَوَى',
      'Jadi sabar bukan sekadar diam. Bukan pula pasrah tanpa usaha. Sabar adalah sebuah pertarungan. Di satu sisi, ada keinginan yang menarik. Di sisi lain, ada kesadaran iman yang menahan. Sabar adalah ketika yang kedua tetap berdiri.',
      'Inilah keistimewaan manusia. Hewan tidak memikul sabar, karena ia digerakkan oleh syahwatnya tanpa ada yang melawan. Malaikat tidak memerlukan sabar, karena mereka tidak diganggu syahwat. Hanya manusia yang di dalam dirinya ada dua pasukan yang saling berhadapan.',
      'Karena itu, jika malam ini Anda merasa di dalam diri sedang ada perang, jangan kira itu tanda bahwa iman Anda hilang. Justru perang itu menunjukkan masih ada yang membela.',
      'Sabar memiliki banyak nama, sesuai medan pertarungannya. Menahan syahwat perut dan kemaluan disebut iffah. Tegar di medan perjuangan disebut syajaah, keberanian. Menahan amarah disebut hilm. Menyimpan rahasia disebut kitmanus sirr. Menahan diri dari kemewahan disebut zuhud. Merasa cukup dengan bagian yang sedikit disebut qanaah. Ternyata, sebagian besar akhlak mulia berakar pada sabar.',
      'الْعِفَّةُ، الشَّجَاعَةُ، الْحِلْمُ، كِتْمَانُ السِّرِّ، الزُّهْدُ، الْقَنَاعَةُ',
      'Dalam pertarungan itu, manusia berada pada tiga keadaan. Pertama, dorongan agama menang sepenuhnya, sehingga jiwa menjadi tenang, an-nafsul muthmainnah. Kedua, hawa nafsu menang, dan jiwa menyerah tanpa perlawanan. Ketiga, perang yang silih berganti: kadang menang, kadang kalah. Inilah orang yang mencampur amal baik dengan amal buruk, dan jiwanya sering mencela diri, an-nafsul lawwamah.',
      'النَّفْسُ الْمُطْمَئِنَّةُ، النَّفْسُ اللُّوَّامَةُ',
      'Mari kita lihat satu contoh yang sederhana. Azan subuh berkumandang, sementara selimut terasa hangat. Seketika dua pasukan berhadapan. Yang satu berkata, sebentar lagi. Yang lain berkata, bangunlah. Pertarungan itu mungkin hanya berlangsung beberapa detik, tidak ada yang menyaksikan, dan tidak ada yang bertepuk tangan. Tetapi di situlah sabar hidup. Setiap kali dorongan agama menang, ia menjadi sedikit lebih kuat untuk pertarungan berikutnya. Setiap kali ia terus mengalah, lawannya pun semakin berani.',
      'Imam Al-Ghazali juga mengingatkan perbedaan antara sabar yang masih berat dan sabar yang sudah menjadi ringan. Pada mulanya, seseorang harus memaksa dirinya. Ini disebut tashabbur, berusaha untuk sabar. Jika terus dilatih, perjuangan itu berubah menjadi kebiasaan, bahkan bisa menjadi keridhaan. Jadi jangan berkecil hati bila hari ini sabar Anda masih terasa pahit. Rasa pahit itu bagian dari latihan.',
      'التَّصَبُّرُ، الرِّضَا',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Medan Kesabaran dan Hakikat Syukur',
    displayParagraphs: [
      'Kapan kita membutuhkan sabar? Banyak orang menjawab, ketika terkena musibah. Jawaban Imam Al-Ghazali jauh lebih luas. Kita membutuhkannya setiap saat, baik ketika keadaan sesuai keinginan maupun ketika bertentangan dengannya.',
      'Sabar ketika senang ternyata sangat berat. Saat sehat, berkuasa, dan berkecukupan, kita diuji: apakah kita tetap tahu batas? Apakah kita tidak tenggelam dalam kenikmatan? Sebagian sahabat berkata, kami diuji dengan kesulitan lalu kami sabar, dan kami diuji dengan kesenangan lalu kami tidak sanggup bersabar. Orang yang lapar dan tidak ada makanan di hadapannya lebih mudah menahan diri daripada orang yang lapar di depan hidangan lezat.',
      'Adapun yang bertentangan dengan keinginan, yang pertama adalah ash-shabru alath thaah, sabar dalam ketaatan. Sabar ini diperlukan pada tiga waktu. Sebelum beramal, untuk meluruskan niat. Ketika beramal, agar tidak lalai dan tidak malas menyempurnakannya. Sesudah beramal, agar tidak memamerkannya dan tidak kagum pada diri sendiri. Betapa banyak amal yang selamat saat dikerjakan, lalu rusak saat diceritakan.',
      'الصَّبْرُ عَلَى الطَّاعَةِ',
      'Yang kedua, ash-shabru anil mashiyah, sabar menjauhi maksiat. Yang paling berat adalah maksiat yang mudah dan sudah menjadi kebiasaan. Lihatlah lisan. Untuk bergunjing, tidak perlu biaya dan tidak perlu tenaga. Cukup satu kalimat. Hari ini, cukup satu sentuhan jari untuk meneruskan kabar yang menjatuhkan orang lain. Di situlah sabar diuji.',
      'الصَّبْرُ عَنِ الْمَعْصِيَةِ',
      'Yang ketiga, ash-shabru alal mushibah, sabar menghadapi musibah: kehilangan orang tercinta, sakit, rugi, atau disakiti. Nabi bersabda, innamash shabru indash shadmatil ula. Sesungguhnya sabar itu pada benturan yang pertama.',
      'إِنَّمَا الصَّبْرُ عِنْدَ الصَّدْمَةِ الْأُولَى',
      'Apakah sabar berarti tidak boleh menangis? Tidak. Ketika putra beliau, Ibrahim, wafat, air mata Nabi mengalir. Beliau bersabda bahwa mata menangis dan hati bersedih, tetapi kami tidak mengucapkan kecuali yang diridhai Tuhan kami.',
      'إِنَّ الْعَيْنَ تَدْمَعُ، وَالْقَلْبَ يَحْزَنُ، وَلَا نَقُولُ إِلَّا مَا يَرْضَى رَبُّنَا',
      'Maka jika Anda sedang berduka, menangislah. Kesedihan bukan lawan dari sabar. Yang perlu dijaga adalah agar hati tidak memusuhi ketetapan Allah. Dan mencari pertolongan, berobat, atau bercerita kepada orang yang bisa membantu, sama sekali tidak membatalkan kesabaran.',
      'Ada pula bentuk sabar yang sangat halus, yaitu sabar ketika disakiti oleh sesama. Kita mampu membalas, lisan kita sudah siap, tetapi kita memilih menahannya. Allah berfirman dalam surah Asy-Syura, wa laman shabara wa ghafara inna dzalika lamin azmil umur. Siapa yang bersabar dan memaafkan, sungguh itu termasuk perkara yang mulia. Memaafkan bukan berarti membiarkan diri terus dizalimi. Kita boleh menjaga diri dan mencari keadilan, tanpa membiarkan dendam menguasai hati.',
      'وَلَمَنْ صَبَرَ وَغَفَرَ إِنَّ ذَٰلِكَ لَمِنْ عَزْمِ الْأُمُورِ',
      'Lalu bagaimana agar kita mampu bersabar? Imam Al-Ghazali berbicara seperti seorang tabib. Karena sabar adalah pertarungan, obatnya ada dua: melemahkan lawan dan menguatkan pembela.',
      'Melemahkan dorongan hawa nafsu dilakukan dengan mengurangi bahan bakarnya, misalnya dengan puasa, menjauhi pemicunya, dan mencukupkan diri dengan yang halal. Orang yang ingin menjaga pandangan tidak cukup hanya bertekad. Ia juga harus menjauhi tempat dan tontonan yang memancing.',
      'Menguatkan dorongan agama dilakukan dengan merenungkan besarnya pahala sabar dan singkatnya penderitaan dibandingkan balasan yang kekal. Juga dengan latihan bertahap, seperti orang yang belajar bergulat. Ia mulai dari lawan yang ringan, lalu yang lebih berat, sampai tubuhnya kuat. Mulailah dari menahan satu keinginan kecil hari ini.',
      'Sekarang kita menyeberang ke separuh yang kedua: asy-syukr.',
      'Allah berfirman dalam surah Ibrahim, lain syakartum la azidannakum, wa lain kafartum inna adzabi lasyadid. Jika kamu bersyukur, niscaya Aku tambahkan nikmat kepadamu. Tetapi jika kamu mengingkarinya, sungguh azab-Ku sangat berat.',
      'لَئِنْ شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِنْ كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
      'Tetapi Allah juga mengingatkan dalam surah Saba, wa qalilun min ibadiyasy syakur. Sedikit sekali dari hamba-hamba-Ku yang bersyukur.',
      'وَقَلِيلٌ مِنْ عِبَادِيَ الشَّكُورُ',
      'Seperti sabar, syukur juga tersusun dari ilmu, keadaan hati, dan amal.',
      'Ilmu, yaitu menyadari bahwa nikmat itu berasal dari Al-Munim, Sang Pemberi nikmat. Orang yang mengantar rezeki kepada kita tetap patut kita hargai, tetapi ia hanyalah perantara. Ibarat seorang raja yang mengirim hadiah, kita tidak pantas hanya berterima kasih kepada pena yang menulis surat perintahnya.',
      'الْمُنْعِمُ',
      'Keadaan hati, yaitu al-farah, kegembiraan kepada Sang Pemberi, disertai kerendahan hati. Imam Al-Ghazali memberi perumpamaan. Seorang raja yang hendak bepergian menghadiahkan seekor kuda kepada seseorang. Orang pertama gembira karena mendapat kuda. Orang kedua gembira karena hadiah itu tanda perhatian raja. Orang ketiga gembira karena dengan kuda itu ia bisa berangkat melayani dan mendekat kepada raja. Syukur yang paling sempurna adalah yang ketiga.',
      'الْفَرَحُ بِالْمُنْعِمِ',
      'Kita termasuk yang mana? Ketika gaji datang, apakah hati hanya melihat angkanya, atau juga melihat siapa yang memberi dan untuk apa ia diberikan?',
      'Amal, yaitu syukur dengan hati, dengan niat baik kepada sesama; dengan lisan, melalui pujian, alhamdulillah; dan dengan anggota badan, menggunakan nikmat untuk taat.',
      'الْحَمْدُ لِلَّهِ',
      'Di sinilah kita sampai pada inti ajaran Imam Al-Ghazali. Syukur adalah menggunakan setiap nikmat untuk tujuan ia diciptakan. Sebaliknya, kufur nikmat adalah memakainya untuk sesuatu yang dibenci Pemberinya, atau membiarkannya sia-sia. Mata disyukuri dengan melihat yang baik dan menutup aib orang. Telinga disyukuri dengan mendengar nasihat. Harta disyukuri dengan mengalirkannya, bukan hanya menimbunnya.',
    ],
    spokenParagraphs: [
      'Kapan kita membutuhkan sabar? Banyak orang menjawab, ketika terkena musibah. Jawaban Imam Al-Ghazali jauh lebih luas. Kita membutuhkannya setiap saat, baik ketika keadaan sesuai keinginan maupun ketika bertentangan dengannya.',
      'Sabar ketika senang ternyata sangat berat. Saat sehat, berkuasa, dan berkecukupan, kita diuji: apakah kita tetap tahu batas? Apakah kita tidak tenggelam dalam kenikmatan? Sebagian sahabat berkata, kami diuji dengan kesulitan lalu kami sabar, dan kami diuji dengan kesenangan lalu kami tidak sanggup bersabar. Orang yang lapar dan tidak ada makanan di hadapannya lebih mudah menahan diri daripada orang yang lapar di depan hidangan lezat.',
      'Adapun yang bertentangan dengan keinginan, yang pertama adalah ash-shabru alath thaah, sabar dalam ketaatan. Sabar ini diperlukan pada tiga waktu. Sebelum beramal, untuk meluruskan niat. Ketika beramal, agar tidak lalai dan tidak malas menyempurnakannya. Sesudah beramal, agar tidak memamerkannya dan tidak kagum pada diri sendiri. Betapa banyak amal yang selamat saat dikerjakan, lalu rusak saat diceritakan.',
      'الصَّبْرُ عَلَى الطَّاعَةِ',
      'Yang kedua, ash-shabru anil mashiyah, sabar menjauhi maksiat. Yang paling berat adalah maksiat yang mudah dan sudah menjadi kebiasaan. Lihatlah lisan. Untuk bergunjing, tidak perlu biaya dan tidak perlu tenaga. Cukup satu kalimat. Hari ini, cukup satu sentuhan jari untuk meneruskan kabar yang menjatuhkan orang lain. Di situlah sabar diuji.',
      'الصَّبْرُ عَنِ الْمَعْصِيَةِ',
      'Yang ketiga, ash-shabru alal mushibah, sabar menghadapi musibah: kehilangan orang tercinta, sakit, rugi, atau disakiti. Nabi bersabda, innamash shabru indash shadmatil ula. Sesungguhnya sabar itu pada benturan yang pertama.',
      'إِنَّمَا الصَّبْرُ عِنْدَ الصَّدْمَةِ الْأُولَى',
      'Apakah sabar berarti tidak boleh menangis? Tidak. Ketika putra beliau, Ibrahim, wafat, air mata Nabi mengalir. Beliau bersabda bahwa mata menangis dan hati bersedih, tetapi kami tidak mengucapkan kecuali yang diridhai Tuhan kami.',
      'إِنَّ الْعَيْنَ تَدْمَعُ، وَالْقَلْبَ يَحْزَنُ، وَلَا نَقُولُ إِلَّا مَا يَرْضَى رَبُّنَا',
      'Maka jika Anda sedang berduka, menangislah. Kesedihan bukan lawan dari sabar. Yang perlu dijaga adalah agar hati tidak memusuhi ketetapan Allah. Dan mencari pertolongan, berobat, atau bercerita kepada orang yang bisa membantu, sama sekali tidak membatalkan kesabaran.',
      'Ada pula bentuk sabar yang sangat halus, yaitu sabar ketika disakiti oleh sesama. Kita mampu membalas, lisan kita sudah siap, tetapi kita memilih menahannya. Allah berfirman dalam surah Asy-Syura, wa laman shabara wa ghafara inna dzalika lamin azmil umur. Siapa yang bersabar dan memaafkan, sungguh itu termasuk perkara yang mulia. Memaafkan bukan berarti membiarkan diri terus dizalimi. Kita boleh menjaga diri dan mencari keadilan, tanpa membiarkan dendam menguasai hati.',
      'وَلَمَنْ صَبَرَ وَغَفَرَ إِنَّ ذَٰلِكَ لَمِنْ عَزْمِ الْأُمُورِ',
      'Lalu bagaimana agar kita mampu bersabar? Imam Al-Ghazali berbicara seperti seorang tabib. Karena sabar adalah pertarungan, obatnya ada dua: melemahkan lawan dan menguatkan pembela.',
      'Melemahkan dorongan hawa nafsu dilakukan dengan mengurangi bahan bakarnya, misalnya dengan puasa, menjauhi pemicunya, dan mencukupkan diri dengan yang halal. Orang yang ingin menjaga pandangan tidak cukup hanya bertekad. Ia juga harus menjauhi tempat dan tontonan yang memancing.',
      'Menguatkan dorongan agama dilakukan dengan merenungkan besarnya pahala sabar dan singkatnya penderitaan dibandingkan balasan yang kekal. Juga dengan latihan bertahap, seperti orang yang belajar bergulat. Ia mulai dari lawan yang ringan, lalu yang lebih berat, sampai tubuhnya kuat. Mulailah dari menahan satu keinginan kecil hari ini.',
      'Sekarang kita menyeberang ke separuh yang kedua: asy-syukr.',
      'Allah berfirman dalam surah Ibrahim, lain syakartum la azidannakum, wa lain kafartum inna adzabi lasyadid. Jika kamu bersyukur, niscaya Aku tambahkan nikmat kepadamu. Tetapi jika kamu mengingkarinya, sungguh azab-Ku sangat berat.',
      'لَئِنْ شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِنْ كَفَرْتُمْ إِنَّ عَذَابِي لَشَدِيدٌ',
      'Tetapi Allah juga mengingatkan dalam surah Saba, wa qalilun min ibadiyasy syakur. Sedikit sekali dari hamba-hamba-Ku yang bersyukur.',
      'وَقَلِيلٌ مِنْ عِبَادِيَ الشَّكُورُ',
      'Seperti sabar, syukur juga tersusun dari ilmu, keadaan hati, dan amal.',
      'Ilmu, yaitu menyadari bahwa nikmat itu berasal dari Al-Munim, Sang Pemberi nikmat. Orang yang mengantar rezeki kepada kita tetap patut kita hargai, tetapi ia hanyalah perantara. Ibarat seorang raja yang mengirim hadiah, kita tidak pantas hanya berterima kasih kepada pena yang menulis surat perintahnya.',
      'الْمُنْعِمُ',
      'Keadaan hati, yaitu al-farah, kegembiraan kepada Sang Pemberi, disertai kerendahan hati. Imam Al-Ghazali memberi perumpamaan. Seorang raja yang hendak bepergian menghadiahkan seekor kuda kepada seseorang. Orang pertama gembira karena mendapat kuda. Orang kedua gembira karena hadiah itu tanda perhatian raja. Orang ketiga gembira karena dengan kuda itu ia bisa berangkat melayani dan mendekat kepada raja. Syukur yang paling sempurna adalah yang ketiga.',
      'الْفَرَحُ بِالْمُنْعِمِ',
      'Kita termasuk yang mana? Ketika gaji datang, apakah hati hanya melihat angkanya, atau juga melihat siapa yang memberi dan untuk apa ia diberikan?',
      'Amal, yaitu syukur dengan hati, dengan niat baik kepada sesama; dengan lisan, melalui pujian, alhamdulillah; dan dengan anggota badan, menggunakan nikmat untuk taat.',
      'الْحَمْدُ لِلَّهِ',
      'Di sinilah kita sampai pada inti ajaran Imam Al-Ghazali. Syukur adalah menggunakan setiap nikmat untuk tujuan ia diciptakan. Sebaliknya, kufur nikmat adalah memakainya untuk sesuatu yang dibenci Pemberinya, atau membiarkannya sia-sia. Mata disyukuri dengan melihat yang baik dan menutup aib orang. Telinga disyukuri dengan mendengar nasihat. Harta disyukuri dengan mengalirkannya, bukan hanya menimbunnya.',
    ],
  },
  {
    id: 3,
    numberLabel: '03',
    title: 'Nikmat Berlapis, Teladan Nabi, dan Penutup',
    displayParagraphs: [
      'Betapa banyak nikmat yang tidak kita sadari. Allah berfirman, wa in tauddu nimatallahi la tuhshuha. Jika kamu menghitung nikmat Allah, kamu tidak akan mampu menghitungnya.',
      'وَإِنْ تَعُدُّوا نِعْمَتَ اللَّهِ لَا تُحْصُوهَا',
      'Imam Al-Ghazali mengajak kita merenungkan sepotong roti. Sebelum sampai di tangan, ada tanah yang menumbuhkan, air yang turun dari langit, matahari dan angin, petani yang menanam, orang yang membuat alatnya, yang menggiling, yang mengangkut, yang memasak. Lalu ada pula tangan yang mengambil, gigi yang mengunyah, dan lambung yang mencerna tanpa kita perintah. Sepotong roti ternyata dipikul oleh pekerjaan yang tak terhitung.',
      'Imam Al-Ghazali mengajak kita memandang nikmat secara berlapis. Nikmat yang paling tinggi adalah kebahagiaan akhirat, as-saadah al-ukhrawiyyah, karena ia tidak akan berakhir. Di bawahnya ada keutamaan jiwa: ilmu, kemampuan menjaga diri, keberanian, dan keadilan. Lalu nikmat badan: kesehatan, kekuatan, dan umur. Kemudian nikmat di sekitar kita: harta, keluarga, dan kehormatan. Dan yang menghubungkan semuanya adalah hidayah serta taufik dari Allah. Tanpa bimbingan-Nya, harta bisa menjadi beban, dan kepandaian bisa menjadi jalan kesombongan.',
      'السَّعَادَةُ الْأُخْرَوِيَّةُ • الْهِدَايَةُ • التَّوْفِيقُ',
      'Sekarang perhatikan napas Anda. Tarik perlahan, lalu hembuskan. Kita tidak membayarnya, tidak memintanya setiap kali, bahkan terus bernapas ketika tertidur. Berapa ribu kali hal itu terjadi hari ini? Dan berapa kali kita mengingat siapa yang menjaganya?',
      'Mengapa kita sering lalai? Karena nikmat yang merata dan terus-menerus tidak lagi terasa sebagai nikmat. Udara tidak kita syukuri sampai napas terasa sesak. Kesehatan baru terasa berharga ketika sakit.',
      'Ada kisah yang dibawakan Imam Al-Ghazali tentang seseorang yang mengeluhkan kemiskinannya. Lalu ia ditanya, maukah engkau kehilangan penglihatanmu dengan imbalan sepuluh ribu dirham? Ia menjawab tidak. Bagaimana dengan pendengaran, tangan, kaki, atau akal? Semuanya ia tolak. Maka dikatakan kepadanya, tidakkah engkau malu mengeluhkan Tuhanmu, padahal Dia telah memberimu harta yang begitu besar?',
      'Cara melatih syukur diajarkan Nabi: unzhuru ila man asfala minkum, wa la tanzhuru ila man huwa fauqakum. Lihatlah orang yang berada di bawah kalian, dan jangan memandang yang di atas kalian, dalam urusan dunia. Adapun dalam urusan agama, pandanglah mereka yang lebih baik agar kita terdorong mengejarnya. Hari ini, layar kecil di tangan kita sering membalik nasihat itu. Kita melihat kemewahan orang di atas kita tanpa henti, lalu merasa hidup sendiri kekurangan.',
      'انْظُرُوا إِلَىٰ مَنْ أَسْفَلَ مِنْكُمْ، وَلَا تَنْظُرُوا إِلَىٰ مَنْ هُوَ فَوْقَكُمْ',
      'Lalu bagaimana dengan musibah? Mungkinkah disyukuri? Imam Al-Ghazali menjelaskan bahwa di balik setiap kesulitan masih ada hal yang patut disyukuri. Musibah itu bisa saja lebih berat. Ia menimpa dunia kita, bukan agama kita. Ia bisa menghapus dosa. Dan pahalanya disimpan untuk kita. Ini bukan ajakan untuk mencari penderitaan. Kita tetap memohon keselamatan, al-afiyah. Ini adalah cara agar hati tidak tenggelam ketika penderitaan datang.',
      'الْعَافِيَةُ',
      'Manakah yang lebih utama, orang yang sabar atau orang yang bersyukur? Para ulama berbeda pendapat. Imam Al-Ghazali menunjukkan bahwa keduanya tidak bisa dipisahkan, dan keutamaannya bergantung pada keadaan. Orang yang bersyukur perlu sabar untuk menahan diri dari menyalahgunakan nikmat. Orang yang sabar, ketika menyadari bahwa kekuatan untuk bersabar adalah karunia, akan bersyukur. Nabi pun bersabda bahwa orang yang makan lalu bersyukur kedudukannya seperti orang berpuasa yang sabar.',
      'الطَّاعِمُ الشَّاكِرُ بِمَنْزِلَةِ الصَّائِمِ الصَّابِرِ',
      'Bayangkan dua orang tetangga. Yang pertama hidup berkecukupan. Ia bersyukur dengan membuka pintu rumahnya, membantu yang kesulitan, dan tidak merendahkan siapa pun. Yang kedua hidup dalam keterbatasan. Ia tetap bekerja dengan jujur, tidak mengambil yang bukan haknya, dan tidak memusuhi takdirnya. Kita tidak tahu siapa yang lebih tinggi di sisi Allah. Yang satu diuji dengan memberi, yang lain diuji dengan menahan diri. Keduanya memiliki jalan menuju Tuhan yang sama.',
      'Dalam hidup kita sendiri, kedua peran itu sering bergantian. Bahkan dalam satu hari, kita bisa lapang dalam urusan harta, tetapi sempit dalam urusan kesehatan. Maka orang beriman membawa dua bekal sekaligus, dan tahu kapan masing-masing dibutuhkan.',
      'Teladan keduanya adalah Rasulullah. Beliau paling sabar ketika disakiti. Dan beliau pula yang salat malam hingga kakinya bengkak. Ketika ditanya mengapa bersungguh-sungguh padahal telah diampuni, beliau menjawab, afala akunu abdan syakura. Tidakkah pantas aku menjadi hamba yang banyak bersyukur?',
      'أَفَلَا أَكُونُ عَبْدًا شَكُورًا',
      'Allah memberi contoh pada diri Nabi Ayyub alaihis salam. Beliau diuji dengan penyakit dan kehilangan, lalu Allah memujinya dalam surah Shad, inna wajadnahu shabiran, nimal abd, innahu awwab. Sungguh Kami dapati dia seorang yang sabar. Dialah sebaik-baik hamba. Sungguh dia sangat taat kepada Tuhannya.',
      'إِنَّا وَجَدْنَاهُ صَابِرًا ۚ نِعْمَ الْعَبْدُ ۖ إِنَّهُ أَوَّابٌ',
      'Perhatikan, kesabaran Ayyub tidak membuatnya berhenti berdoa. Beliau mengadukan keadaannya kepada Allah dengan penuh adab, anni massaniyadh dhurru wa anta arhamur rahimin. Sungguh aku telah ditimpa penderitaan, dan Engkau Yang Maha Penyayang di antara semua yang penyayang. Mengadu kepada Allah bukanlah tanda lemahnya sabar. Ia justru tanda bahwa kita tahu ke mana harus pulang.',
      'أَنِّي مَسَّنِيَ الضُّرُّ وَأَنْتَ أَرْحَمُ الرَّاحِمِينَ',
      'Barangkali malam ini ada beban yang belum bisa Anda ceritakan kepada siapa pun. Ceritakanlah kepada-Nya, dengan bahasa Anda sendiri. Tidak perlu kalimat yang indah. Lalu, setelah itu, carilah satu hal yang masih bisa disyukuri, sekecil apa pun. Mungkin atap yang melindungi. Mungkin seseorang yang masih menunggu Anda pulang. Mungkin sekadar kesempatan untuk memulai lagi besok pagi. Di titik itulah sabar dan syukur bertemu dalam satu hati.',
      'Sebelum kita berpisah, bawalah tiga amalan. Pertama, ketika sesuatu mengguncang, tahan lisan pada benturan pertama, lalu ucapkan inna lillahi wa inna ilaihi rajiun. Kedua, setiap malam, sebutkan tiga nikmat hari itu, terutama yang biasanya terlewat. Ketiga, pilih satu nikmat, lalu gunakan esok hari untuk menolong orang lain.',
      'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ',
      'Jika hari ini terasa berat, ingatlah firman Allah, fa inna maal usri yusra. Sesungguhnya bersama kesulitan ada kemudahan.',
      'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
      'Dan jika hari ini terasa lapang, jangan lupa dari mana kelapangan itu datang.',
      'Marilah kita tutup dengan doa yang diajarkan Nabi kepada Muadz bin Jabal. Allahumma ainni ala dzikrika wa syukrika wa husni ibadatik. Ya Allah, tolonglah aku untuk mengingat-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan baik.',
      'اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
      'Aamiin ya rabbal alamin.',
      'Wallahu alam bish shawab.',
      'وَاللَّهُ أَعْلَمُ بِالصَّوَابِ',
    ],
    spokenParagraphs: [
      'Betapa banyak nikmat yang tidak kita sadari. Allah berfirman, wa in tauddu nimatallahi la tuhshuha. Jika kamu menghitung nikmat Allah, kamu tidak akan mampu menghitungnya.',
      'وَإِنْ تَعُدُّوا نِعْمَتَ اللَّهِ لَا تُحْصُوهَا',
      'Imam Al-Ghazali mengajak kita merenungkan sepotong roti. Sebelum sampai di tangan, ada tanah yang menumbuhkan, air yang turun dari langit, matahari dan angin, petani yang menanam, orang yang membuat alatnya, yang menggiling, yang mengangkut, yang memasak. Lalu ada pula tangan yang mengambil, gigi yang mengunyah, dan lambung yang mencerna tanpa kita perintah. Sepotong roti ternyata dipikul oleh pekerjaan yang tak terhitung.',
      'Imam Al-Ghazali mengajak kita memandang nikmat secara berlapis. Nikmat yang paling tinggi adalah kebahagiaan akhirat, as-saadah al-ukhrawiyyah, karena ia tidak akan berakhir. Di bawahnya ada keutamaan jiwa: ilmu, kemampuan menjaga diri, keberanian, dan keadilan. Lalu nikmat badan: kesehatan, kekuatan, dan umur. Kemudian nikmat di sekitar kita: harta, keluarga, dan kehormatan. Dan yang menghubungkan semuanya adalah hidayah serta taufik dari Allah. Tanpa bimbingan-Nya, harta bisa menjadi beban, dan kepandaian bisa menjadi jalan kesombongan.',
      'السَّعَادَةُ الْأُخْرَوِيَّةُ، الْهِدَايَةُ، التَّوْفِيقُ',
      'Sekarang perhatikan napas Anda. Tarik perlahan, lalu hembuskan. Kita tidak membayarnya, tidak memintanya setiap kali, bahkan terus bernapas ketika tertidur. Berapa ribu kali hal itu terjadi hari ini? Dan berapa kali kita mengingat siapa yang menjaganya?',
      'Mengapa kita sering lalai? Karena nikmat yang merata dan terus-menerus tidak lagi terasa sebagai nikmat. Udara tidak kita syukuri sampai napas terasa sesak. Kesehatan baru terasa berharga ketika sakit.',
      'Ada kisah yang dibawakan Imam Al-Ghazali tentang seseorang yang mengeluhkan kemiskinannya. Lalu ia ditanya, maukah engkau kehilangan penglihatanmu dengan imbalan sepuluh ribu dirham? Ia menjawab tidak. Bagaimana dengan pendengaran, tangan, kaki, atau akal? Semuanya ia tolak. Maka dikatakan kepadanya, tidakkah engkau malu mengeluhkan Tuhanmu, padahal Dia telah memberimu harta yang begitu besar?',
      'Cara melatih syukur diajarkan Nabi: unzhuru ila man asfala minkum, wa la tanzhuru ila man huwa fauqakum. Lihatlah orang yang berada di bawah kalian, dan jangan memandang yang di atas kalian, dalam urusan dunia. Adapun dalam urusan agama, pandanglah mereka yang lebih baik agar kita terdorong mengejarnya. Hari ini, layar kecil di tangan kita sering membalik nasihat itu. Kita melihat kemewahan orang di atas kita tanpa henti, lalu merasa hidup sendiri kekurangan.',
      'انْظُرُوا إِلَىٰ مَنْ أَسْفَلَ مِنْكُمْ، وَلَا تَنْظُرُوا إِلَىٰ مَنْ هُوَ فَوْقَكُمْ',
      'Lalu bagaimana dengan musibah? Mungkinkah disyukuri? Imam Al-Ghazali menjelaskan bahwa di balik setiap kesulitan masih ada hal yang patut disyukuri. Musibah itu bisa saja lebih berat. Ia menimpa dunia kita, bukan agama kita. Ia bisa menghapus dosa. Dan pahalanya disimpan untuk kita. Ini bukan ajakan untuk mencari penderitaan. Kita tetap memohon keselamatan, al-afiyah. Ini adalah cara agar hati tidak tenggelam ketika penderitaan datang.',
      'الْعَافِيَةُ',
      'Manakah yang lebih utama, orang yang sabar atau orang yang bersyukur? Para ulama berbeda pendapat. Imam Al-Ghazali menunjukkan bahwa keduanya tidak bisa dipisahkan, dan keutamaannya bergantung pada keadaan. Orang yang bersyukur perlu sabar untuk menahan diri dari menyalahgunakan nikmat. Orang yang sabar, ketika menyadari bahwa kekuatan untuk bersabar adalah karunia, akan bersyukur. Nabi pun bersabda bahwa orang yang makan lalu bersyukur kedudukannya seperti orang berpuasa yang sabar.',
      'الطَّاعِمُ الشَّاكِرُ بِمَنْزِلَةِ الصَّائِمِ الصَّابِرِ',
      'Bayangkan dua orang tetangga. Yang pertama hidup berkecukupan. Ia bersyukur dengan membuka pintu rumahnya, membantu yang kesulitan, dan tidak merendahkan siapa pun. Yang kedua hidup dalam keterbatasan. Ia tetap bekerja dengan jujur, tidak mengambil yang bukan haknya, dan tidak memusuhi takdirnya. Kita tidak tahu siapa yang lebih tinggi di sisi Allah. Yang satu diuji dengan memberi, yang lain diuji dengan menahan diri. Keduanya memiliki jalan menuju Tuhan yang sama.',
      'Dalam hidup kita sendiri, kedua peran itu sering bergantian. Bahkan dalam satu hari, kita bisa lapang dalam urusan harta, tetapi sempit dalam urusan kesehatan. Maka orang beriman membawa dua bekal sekaligus, dan tahu kapan masing-masing dibutuhkan.',
      'Teladan keduanya adalah Rasulullah. Beliau paling sabar ketika disakiti. Dan beliau pula yang salat malam hingga kakinya bengkak. Ketika ditanya mengapa bersungguh-sungguh padahal telah diampuni, beliau menjawab, afala akunu abdan syakura. Tidakkah pantas aku menjadi hamba yang banyak bersyukur?',
      'أَفَلَا أَكُونُ عَبْدًا شَكُورًا',
      'Allah memberi contoh pada diri Nabi Ayyub alaihis salam. Beliau diuji dengan penyakit dan kehilangan, lalu Allah memujinya dalam surah Shad, inna wajadnahu shabiran, nimal abd, innahu awwab. Sungguh Kami dapati dia seorang yang sabar. Dialah sebaik-baik hamba. Sungguh dia sangat taat kepada Tuhannya.',
      'إِنَّا وَجَدْنَاهُ صَابِرًا ۚ نِعْمَ الْعَبْدُ ۖ إِنَّهُ أَوَّابٌ',
      'Perhatikan, kesabaran Ayyub tidak membuatnya berhenti berdoa. Beliau mengadukan keadaannya kepada Allah dengan penuh adab, anni massaniyadh dhurru wa anta arhamur rahimin. Sungguh aku telah ditimpa penderitaan, dan Engkau Yang Maha Penyayang di antara semua yang penyayang. Mengadu kepada Allah bukanlah tanda lemahnya sabar. Ia justru tanda bahwa kita tahu ke mana harus pulang.',
      'أَنِّي مَسَّنِيَ الضُّرُّ وَأَنْتَ أَرْحَمُ الرَّاحِمِينَ',
      'Barangkali malam ini ada beban yang belum bisa Anda ceritakan kepada siapa pun. Ceritakanlah kepada-Nya, dengan bahasa Anda sendiri. Tidak perlu kalimat yang indah. Lalu, setelah itu, carilah satu hal yang masih bisa disyukuri, sekecil apa pun. Mungkin atap yang melindungi. Mungkin seseorang yang masih menunggu Anda pulang. Mungkin sekadar kesempatan untuk memulai lagi besok pagi. Di titik itulah sabar dan syukur bertemu dalam satu hati.',
      'Sebelum kita berpisah, bawalah tiga amalan. Pertama, ketika sesuatu mengguncang, tahan lisan pada benturan pertama, lalu ucapkan inna lillahi wa inna ilaihi rajiun. Kedua, setiap malam, sebutkan tiga nikmat hari itu, terutama yang biasanya terlewat. Ketiga, pilih satu nikmat, lalu gunakan esok hari untuk menolong orang lain.',
      'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ',
      'Jika hari ini terasa berat, ingatlah firman Allah, fa inna maal usri yusra. Sesungguhnya bersama kesulitan ada kemudahan.',
      'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا',
      'Dan jika hari ini terasa lapang, jangan lupa dari mana kelapangan itu datang.',
      'Marilah kita tutup dengan doa yang diajarkan Nabi kepada Muadz bin Jabal. Allahumma ainni ala dzikrika wa syukrika wa husni ibadatik. Ya Allah, tolonglah aku untuk mengingat-Mu, bersyukur kepada-Mu, dan beribadah kepada-Mu dengan baik.',
      'اللَّهُمَّ أَعِنِّي عَلَىٰ ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ',
      'Aamiin ya rabbal alamin.',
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

function cachePathFor(text: string): string {
  const hash = crypto
    .createHash('sha1')
    .update(`${MODEL}:${VOICE}:${text}`)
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
        `  [OK] ${label} (${(pcm.length / BYTES_PER_SEC).toFixed(2)}s, ${text.length} chars)`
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
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) ===`
    );
    const pcm = await synthesizeText(spokenText, `Jilid8_Part${part.numberLabel}`);

    const wavPath = path.join(CACHE_DIR, `j8_part_${part.numberLabel}.wav`);
    const mp3Name = `jilid-8-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'jilid_8_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'jilid-8-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== JILID 8 MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  const tsOutPath = path.resolve(process.cwd(), 'src/data/jilid8EmbeddedData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';

export const JILID_8_SOURCE_PDF_PATH = '${SOURCE_PDF_PATH_J8}';
export const JILID_8_MASTER_MP3_URL = '/assets/audio/jilid-8-lengkap.mp3';
export const JILID_8_MASTER_DURATION_SEC = ${masterDurSec};
export const JILID_8_MASTER_SIZE_BYTES = ${masterStat.size};

export const JILID_8_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const JILID_8_EMBEDDED_VOLUME: VolumeRecord = {
  id: 8,
  category: 'volume',
  topicTag: null,
  hasArabic: true,
  title: 'Sabar dan Syukur',
  subtitle: 'Ringkasan Ihya’ ‘Ulumiddin Jilid 8 karya Imam al-Ghazali',
  pdfName: '8_Sabar_dan_Syukur.pdf',
  pdfUrl: JILID_8_SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 7,
  embeddedMasterMp3Url: JILID_8_MASTER_MP3_URL,
  embeddedMasterDurationSec: JILID_8_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: JILID_8_MASTER_SIZE_BYTES,
  chapters: JILID_8_EMBEDDED_CHAPTERS,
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
