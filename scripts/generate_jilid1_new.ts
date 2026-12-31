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
  'Berbahasa Indonesia baku dan fasih. Penutur pria dewasa berusia 40 sampai 50 tahun dengan warna suara bariton rendah yang hangat, tenang, berwibawa, bijaksana, dan penuh penghayatan untuk pembacaan materi keislaman. Apabila menemukan tulisan huruf Arab (ayat Al-Qur’an, hadits, atau doa), bacakan secara langsung dalam bahasa Arab yang fasih sesuai makharijul huruf, panjang pendek mad, dan tajwid/tartil yang tenang, khidmat, dan jelas—jangan mengeja huruf per huruf dan jangan menerjemahkan sendiri jika tidak tertulis. Beri jeda sejenak sebelum dan sesudah ayat atau hadits, beri jeda sekitar 550 ms di setiap paragraf baru untuk ruang bernapas dan perenungan, lalu lanjutkan dengan intonasi Indonesia yang teduh dan menyentuh hati.';

const SAMPLE_RATE = 24000;
const CHANNELS = 1;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SEC = SAMPLE_RATE * CHANNELS * (BITS_PER_SAMPLE / 8);
const INTER_PART_PAUSE_MS = 900;
const MIN_REQUEST_INTERVAL_MS = 22000;

