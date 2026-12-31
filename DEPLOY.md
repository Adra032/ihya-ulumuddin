# Panduan Hosting Gratis & Instalasi Offline Android

Aplikasi **Listen to Ihya Ulumuddin** sudah disiapkan sebagai **PWA (Progressive Web App)** sehingga dapat dibuka online, dipasang ke layar utama Android (dengan ikon aplikasi), lalu digunakan secara **offline** karena seluruh aset UI, worker pembaca PDF, naskah PDF bawaan, dan rekaman MP3 bawaan di-cache langsung di perangkat.

---

## 1. Hosting Gratis di Firebase Hosting (Spark Plan)

1. Buat project baru (gratis, pilih **Spark Plan**) di [Firebase Console](https://console.firebase.google.com/).
2. Catat **Project ID** Anda, lalu ganti nilai `GANTI_DENGAN_PROJECT_ID_FIREBASE` di file `.firebaserc`.
3. Pasang Firebase CLI & login:
   ```bash
   npm install -g firebase-tools
   firebase login
   ```
4. Build dan deploy aplikasi:
   ```bash
   npm run build
   firebase deploy --only hosting
   ```
5. Buka URL `https://<project-id>.web.app` di Chrome Android.

---

## 2. Hosting Gratis & Buka lewat GitHub (GitHub Pages)

1. Hubungkan / kirim kode aplikasi ini ke repositori GitHub Anda (gunakan tombol sinkronisasi GitHub di chat atau `git push` ke branch `main`).
2. Di GitHub, buka **Settings → Pages**.
3. Pada bagian **Build and deployment → Source**, pilih **GitHub Actions** (pada tahap ini alamat web memang belum muncul sampai workflow selesai berjalan).
4. Buka tab **Actions** di repositori GitHub Anda → klik workflow **Deploy ke GitHub Pages** → klik **Run workflow** (tombol kanan) jika belum berjalan otomatis, lalu tunggu sampai muncul centang hijau.
5. Setelah centang hijau muncul, alamat web akan tampil langsung di dalam hasil workflow (kotak **deploy**) dan juga di **Settings → Pages**:
   ```
   https://<username>.github.io/<nama-repo>/
   ```
6. Jika Anda ingin build manual untuk GitHub Pages dari lokal:
   ```bash
   VITE_BASE_PATH="/nama-repo/" npm run build
   ```

---

## 3. Cara Instal di Android & Pakai Offline

1. Buka tautan **Firebase Hosting** atau **GitHub Pages** menggunakan **Google Chrome** di Android (wajib HTTPS, otomatis tersedia di kedua layanan).
2. Ketuk tombol **Pasang** di header aplikasi (atau menu Chrome **⋮ → Pasang aplikasi / Tambahkan ke layar utama**).
3. Biarkan aplikasi terbuka sebentar saat terhubung ke Wi-Fi agar seluruh **naskah PDF (~3,4 MB)** dan **rekaman audio per bagian (~279 MB)** selesai tersimpan otomatis ke penyimpanan offline perangkat.
4. Setelah tersimpan, aplikasi dapat dibuka langsung dari ikon di layar utama Android dalam mode **offline** (tanpa internet).

---

## 4. Catatan Penting Ukuran File & Kuota Gratis

- Total folder `public/assets/audio/` adalah **~564 MB** (66 berkas MP3; berkas terbesar ~26 MB, masih jauh di bawah batas 100 MB per berkas di GitHub).
- Agar hemat kuota data Android dan transfer hosting, cache offline otomatis memprioritaskan seluruh **PDF bawaan** terlebih dahulu lalu seluruh **MP3 per bagian (~279 MB)**. Berkas gabungan `*-lengkap.mp3` (~285 MB) tetap ikut ter-host dan akan disimpan ke cache saat Anda menekan tombol **Unduh**.
- **Firebase Hosting Spark (gratis)**: menyediakan **10 GB penyimpanan** dan **360 MB/hari batas transfer gratis** (cukup untuk beberapa pengguna per hari atau pemakaian pribadi; setelah ter-cache offline di HP, tidak memakan kuota transfer lagi).
- **Fitur statis vs server**: seluruh jilid bawaan, Narasi Pilihan, pembaca PDF dalam aplikasi (termasuk cetak & unduh), pemutar audio offline, serta unggahan PDF lokal di perangkat (IndexedDB) berjalan **100% di sisi klien/offline** pada Firebase Hosting dan GitHub Pages. Hanya fitur ekstraksi teks PDF server (`/api/pdf/extract`) dan sintesis suara baru yang membutuhkan server backend beserta API key.