const CACHE_DIR = '/tmp/jilid1_new_cache';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/audio');
const SOURCE_PDF_PATH_J1 =
  '/assets/aistudio/Bab_1_Ilmu_dan_Keyakinan_d1171150.pdf';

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
    title: 'Pembuka, Keutamaan Ilmu, Bahaya Debat, dan Adab Murid',
    displayParagraphs: [
      'Ilmu dan Keyakinan',
      'Ringkasan Iḥyā’ ‘Ulumiddin Jilid 1 karya Imam al-Ghazali.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Coba kita jujur sejenak. Berapa lama sudah kita belajar? Bertahun-tahun di sekolah, mungkin di pesantren atau kampus, ditambah ribuan ceramah dan bacaan. Lalu, apa yang berubah dalam diri kita? Apakah kita menjadi lebih takut kepada Allah, lebih rendah hati, lebih lembut kepada sesama? Atau sekadar lebih pandai berbicara dan lebih lihai berdebat?',
      'Kegelisahan semacam inilah yang dijawab oleh Imam al-Ghazali dalam Iḥyā’ ‘Ulumiddin, yang berarti “Menghidupkan Kembali Ilmu-Ilmu Agama”. Judulnya sudah menyiratkan pesan yang kuat: ilmu agama bisa saja ramai dipelajari, tetapi kehilangan ruhnya. Jilid pertama membahas dua hal mendasar, yaitu ilmu dan keyakinan.',
      'Mengenal sang penulis',
      'Imam Abu Hamid Muhammad al-Ghazali lahir di Thus, wilayah Persia, sekitar tahun 450 Hijriah. Ayahnya hidup sederhana dan sangat mencintai majelis ulama. Ia berdoa agar dikaruniai anak yang memahami agama. Sebelum wafat, ia menitipkan Abu Hamid dan adiknya, Ahmad, kepada seorang sahabat yang ahli fikih dan tasawuf agar keduanya dididik.',
      'Imam Al-Ghazali menuntut ilmu dari Thus ke Jurjan, lalu ke Naisabur. Di sana ia berguru kepada Imam al-Haramain al-Juwaini dan tampak sebagai murid yang sangat cerdas. Kelak ia digelari Hujjatul Islam. Maka ketika ia mengkritik para penuntut ilmu dan ulama, kritik itu datang dari orang dalam, yang mengenal betul dunia keilmuan beserta godaannya.',
      '3. Keutamaan ilmu (2:40–4:40)',
      'Imam Al-Ghazali membuka pembahasannya dengan kemuliaan ilmu, belajar, dan mengajar. Ia mengajukan dalil dari Al-Qur’an, hadis, perkataan para ulama, dan akal.',
      'Dalam surah Ali ‘Imran ayat 18, Allah menyebut kesaksian diri-Nya, lalu para malaikat, lalu orang-orang berilmu. Perhatikan urutannya. Orang berilmu disandingkan dalam kesaksian yang paling agung, yaitu kesaksian tauhid. Dalam surah Al-Mujadilah ayat 11, Allah meninggikan derajat orang beriman dan orang yang diberi ilmu. Dalam surah Fathir ayat 28, disebutkan bahwa yang takut kepada Allah di antara hamba-Nya adalah para ulama.',
      'Ayat terakhir ini memberi ukuran penting. Ciri ilmu bukan banyaknya hafalan, melainkan tumbuhnya rasa takut dan hormat kepada Allah.',
      'Ilmu juga menjadi syarat ibadah. Orang yang tekun beramal tanpa tahu caranya bisa keliru tanpa menyadarinya. Adapun mengajar adalah tingkatan yang lebih tinggi lagi, karena manfaatnya mengalir kepada orang lain. Seorang yang belajar, mengamalkan, lalu mengajarkan telah menempatkan ilmunya pada kedudukan terbaik.',
      'Ada satu perumpamaan Nabi yang indah. Petunjuk dan ilmu yang beliau bawa laksana hujan lebat yang turun ke bumi. Sebagian tanah menyerapnya lalu menumbuhkan tanaman. Sebagian menampung airnya sehingga orang lain bisa minum. Sebagian lagi tandus, tidak menahan air dan tidak pula menumbuhkan apa-apa.',
      'Hujannya sama, tanahnya yang berbeda. Maka pertanyaannya bukan hanya seberapa sering kita menghadiri majelis ilmu, tetapi tanah seperti apa hati kita. Apakah ia menumbuhkan amal, setidaknya menyalurkan kebaikan kepada orang lain, atau membiarkan semuanya lewat begitu saja?',
      'Ilmu yang wajib dipelajari',
      'Nabi bersabda bahwa menuntut ilmu wajib bagi setiap Muslim. Tetapi ilmu yang mana? Al-Ghazali menceritakan bahwa para ulama berbeda pendapat. Ahli kalam menunjuk ilmu kalam, ahli fikih menunjuk fikih, ahli tafsir dan hadis menunjuk Al-Qur’an dan Sunnah, sementara kaum sufi menunjuk tasawuf. Masing-masing cenderung mengunggulkan bidangnya.',
      'Imam Al-Ghazali menjawab secara praktis. Ilmu fardhu ‘ain berkaitan dengan tiga hal: apa yang harus diyakini, apa yang harus dikerjakan, dan apa yang harus ditinggalkan. Kewajiban itu datang bertahap, sesuai keadaan seseorang. Saat waktu shalat tiba, ia wajib tahu cara bersuci dan shalat. Saat berhadapan dengan urusan yang rawan haram, ia wajib tahu batasnya.',
      'Selain itu ada ilmu fardhu kifayah, yang cukup dikuasai sebagian orang, tetapi harus ada demi kepentingan bersama. Termasuk di dalamnya ilmu-ilmu syariat beserta penunjangnya, seperti bahasa Arab, dan ilmu dunia yang dibutuhkan masyarakat, seperti kedokteran. Pelajaran bagi kita: dahulukan yang paling kita butuhkan untuk menjalankan kewajiban, baru melebar ke yang lain.',
      'Ambil contoh orang yang baru balig atau baru masuk Islam. Yang pertama ia perlukan adalah dua kalimat syahadat dan meyakininya dengan mantap. Ia belum dituntut menguasai perdebatan dalil yang rumit. Setelah itu kewajiban belajarnya bertambah seiring datangnya kewajiban amal. Seorang pedagang perlu memahami mana transaksi yang halal. Orang yang hendak berpuasa perlu tahu apa yang membatalkannya. Belajar menurut Imam al-Ghazali sangat membumi: dimulai dari persoalan yang benar-benar kita hadapi.',
      'Ketika ilmu menjadi tercela',
      'Bisakah ilmu menjadi tercela? Menurut Imam al-Ghazali, bisa, bila ia membawa mudarat bagi orang lain, seperti sihir; merugikan pemiliknya sendiri; atau ditekuni tanpa manfaat hingga menjerumuskan. Ada hal-hal yang tidak perlu kita selami, dan Nabi pun memohon perlindungan dari ilmu yang tidak bermanfaat.',
      'Lalu Imam al-Ghazali menyoroti sesuatu yang sangat halus: istilah mulia yang bergeser maknanya. Ada lima.',
      'Pertama, fikih. Dahulu mencakup pemahaman jalan akhirat dan penyakit hati, kemudian menyempit menjadi rincian hukum. Kedua, ilmu. Dahulu merujuk pada pengenalan akan Allah dan tanda-tanda-Nya, kemudian sering dipakai untuk kepiawaian berdebat. Ketiga, tauhid. Semestinya membuahkan tawakal dan ridha, tetapi bergeser menjadi teknik beradu argumen. Keempat, tadzkir, yaitu peringatan yang mengingatkan manusia kepada Allah, yang maknanya juga menyimpang. Kelima, hikmah. Al-Qur’an memujinya sebagai kebaikan yang banyak, tetapi sebutan itu lalu dilekatkan bahkan kepada peramal.',
      'Intinya, jangan terpikat oleh label. Periksa isinya: apakah ia mendekatkan kita kepada Allah?',
      'Bahaya debat',
      'Imam Al-Ghazali menelusuri mengapa orang gemar memperdebatkan masalah khilafiyah. Para khalifah pertama memahami agama secara mendalam. Sesudah mereka, para penguasa membutuhkan bantuan ahli fikih. Sebagian ulama menjauh, sebagian lain mendekat, dan perdebatan pun menjadi jalan untuk menonjol.',
      'Debat tidak dilarang mutlak, tetapi ia memberi delapan syarat. Di antaranya, jangan sibuk berdebat jika kewajiban pribadi belum tertunaikan. Jangan mendahulukannya di atas kewajiban bersama yang lebih penting. Dan carilah kebenaran, bukan kemenangan.',
      'Tanpa syarat itu, debat melahirkan penyakit hati: dengki, dendam, menggunjing, merasa diri suci, mencari-cari kelemahan lawan, pamer, hingga tipu daya. Ini terasa sangat dekat dengan kita di zaman kolom komentar. Sebelum membalas, tanyakan: kalau kebenaran ternyata ada pada dia, apakah saya siap menerimanya?',
      'Lihatlah bagaimana satu penyakit menarik penyakit lain. Orang yang ingin menang mulai tidak senang jika lawannya benar. Dari rasa tidak senang tumbuh dendam. Dari dendam lahir gunjingan, yang oleh Al-Qur’an diibaratkan memakan daging saudara sendiri yang sudah mati. Lalu ia sibuk mengintai kekeliruan orang, sambil merasa dirinya paling bersih. Semua itu bisa terjadi sementara lisannya terus mengutip dalil. Inilah bahayanya: dosa yang tersembunyi di balik kegiatan yang tampak mulia.',
      'Adab murid',
      'Imam Al-Ghazali menyebut sepuluh adab bagi murid. Kita ambil yang paling menonjol.',
      'Pertama, bersihkan jiwa dari akhlak tercela. Ilmu adalah amalan hati, sebagaimana shalat memerlukan kesucian. Marah, dengki, dan sombong mengotori wadah ilmu. Kedua, kurangi keterikatan pada urusan dunia agar hati bisa terfokus. Ketiga, rendah hati di hadapan guru. Ilmu tidak singgah pada orang yang merasa sudah tahu.',
      'Berikutnya, pemula jangan dulu tenggelam dalam perselisihan pendapat yang membingungkan. Pelajari yang terpenting lebih dahulu, karena umur tidak cukup untuk menguasai semuanya. Dan luruskan niat: ilmu dicari untuk memperindah batin dan mendekat kepada Allah, bukan untuk menumpuk harta atau memamerkan diri.',
      'Ada teladan yang menyentuh dari dua sahabat. Ibnu ‘Abbas, kerabat dekat Nabi, merendahkan diri untuk melayani Zaid bin Tsabit, karena demikianlah ia memuliakan ulama. Zaid pun meraih tangan Ibnu ‘Abbas dan menciumnya, sebagai penghormatan kepada keluarga Nabi. Keduanya berlomba memuliakan, bukan berlomba dimuliakan.',
      'Ilmu dan hikmah adalah milik orang beriman yang hilang. Di mana pun ia menemukannya, hendaknya ia mengambilnya dan berterima kasih kepada siapa pun yang membawakannya.',
    ],
    spokenParagraphs: [
      'Ilmu dan Keyakinan.',
      'Ringkasan Ihya’ ‘Ulumiddin Jilid 1 karya Imam al-Ghazali.',
      'Assalamu’alaikum warahmatullahi wabarakatuh.',
      'Coba kita jujur sejenak. Berapa lama sudah kita belajar? Bertahun-tahun di sekolah, mungkin di pesantren atau kampus, ditambah ribuan ceramah dan bacaan. Lalu, apa yang berubah dalam diri kita? Apakah kita menjadi lebih takut kepada Allah, lebih rendah hati, lebih lembut kepada sesama? Atau sekadar lebih pandai berbicara dan lebih lihai berdebat?',
      'Kegelisahan semacam inilah yang dijawab oleh Imam al-Ghazali dalam Ihya’ ‘Ulumiddin, yang berarti “Menghidupkan Kembali Ilmu-Ilmu Agama”. Judulnya sudah menyiratkan pesan yang kuat: ilmu agama bisa saja ramai dipelajari, tetapi kehilangan ruhnya. Jilid pertama membahas dua hal mendasar, yaitu ilmu dan keyakinan.',
      'Mengenal sang penulis.',
      'Imam Abu Hamid Muhammad al-Ghazali lahir di Thus, wilayah Persia, sekitar tahun 450 Hijriah. Ayahnya hidup sederhana dan sangat mencintai majelis ulama. Ia berdoa agar dikaruniai anak yang memahami agama. Sebelum wafat, ia menitipkan Abu Hamid dan adiknya, Ahmad, kepada seorang sahabat yang ahli fikih dan tasawuf agar keduanya dididik.',
      'Imam Al-Ghazali menuntut ilmu dari Thus ke Jurjan, lalu ke Naisabur. Di sana ia berguru kepada Imam al-Haramain al-Juwaini dan tampak sebagai murid yang sangat cerdas. Kelak ia digelari Hujjatul Islam. Maka ketika ia mengkritik para penuntut ilmu dan ulama, kritik itu datang dari orang dalam, yang mengenal betul dunia keilmuan beserta godaannya.',
      'Keutamaan ilmu.',
      'Imam Al-Ghazali membuka pembahasannya dengan kemuliaan ilmu, belajar, dan mengajar. Ia mengajukan dalil dari Al-Qur’an, hadis, perkataan para ulama, dan akal.',
      'Dalam surah Ali ‘Imran ayat 18, Allah menyebut kesaksian diri-Nya, lalu para malaikat, lalu orang-orang berilmu. Perhatikan urutannya. Orang berilmu disandingkan dalam kesaksian yang paling agung, yaitu kesaksian tauhid. Dalam surah Al-Mujadilah ayat 11, Allah meninggikan derajat orang beriman dan orang yang diberi ilmu. Dalam surah Fathir ayat 28, disebutkan bahwa yang takut kepada Allah di antara hamba-Nya adalah para ulama.',
      'Ayat terakhir ini memberi ukuran penting. Ciri ilmu bukan banyaknya hafalan, melainkan tumbuhnya rasa takut dan hormat kepada Allah.',
      'Ilmu juga menjadi syarat ibadah. Orang yang tekun beramal tanpa tahu caranya bisa keliru tanpa menyadarinya. Adapun mengajar adalah tingkatan yang lebih tinggi lagi, karena manfaatnya mengalir kepada orang lain. Seorang yang belajar, mengamalkan, lalu mengajarkan telah menempatkan ilmunya pada kedudukan terbaik.',
      'Ada satu perumpamaan Nabi yang indah. Petunjuk dan ilmu yang beliau bawa laksana hujan lebat yang turun ke bumi. Sebagian tanah menyerapnya lalu menumbuhkan tanaman. Sebagian menampung airnya sehingga orang lain bisa minum. Sebagian lagi tandus, tidak menahan air dan tidak pula menumbuhkan apa-apa.',
      'Hujannya sama, tanahnya yang berbeda. Maka pertanyaannya bukan hanya seberapa sering kita menghadiri majelis ilmu, tetapi tanah seperti apa hati kita. Apakah ia menumbuhkan amal, setidaknya menyalurkan kebaikan kepada orang lain, atau membiarkan semuanya lewat begitu saja?',
      'Ilmu yang wajib dipelajari.',
      'Nabi bersabda bahwa menuntut ilmu wajib bagi setiap Muslim. Tetapi ilmu yang mana? Al-Ghazali menceritakan bahwa para ulama berbeda pendapat. Ahli kalam menunjuk ilmu kalam, ahli fikih menunjuk fikih, ahli tafsir dan hadis menunjuk Al-Qur’an dan Sunnah, sementara kaum sufi menunjuk tasawuf. Masing-masing cenderung mengunggulkan bidangnya.',
      'Imam Al-Ghazali menjawab secara praktis. Ilmu fardhu ‘ain berkaitan dengan tiga hal: apa yang harus diyakini, apa yang harus dikerjakan, dan apa yang harus ditinggalkan. Kewajiban itu datang bertahap, sesuai keadaan seseorang. Saat waktu shalat tiba, ia wajib tahu cara bersuci dan shalat. Saat berhadapan dengan urusan yang rawan haram, ia wajib tahu batasnya.',
      'Selain itu ada ilmu fardhu kifayah, yang cukup dikuasai sebagian orang, tetapi harus ada demi kepentingan bersama. Termasuk di dalamnya ilmu-ilmu syariat beserta penunjangnya, seperti bahasa Arab, dan ilmu dunia yang dibutuhkan masyarakat, seperti kedokteran. Pelajaran bagi kita: dahulukan yang paling kita butuhkan untuk menjalankan kewajiban, baru melebar ke yang lain.',
      'Ambil contoh orang yang baru balig atau baru masuk Islam. Yang pertama ia perlukan adalah dua kalimat syahadat dan meyakininya dengan mantap. Ia belum dituntut menguasai perdebatan dalil yang rumit. Setelah itu kewajiban belajarnya bertambah seiring datangnya kewajiban amal. Seorang pedagang perlu memahami mana transaksi yang halal. Orang yang hendak berpuasa perlu tahu apa yang membatalkannya. Belajar menurut Imam al-Ghazali sangat membumi: dimulai dari persoalan yang benar-benar kita hadapi.',
      'Ketika ilmu menjadi tercela.',
      'Bisakah ilmu menjadi tercela? Menurut Imam al-Ghazali, bisa, bila ia membawa mudarat bagi orang lain, seperti sihir; merugikan pemiliknya sendiri; atau ditekuni tanpa manfaat hingga menjerumuskan. Ada hal-hal yang tidak perlu kita selami, dan Nabi pun memohon perlindungan dari ilmu yang tidak bermanfaat.',
      'Lalu Imam al-Ghazali menyoroti sesuatu yang sangat halus: istilah mulia yang bergeser maknanya. Ada lima.',
      'Pertama, fikih. Dahulu mencakup pemahaman jalan akhirat dan penyakit hati, kemudian menyempit menjadi rincian hukum. Kedua, ilmu. Dahulu merujuk pada pengenalan akan Allah dan tanda-tanda-Nya, kemudian sering dipakai untuk kepiawaian berdebat. Ketiga, tauhid. Semestinya membuahkan tawakal dan ridha, tetapi bergeser menjadi teknik beradu argumen. Keempat, tadzkir, yaitu peringatan yang mengingatkan manusia kepada Allah, yang maknanya juga menyimpang. Kelima, hikmah. Al-Qur’an memujinya sebagai kebaikan yang banyak, tetapi sebutan itu lalu dilekatkan bahkan kepada peramal.',
      'Intinya, jangan terpikat oleh label. Periksa isinya: apakah ia mendekatkan kita kepada Allah?',
      'Bahaya debat.',
      'Imam Al-Ghazali menelusuri mengapa orang gemar memperdebatkan masalah khilafiyah. Para khalifah pertama memahami agama secara mendalam. Sesudah mereka, para penguasa membutuhkan bantuan ahli fikih. Sebagian ulama menjauh, sebagian lain mendekat, dan perdebatan pun menjadi jalan untuk menonjol.',
      'Debat tidak dilarang mutlak, tetapi ia memberi delapan syarat. Di antaranya, jangan sibuk berdebat jika kewajiban pribadi belum tertunaikan. Jangan mendahulukannya di atas kewajiban bersama yang lebih penting. Dan carilah kebenaran, bukan kemenangan.',
      'Tanpa syarat itu, debat melahirkan penyakit hati: dengki, dendam, menggunjing, merasa diri suci, mencari-cari kelemahan lawan, pamer, hingga tipu daya. Ini terasa sangat dekat dengan kita di zaman kolom komentar. Sebelum membalas, tanyakan: kalau kebenaran ternyata ada pada dia, apakah saya siap menerimanya?',
      'Lihatlah bagaimana satu penyakit menarik penyakit lain. Orang yang ingin menang mulai tidak senang jika lawannya benar. Dari rasa tidak senang tumbuh dendam. Dari dendam lahir gunjingan, yang oleh Al-Qur’an diibaratkan memakan daging saudara sendiri yang sudah mati. Lalu ia sibuk mengintai kekeliruan orang, sambil merasa dirinya paling bersih. Semua itu bisa terjadi sementara lisannya terus mengutip dalil. Inilah bahayanya: dosa yang tersembunyi di balik kegiatan yang tampak mulia.',
      'Adab murid.',
      'Imam Al-Ghazali menyebut sepuluh adab bagi murid. Kita ambil yang paling menonjol.',
      'Pertama, bersihkan jiwa dari akhlak tercela. Ilmu adalah amalan hati, sebagaimana shalat memerlukan kesucian. Marah, dengki, dan sombong mengotori wadah ilmu. Kedua, kurangi keterikatan pada urusan dunia agar hati bisa terfokus. Ketiga, rendah hati di hadapan guru. Ilmu tidak singgah pada orang yang merasa sudah tahu.',
      'Berikutnya, pemula jangan dulu tenggelam dalam perselisihan pendapat yang membingungkan. Pelajari yang terpenting lebih dahulu, karena umur tidak cukup untuk menguasai semuanya. Dan luruskan niat: ilmu dicari untuk memperindah batin dan mendekat kepada Allah, bukan untuk menumpuk harta atau memamerkan diri.',
      'Ada teladan yang menyentuh dari dua sahabat. Ibnu ‘Abbas, kerabat dekat Nabi, merendahkan diri untuk melayani Zaid bin Tsabit, karena demikianlah ia memuliakan ulama. Zaid pun meraih tangan Ibnu ‘Abbas dan menciumnya, sebagai penghormatan kepada keluarga Nabi. Keduanya berlomba memuliakan, bukan berlomba dimuliakan.',
      'Ilmu dan hikmah adalah milik orang beriman yang hilang. Di mana pun ia menemukannya, hendaknya ia mengambilnya dan berterima kasih kepada siapa pun yang membawakannya.',
    ],
  },
  {
    id: 2,
    numberLabel: '02',
    title: 'Adab Guru, Ulama, Akal, dan Keyakinan',
    displayParagraphs: [
      'Adab guru',
      'Guru pun punya kewajiban. Ia menyayangi muridnya seperti anaknya sendiri, bahkan berusaha menyelamatkan mereka dari api neraka. Ia meneladani Rasulullah dengan tidak menjadikan pengajaran sebagai alat mengejar imbalan dunia. Ia tidak menahan nasihat, dan mengajar secara bertahap.',
      'Ia tidak merendahkan bidang ilmu lain di hadapan muridnya. Ia berbicara sesuai kemampuan pemahaman mereka. Tidak semua yang diketahui guru harus disampaikan sekaligus.',
      'Yang terpenting, guru mengamalkan ilmunya. Imam Al-Ghazali memberi perumpamaan: guru ibarat tongkat dan murid ibarat bayangannya. Bagaimana bayangan bisa lurus jika tongkatnya bengkok? Ini juga berlaku bagi kita sebagai orang tua, kakak, atau siapa pun yang dicontoh.',
      'Orang yang mengajarkan kebaikan tetapi tidak mengamalkannya diibaratkan seperti batu asah, yang menajamkan pisau tetapi tidak bisa memotong. Seperti jarum, yang menjahit pakaian orang tetapi dirinya sendiri telanjang. Atau seperti sumbu lampu, yang menerangi sekitarnya sementara dirinya habis terbakar. Al-Qur’an pun menegur dalam surah Al-Baqarah ayat 44: mengapa kalian menyuruh orang lain berbuat baik, sedangkan kalian melupakan diri sendiri?',
      'Ulama dunia dan ulama akhirat',
      'Imam Al-Ghazali memperingatkan tentang ilmu tanpa amal dan ulama yang menjadikan ilmu sebagai tangga menuju dunia. Sebaliknya, ia menguraikan tanda-tanda ulama akhirat. Di antaranya: tidak mencari dunia dengan ilmunya, selaras antara perkataan dan perbuatan, mengutamakan ilmu yang bermanfaat bagi akhirat, menjaga jarak dari kekuasaan, tidak tergesa-gesa berfatwa, serta tawadhu’.',
      'Para sahabat sering mengalihkan pertanyaan kepada yang lebih ahli. Mengatakan “saya tidak tahu” bukan aib, melainkan pelindung bagi orang berilmu.',
      'Imam Malik, misalnya, dikisahkan pernah ditanya empat puluh delapan persoalan, dan untuk tiga puluh dua di antaranya beliau menjawab tidak tahu. Padahal beliau imam besar. Imam Abu Hanifah dikisahkan menolak jabatan dan pemberian harta dari penguasa. Bagi mereka, ilmu adalah amanah yang harus dijaga, bukan barang dagangan.',
      'Ada pula Hudzaifah bin al-Yaman. Ketika para sahabat banyak bertanya tentang amal kebaikan, ia bertanya kepada Nabi tentang apa yang bisa merusaknya, agar ia tidak terjerumus. Ulama akhirat bukan hanya menambah amal, tetapi juga waspada terhadap riya’, sombong, dan kemunafikan yang menggerogotinya dari dalam.',
      'Ada kisah indah tentang Hatim al-Asham. Setelah sekitar tiga puluh tiga tahun berguru kepada Syaqiq al-Balkhi, ia mengaku hanya mempelajari delapan perkara. Ringkasnya: ia memilih amal baik sebagai kekasih yang menemaninya di kubur, menyerahkan apa yang dimilikinya untuk Allah, mencari kemuliaan lewat takwa, meninggalkan dengki, hanya memusuhi setan, dan bersandar kepada Allah dalam urusan rezeki. Sedikit, tetapi mengubah seluruh hidup.',
      'Renungkan alasan Hatim. Setiap orang punya sesuatu yang dicintai, tetapi di liang kubur ia harus berpisah dengannya. Karena itu Hatim menjadikan amal baik sebagai kekasihnya, sebab hanya itu yang ikut masuk bersamanya. Ia melihat manusia saling mendengki, lalu ia sadar bahwa Allah yang membagi penghidupan, sehingga tidak ada gunanya iri. Ia melihat manusia bersandar pada harta, pekerjaan, dan kesehatan, padahal semuanya bisa hilang, maka ia bersandar kepada Allah. Inilah ilmu yang benar-benar menjadi miliknya.',
      'Akal',
      'Bagian tentang ilmu ditutup dengan akal, sumber dan pondasi ilmu. Imam Al-Ghazali menjelaskan empat makna akal. Pertama, sifat yang membedakan manusia dari hewan. Kedua, pengetahuan dasar yang pasti, misalnya bahwa dua lebih banyak daripada satu. Ketiga, kematangan yang lahir dari pengalaman. Keempat, kemampuan menimbang akibat dan mengendalikan syahwat.',
      'Tingkatan akal tiap orang berbeda. Dan puncak kecerdasan bukan sekadar cepat berpikir, melainkan mampu memilih yang menyelamatkan untuk jangka panjang.',
      'Imam Al-Ghazali juga menggambarkan jiwa sebagai pengendara dan tubuh sebagai tunggangannya. Jika tunggangannya cacat, itu merugikan. Tetapi jika pengendaranya yang buta, bahayanya jauh lebih besar. Kita rajin merawat tubuh, lalu bagaimana dengan penglihatan batin yang menentukan arah perjalanan?',
      'Ia juga menjelaskan bahwa iman tertanam dalam diri manusia. Banyak orang melalaikannya, dan wahyu datang untuk mengingatkan. Karena itu Al-Qur’an berulang kali mengajak orang berakal untuk mengingat.',
      'Akidah dan cara menanamkannya',
      'Bagian kedua kitab ini berbicara tentang keyakinan Ahlus Sunnah wal Jama’ah, berawal dari dua kalimat syahadat. Allah Maha Esa, tidak berawal, tidak berakhir, tidak dibatasi ruang dan waktu, dan tidak ada sesuatu pun yang serupa dengan-Nya. Muhammad adalah utusan-Nya, dan apa yang beliau kabarkan tentang akhirat wajib kita percayai.',
      'Keyakinan ditanamkan sejak kecil: dihafal, dipahami, lalu dibenarkan dengan mantap. Ia diibaratkan sesuatu yang ditanam dan terus disirami. Penyiramnya adalah membaca Al-Qur’an dan tafsirnya, mempelajari hadis, dan bergaul dengan orang saleh. Bukan dengan membiasakan anak berdebat.',
      'Empat pilar mengenal Allah',
      'Bagi yang hendak memperkuat keyakinan dengan dalil, Imam al-Ghazali menyusun empat pilar, masing-masing berisi sepuluh pokok.',
      'Pilar pertama, mengenal Dzat Allah. Alam ini baru, ia berubah dan bergerak, sehingga pasti ada yang mengadakannya. Al-Qur’an mengajak kita merenungkan langit, bumi, pergantian siang dan malam, serta hujan yang menghidupkan tanah.',
      'Pilar kedua, mengenal sifat Allah: Mahakuasa, Maha Mengetahui, Mahahidup, Maha Berkehendak, Maha Mendengar, Maha Melihat, dan Maha Berfirman, tanpa menyerupai makhluk.',
      'Pilar ketiga, mengenal perbuatan Allah. Allah pencipta segala sesuatu, termasuk perbuatan hamba, tetapi manusia tetap memiliki usaha dan ikhtiar. Kita bukan benda mati yang dipaksa, dan bukan pula pencipta yang berdiri sendiri.',
      'Pilar keempat, perkara yang diketahui melalui wahyu, seperti kebangkitan, hisab, surga, dan neraka, serta persoalan kepemimpinan umat.',
      'Salah satu contoh dalam kitab ini: Allah Maha Mendengar, bahkan langkah semut hitam di balik batu hitam pada malam yang gelap tidak luput dari-Nya. Bayangkan jika keyakinan itu benar-benar hidup di hati. Kita akan berhati-hati ketika sendirian, sekaligus merasa tenang, karena doa yang paling lirih pun didengar.',
      'Di situlah tujuan keempat pilar ini. Ia bukan bahan untuk mengalahkan orang lain dalam perdebatan, melainkan jalan agar pengenalan kepada Allah mengubah sikap kita: takut bermaksiat, berharap pada rahmat-Nya, dan bertawakal setelah berusaha.',
      'Islam dan iman',
      'Apakah Islam dan iman itu sama? Imam Al-Ghazali meninjaunya dari sisi bahasa dan syariat. Secara bahasa, iman adalah pembenaran, sedangkan Islam adalah penyerahan diri, yang tampak pada hati, lisan, dan anggota badan. Dalam dalil, keduanya kadang dibedakan, kadang disamakan, dan kadang yang satu mencakup yang lain.',
      'Iman juga bisa menguat dan melemah seiring amal. Karena itu, sebagian ulama salaf berkata, “Saya mukmin, insya Allah.” Bukan karena ragu terhadap Allah, melainkan karena tidak berani mengklaim imannya sudah sempurna.',
      'Ada kabar penuh harapan yang juga dikutip di sini: siapa yang di hatinya masih ada iman, meski seberat biji sawi, kelak akan dikeluarkan dari neraka. Harapan ini bukan alasan untuk bersantai. Iman yang kecil perlu dijaga dan ditumbuhkan, sebab amal adalah salah satu penguatnya. Sikap yang sehat adalah memadukan harap dan waspada.',
      'Mari kita bawa pulang tiga hal. Pertama, ilmu diukur dari buahnya, bukan jumlahnya. Kedua, adab mendahului kepandaian, baik bagi murid maupun guru. Ketiga, keyakinan perlu terus dirawat dengan Al-Qur’an dan amal.',
      'Mulailah dari satu langkah kecil pekan ini: pilih satu ilmu yang sudah kita ketahui tetapi belum kita amalkan, lalu kerjakan.',
      'Semoga Allah menganugerahkan kepada kita ilmu yang bermanfaat, hati yang khusyuk, dan keyakinan yang kokoh. Aamiin. Wassalamu’alaikum warahmatullahi wabarakatuh.',
    ],
    spokenParagraphs: [
      'Adab guru.',
      'Guru pun punya kewajiban. Ia menyayangi muridnya seperti anaknya sendiri, bahkan berusaha menyelamatkan mereka dari api neraka. Ia meneladani Rasulullah dengan tidak menjadikan pengajaran sebagai alat mengejar imbalan dunia. Ia tidak menahan nasihat, dan mengajar secara bertahap.',
      'Ia tidak merendahkan bidang ilmu lain di hadapan muridnya. Ia berbicara sesuai kemampuan pemahaman mereka. Tidak semua yang diketahui guru harus disampaikan sekaligus.',
      'Yang terpenting, guru mengamalkan ilmunya. Imam Al-Ghazali memberi perumpamaan: guru ibarat tongkat dan murid ibarat bayangannya. Bagaimana bayangan bisa lurus jika tongkatnya bengkok? Ini juga berlaku bagi kita sebagai orang tua, kakak, atau siapa pun yang dicontoh.',
      'Orang yang mengajarkan kebaikan tetapi tidak mengamalkannya diibaratkan seperti batu asah, yang menajamkan pisau tetapi tidak bisa memotong. Seperti jarum, yang menjahit pakaian orang tetapi dirinya sendiri telanjang. Atau seperti sumbu lampu, yang menerangi sekitarnya sementara dirinya habis terbakar. Al-Qur’an pun menegur dalam surah Al-Baqarah ayat 44: mengapa kalian menyuruh orang lain berbuat baik, sedangkan kalian melupakan diri sendiri?',
      'Ulama dunia dan ulama akhirat.',
      'Imam Al-Ghazali memperingatkan tentang ilmu tanpa amal dan ulama yang menjadikan ilmu sebagai tangga menuju dunia. Sebaliknya, ia menguraikan tanda-tanda ulama akhirat. Di antaranya: tidak mencari dunia dengan ilmunya, selaras antara perkataan dan perbuatan, mengutamakan ilmu yang bermanfaat bagi akhirat, menjaga jarak dari kekuasaan, tidak tergesa-gesa berfatwa, serta tawadhu’.',
      'Para sahabat sering mengalihkan pertanyaan kepada yang lebih ahli. Mengatakan “saya tidak tahu” bukan aib, melainkan pelindung bagi orang berilmu.',
      'Imam Malik, misalnya, dikisahkan pernah ditanya empat puluh delapan persoalan, dan untuk tiga puluh dua di antaranya beliau menjawab tidak tahu. Padahal beliau imam besar. Imam Abu Hanifah dikisahkan menolak jabatan dan pemberian harta dari penguasa. Bagi mereka, ilmu adalah amanah yang harus dijaga, bukan barang dagangan.',
      'Ada pula Hudzaifah bin al-Yaman. Ketika para sahabat banyak bertanya tentang amal kebaikan, ia bertanya kepada Nabi tentang apa yang bisa merusaknya, agar ia tidak terjerumus. Ulama akhirat bukan hanya menambah amal, tetapi juga waspada terhadap riya’, sombong, dan kemunafikan yang menggerogotinya dari dalam.',
      'Ada kisah indah tentang Hatim al-Asham. Setelah sekitar tiga puluh tiga tahun berguru kepada Syaqiq al-Balkhi, ia mengaku hanya mempelajari delapan perkara. Ringkasnya: ia memilih amal baik sebagai kekasih yang menemaninya di kubur, menyerahkan apa yang dimilikinya untuk Allah, mencari kemuliaan lewat takwa, meninggalkan dengki, hanya memusuhi setan, dan bersandar kepada Allah dalam urusan rezeki. Sedikit, tetapi mengubah seluruh hidup.',
      'Renungkan alasan Hatim. Setiap orang punya sesuatu yang dicintai, tetapi di liang kubur ia harus berpisah dengannya. Karena itu Hatim menjadikan amal baik sebagai kekasihnya, sebab hanya itu yang ikut masuk bersamanya. Ia melihat manusia saling mendengki, lalu ia sadar bahwa Allah yang membagi penghidupan, sehingga tidak ada gunanya iri. Ia melihat manusia bersandar pada harta, pekerjaan, dan kesehatan, padahal semuanya bisa hilang, maka ia bersandar kepada Allah. Inilah ilmu yang benar-benar menjadi miliknya.',
      'Akal.',
      'Bagian tentang ilmu ditutup dengan akal, sumber dan pondasi ilmu. Imam Al-Ghazali menjelaskan empat makna akal. Pertama, sifat yang membedakan manusia dari hewan. Kedua, pengetahuan dasar yang pasti, misalnya bahwa dua lebih banyak daripada satu. Ketiga, kematangan yang lahir dari pengalaman. Keempat, kemampuan menimbang akibat dan mengendalikan syahwat.',
      'Tingkatan akal tiap orang berbeda. Dan puncak kecerdasan bukan sekadar cepat berpikir, melainkan mampu memilih yang menyelamatkan untuk jangka panjang.',
      'Imam Al-Ghazali juga menggambarkan jiwa sebagai pengendara dan tubuh sebagai tunggangannya. Jika tunggangannya cacat, itu merugikan. Tetapi jika pengendaranya yang buta, bahayanya jauh lebih besar. Kita rajin merawat tubuh, lalu bagaimana dengan penglihatan batin yang menentukan arah perjalanan?',
      'Ia juga menjelaskan bahwa iman tertanam dalam diri manusia. Banyak orang melalaikannya, dan wahyu datang untuk mengingatkan. Karena itu Al-Qur’an berulang kali mengajak orang berakal untuk mengingat.',
      'Akidah dan cara menanamkannya.',
      'Bagian kedua kitab ini berbicara tentang keyakinan Ahlus Sunnah wal Jama’ah, berawal dari dua kalimat syahadat. Allah Maha Esa, tidak berawal, tidak berakhir, tidak dibatasi ruang dan waktu, dan tidak ada sesuatu pun yang serupa dengan-Nya. Muhammad adalah utusan-Nya, dan apa yang beliau kabarkan tentang akhirat wajib kita percayai.',
      'Keyakinan ditanamkan sejak kecil: dihafal, dipahami, lalu dibenarkan dengan mantap. Ia diibaratkan sesuatu yang ditanam dan terus disirami. Penyiramnya adalah membaca Al-Qur’an dan tafsirnya, mempelajari hadis, dan bergaul dengan orang saleh. Bukan dengan membiasakan anak berdebat.',
      'Empat pilar mengenal Allah.',
      'Bagi yang hendak memperkuat keyakinan dengan dalil, Imam al-Ghazali menyusun empat pilar, masing-masing berisi sepuluh pokok.',
      'Pilar pertama, mengenal Dzat Allah. Alam ini baru, ia berubah dan bergerak, sehingga pasti ada yang mengadakannya. Al-Qur’an mengajak kita merenungkan langit, bumi, pergantian siang dan malam, serta hujan yang menghidupkan tanah.',
      'Pilar kedua, mengenal sifat Allah: Mahakuasa, Maha Mengetahui, Mahahidup, Maha Berkehendak, Maha Mendengar, Maha Melihat, dan Maha Berfirman, tanpa menyerupai makhluk.',
      'Pilar ketiga, mengenal perbuatan Allah. Allah pencipta segala sesuatu, termasuk perbuatan hamba, tetapi manusia tetap memiliki usaha dan ikhtiar. Kita bukan benda mati yang dipaksa, dan bukan pula pencipta yang berdiri sendiri.',
      'Pilar keempat, perkara yang diketahui melalui wahyu, seperti kebangkitan, hisab, surga, dan neraka, serta persoalan kepemimpinan umat.',
      'Salah satu contoh dalam kitab ini: Allah Maha Mendengar, bahkan langkah semut hitam di balik batu hitam pada malam yang gelap tidak luput dari-Nya. Bayangkan jika keyakinan itu benar-benar hidup di hati. Kita akan berhati-hati ketika sendirian, sekaligus merasa tenang, karena doa yang paling lirih pun didengar.',
      'Di situlah tujuan keempat pilar ini. Ia bukan bahan untuk mengalahkan orang lain dalam perdebatan, melainkan jalan agar pengenalan kepada Allah mengubah sikap kita: takut bermaksiat, berharap pada rahmat-Nya, dan bertawakal setelah berusaha.',
      'Islam dan iman.',
      'Apakah Islam dan iman itu sama? Imam Al-Ghazali meninjaunya dari sisi bahasa dan syariat. Secara bahasa, iman adalah pembenaran, sedangkan Islam adalah penyerahan diri, yang tampak pada hati, lisan, dan anggota badan. Dalam dalil, keduanya kadang dibedakan, kadang disamakan, dan kadang yang satu mencakup yang lain.',
      'Iman juga bisa menguat dan melemah seiring amal. Karena itu, sebagian ulama salaf berkata, “Saya mukmin, insya Allah.” Bukan karena ragu terhadap Allah, melainkan karena tidak berani mengklaim imannya sudah sempurna.',
      'Ada kabar penuh harapan yang juga dikutip di sini: siapa yang di hatinya masih ada iman, meski seberat biji sawi, kelak akan dikeluarkan dari neraka. Harapan ini bukan alasan untuk bersantai. Iman yang kecil perlu dijaga dan ditumbuhkan, sebab amal adalah salah satu penguatnya. Sikap yang sehat adalah memadukan harap dan waspada.',
      'Mari kita bawa pulang tiga hal. Pertama, ilmu diukur dari buahnya, bukan jumlahnya. Kedua, adab mendahului kepandaian, baik bagi murid maupun guru. Ketiga, keyakinan perlu terus dirawat dengan Al-Qur’an dan amal.',
      'Mulailah dari satu langkah kecil pekan ini: pilih satu ilmu yang sudah kita ketahui tetapi belum kita amalkan, lalu kerjakan.',
      'Semoga Allah menganugerahkan kepada kita ilmu yang bermanfaat, hati yang khusyuk, dan keyakinan yang kokoh. Aamiin. Wassalamu’alaikum warahmatullahi wabarakatuh.',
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
    .update(`j1new:${VOICE}:${text}`)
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

  for (const p of PARTS) {
    const len = p.spokenParagraphs.join('\n\n').length;
    console.log(`[CHECK] Part ${p.numberLabel}: ${len} chars`);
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

  for (let pIdx = 0; pIdx < PARTS.length; pIdx++) {
    const part = PARTS[pIdx];
    const spokenText = part.spokenParagraphs.join('\n\n');
    console.log(
      `\n=== Part ${part.numberLabel}: ${part.title} (${spokenText.length} chars) [model=${MODEL}] ===`
    );
    const pcm = await synthesizeText(spokenText, `Jilid1_Part${part.numberLabel}`);

    const wavPath = path.join(CACHE_DIR, `j1_part_${part.numberLabel}.wav`);
    const mp3Name = `jilid-1-${part.numberLabel}.mp3`;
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
  const masterWavPath = path.join(CACHE_DIR, 'jilid_1_master.wav');
  const masterMp3Path = path.join(OUT_DIR, 'jilid-1-lengkap.mp3');
  fs.writeFileSync(masterWavPath, buildWav([masterPcm]));
  encodeMp3(masterWavPath, masterMp3Path);

  const masterDurSec = Number((masterPcm.length / BYTES_PER_SEC).toFixed(2));
  const masterStat = fs.statSync(masterMp3Path);
  console.log(
    `\n=== JILID 1 MASTER DONE ===\nFile: ${masterMp3Path}\nDuration: ${masterDurSec.toFixed(2)}s\nSize: ${(masterStat.size / (1024 * 1024)).toFixed(2)} MB`
  );

  // Remove stale jilid-1-03.mp3 from the previous 3-part edition
  const oldPart3 = path.join(OUT_DIR, 'jilid-1-03.mp3');
  if (fs.existsSync(oldPart3)) {
    fs.unlinkSync(oldPart3);
    console.log('Removed obsolete jilid-1-03.mp3');
  }

  const tsOutPath = path.resolve(process.cwd(), 'src/data/jilid1EmbeddedData.ts');
  const tsContent = `import type { ScriptChapter, VolumeRecord } from '../types';
import { SOURCE_PDF_PATH } from '../types';

export const JILID_1_MASTER_MP3_URL = '/assets/audio/jilid-1-lengkap.mp3';
export const JILID_1_MASTER_DURATION_SEC = ${masterDurSec};
export const JILID_1_MASTER_SIZE_BYTES = ${masterStat.size};

export const JILID_1_EMBEDDED_CHAPTERS: ScriptChapter[] = ${JSON.stringify(
    metaSummary,
    null,
    2
  )};

export const JILID_1_EMBEDDED_VOLUME: VolumeRecord = {
  id: 1,
  category: 'volume',
  topicTag: null,
  hasArabic: false,
  title: 'Ilmu dan Keyakinan',
  subtitle: 'Ringkasan Ihya’ ‘Ulumiddin Jilid 1 karya Imam al-Ghazali',
  pdfName: 'Bab_1_Ilmu_dan_Keyakinan.pdf',
  pdfUrl: SOURCE_PDF_PATH,
  pdfBlob: null,
  pdfPageCount: 7,
  embeddedMasterMp3Url: JILID_1_MASTER_MP3_URL,
  embeddedMasterDurationSec: JILID_1_MASTER_DURATION_SEC,
  embeddedMasterSizeBytes: JILID_1_MASTER_SIZE_BYTES,
  chapters: JILID_1_EMBEDDED_CHAPTERS,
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
