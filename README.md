# Evenlyns

**Learn Beyond Limits.**

**Subtema:** Membangun Platform Pembelajaran Digital Interaktif melalui Visualisasi dan Simulasi.

Evenlyns adalah platform belajar personal berbasis web yang menyatukan eksplorasi pengetahuan, modul belajar, kuis, game edukatif, quest, progres belajar, dan interaksi sosial dalam satu pengalaman yang konsisten secara visual.

| | |
|---|---|
| **Hosting** | [nalarin-seven.vercel.app](https://nalarin-seven.vercel.app) |
| **Repository** | [github.com/ayusafitri721/evenlyns](https://github.com/ayusafitri721/nalarin) |
| **Status** | Production-ready frontend, backend Supabase opsional dengan fallback lokal |
| **Versi** | 0.1.0 |

---

## Daftar Isi

1. [Latar Belakang](#latar-belakang)
2. [Tujuan dan Dampak](#tujuan-dan-dampak)
3. [Kriteria Penilaian](#kriteria-penilaian)
4. [Fitur Website](#fitur-website)
5. [Sistem Tema dan Identitas Visual](#sistem-tema-dan-identitas-visual)
6. [Arsitektur dan Teknologi](#arsitektur-dan-teknologi)
7. [Struktur Project](#struktur-project)
8. [Cara Menjalankan](#cara-menjalankan)
9. [Backend Supabase](#backend-supabase)
10. [Pengujian dan Kualitas](#pengujian-dan-kualitas)
11. [Deployment](#deployment)
12. [Catatan Keamanan](#catatan-keamanan)
13. [Keterbatasan dan Pengembangan Lanjutan](#keterbatasan-dan-pengembangan-lanjutan)

---

## Latar Belakang

Belajar daring sering terasa generik: materi disajikan linear, tidak ada arah yang jelas, dan tidak ada alasan emosional untuk kembali. Evenlyns dibuat sebagai jawaban atas kondisi tersebut.

Produk ini menggabungkan:

- eksplorasi dunia pengetahuan yang divisualisasikan sebagai pulau,
- modul belajar dan kuis dengan pembahasan,
- game edukatif dan quest harian/mingguan,
- progres yang nyata lewat XP, level, streak, badge, dan skill passport,
- karakter pendamping (companion) yang bisa dipilih pengguna,
- interaksi sosial berupa teman, pesan, study room, duel, dan leaderboard.

Seluruh identitas visual dibangun dari aset SVG original milik project, bukan template pihak ketiga.

### Kaitan dengan Subtema

Subtema **“Membangun Platform Pembelajaran Digital Interaktif melalui Visualisasi dan Simulasi.”** diwujudkan secara konkret:

- **Visualisasi**: pulau pengetahuan di Explore/Universe, peta Journey, skill passport, radar aktivitas di Growth, latar companion, grafik aktivitas kuis, dan empat latar Focus Timer — semuanya SVG/animasi original.
- **Simulasi**: tujuh game edukatif, duel pengetahuan, quest interaktif, serta sesi fokus bertimer yang memberi umpan balik berupa XP dan streak.
- **Interaktif**: onboarding tujuh langkah, teman & chat realtime, notifikasi, filter/pencarian, personalisasi tema, dan CMS admin.

---

## Tujuan dan Dampak

1. Membantu pengguna menemukan materi melalui eksplorasi yang menyenangkan, bukan sekadar daftar topik.
2. Membuat kemajuan belajar terukur dan terlihat melalui angka yang benar-benar berasal dari aktivitas.
3. Memberikan rasa memiliki lewat onboarding, personalisasi tema, dan companion pilihan pengguna.
4. Menyediakan ruang belajar bersama tanpa meninggalkan konteks materi yang sedang dipelajari.
5. Menghadirkan simulasi belajar yang aman: pengguna bisa mencoba, salah, melihat pembahasan, lalu mengulang tanpa konsekuensi nyata.
6. Menjadi fondasi aplikasi web modern yang mudah dikembangkan dengan backend Supabase.

Dampak yang diharapkan: pengguna memiliki arah belajar yang jelas, kembali secara konsisten karena progres dan quest, serta dapat melihat keterkaitan antara materi, latihan, dan pencapaian.

---

## Kriteria Penilaian

| Kriteria | Bobot | Bentuk implementasi di Evenlyns |
|---|---:|---|
| Kesesuaian Tema | 30% | Subtema “Pembelajaran Digital Interaktif melalui Visualisasi dan Simulasi” diwujudkan lewat SVG original, peta Journey, game, duel, dan timer fokus. Tema biru terang sebagai default, konsisten di landing, auth, onboarding, dashboard, dan seluruh halaman. Warna aksen pengguna diterapkan ke tombol, latar SVG, kartu, sidebar, dark mode, theme-color mobile/PWA, dan animasi. |
| Tujuan dan Dampak | 20% | Onboarding menanyakan fokus belajar, tujuan, dan target harian. Fokus tersebut mengarahkan jalur belajar, rekomendasi topik, dan konten dashboard. Progres dihitung dari aktivitas nyata. |
| Fungsi dan Konten Website | 20% | 8 jalur belajar, 33 topik, modul, kuis dengan pembahasan, game, quest, journey, growth, sosial, pencarian, notifikasi, PWA, dan pengaturan akun. Konten tersedia dalam bahasa Indonesia dan konteks Indonesia. |
| Desain dan Aksesibilitas | 15% | Layout responsif untuk HP, tablet, dan desktop; kontras warna diverifikasi; label ARIA; navigasi keyboard; focus ring; `prefers-reduced-motion`; empty state yang jujur; tidak ada emoji atau data dummy. |
| Kualitas Teknis dan Pengujian | 15% | TypeScript, build produksi, Vitest, Supabase RLS, validasi zod, idempotency reward, SPA routing Vercel, dan pemisahan lapisan data/UI yang jelas. |

---

## Fitur Website

### Publik

- **Landing page**: hero, ringkasan fitur berbasis ikon, katalog jalur, banner personalisasi, dan ajakan mendaftar.
- **Halaman informasi**: Fitur, Jelajahi, Tentang, Kebijakan Privasi, dan Ketentuan Layanan.
- **Autentikasi**: daftar, masuk dengan email atau username + password, Google OAuth, lupa password, reset password, dan verifikasi email. Pemetaan username ke email akun disimpan di perangkat agar login username tetap memakai autentikasi akun yang sama; pada perangkat baru, masuk dengan email sekali untuk menghubungkan username. Form daftar menyimpan draf di `sessionStorage` sehingga isian tidak hilang saat membuka Ketentuan/Privasi di tab baru; tautan email reset memakai template HTML Evenlyns (`supabase/email-templates/recovery.html`).
- **Tombol kembali ke atas** dengan animasi halus di landing page.

### Onboarding (7 langkah)

1. Sapaan dengan nama dari pendaftaran, dengan opsi mengganti nama.
2. Pilih **satu fokus belajar**: TK, SD, SMP, SMA, SNBT, SKD, TKA, atau Teknologi.
3. Pilih **maksimal 3** tujuan belajar (ada keterangan `x/3 dipilih`).
4. Tentukan target harian (5/10/20/30 menit). Target ini dipakai di Dashboard dan langsung menjadi durasi awal Focus Timer.
5. Pilih companion.
6. Pilih tema: warna aksen serta mode terang, gelap, atau sistem. Latar onboarding mengikuti warna yang dipilih.
7. Ringkasan dan konfirmasi.

Fokus yang dipilih langsung menentukan jalur belajar aktif, rekomendasi topik dashboard, serta filter Explore, Journey, dan Games.

### Dashboard

- Kartu progres nyata: streak, XP, dan pelajaran selesai.
- **Lanjutkan belajar**: topik dari jalur aktif, dengan progres yang dihitung dari lesson dan hasil kuis.
- **Quest harian**: ringkasan quest dengan tautan ke Quest Center.
- **Aktivitas kuis**: dua diagram dalam satu kartu (batang tujuh hari terakhir dan donat distribusi skor).
- **Target belajar harian**: menampilkan target dari onboarding, progres menit fokus hari ini, status tercapai/kurang, dan tombol **Mulai fokus** yang membuka timer dengan durasi sesuai target (`?minutes=`).
- **Animasi streak api**: muncul hanya di Dashboard saat streak benar-benar bertambah, bukan saat hidrasi data, lalu menghilang setelah 3 detik.
- **My Companion**: latar SVG yang mengikuti tema dan avatar companion pilihan pengguna.
- **Pilih topik**: rekomendasi berdasarkan fokus onboarding dan jalur aktif.

### Jalur Belajar

Delapan jalur tersedia di dropdown sidebar: TK, SD, SMP, SMA, SNBT, SKD, TKA, dan Teknologi. Parameter `?track=` menjaga URL tetap sinkron dengan pilihan. Semua jalur menampilkan keseluruhan katalog; jalur spesifik memfilter seluruh halaman terkait.

### Belajar

- **Explore**: filter jalur, kelas, kesulitan, dan status; kategori serta kartu topik memakai SVG sesuai judul.
- **Universe dan Topic Detail**: deskripsi dunia, subkategori, objektif, dan modul.
- **Learning**: pembacaan materi per lesson dengan progres yang tersimpan, catatan lapang dengan alat bantu poin/pertanyaan/ringkasan, dan ekspor materi/kuis/catatan dengan filter cakupan. Cakupan "Semua" menghasilkan berkas ZIP berisi PDF per topik; cakupan lainnya menghasilkan satu PDF yang ditata rapi.
- **Koleksi** (`/app/koleksi`): kumpulan catatan dan modul yang disimpan, lengkap dengan pencarian dan ekspor catatan ke PDF.
- **Quiz & Result**: soal, pembahasan, skor, dan riwayat hasil.
- **Journey**: peta perjalanan belajar yang bisa difilter per jalur dengan avatar companion yang dipilih.
- **Games Center**: tujuh game edukatif dengan skor tersimpan.
- **Quest Center**: quest harian, mingguan, dan dunia nyata dengan tombol langsung ke halaman terkait.
- **Focus Timer** (`/app/focus`): preset 25/5/15 menit, durasi kustom (langsung memperbarui tampilan), pilihan topik, riwayat sesi, empat latar SVG (Senja/Malam/Taman/Hujan) yang diwarnai sesuai aksen tema, serta mode **Fokus penuh** (timer saja, bisa keluar dengan Esc). Saat timer aktif, panel mengambang tersedia di seluruh halaman area login dan dapat digeser dengan pegangan; panel menampilkan waktu berjalan dan sisa waktu, serta kontrol jeda/lanjut. Timer memakai waktu berakhir sehingga tetap berjalan saat pindah halaman dan tersinkron antar-tab; durasi awal mengikuti target harian. Saat waktu habis, timer membunyikan alarm. Sesi fokus selesai memberi +20 XP sekali per sesi, dan datanya terpisah per akun user.
- **Growth**: companion, skill passport, pencapaian, streak, curiosity box, dan ringkasan belajar.

### Sosial

- **Friends** (`/app/friends`): direktori semua akun user (akun admin disembunyikan), kirim/batalkan permintaan, terima/tolak permintaan masuk, dan badge pesan belum dibaca di kartu teman. Tampilan memakai 4 tab penuh: **Temanmu, Cari teman, Permintaan, Pesan**.
- **Chat user↔user** (`/app/messages`): percakapan dan pesan tersimpan di Supabase dengan RLS, update realtime, serta badge jumlah pesan belum dibaca.
- Permintaan pertemanan dan pesan masuk memunculkan notifikasi aplikasi/browser dan memperbarui halaman otomatis.
- Profil teman menampilkan statistik asli, profil study room, duel pengetahuan, dan leaderboard.

### Personalisasi, Pencarian, dan Pengaturan

- Tema terang, gelap, atau sistem.
- Warna aksen kustom dengan pemeriksaan kontras.
- Densitas tampilan dan gaya latar.
- Pencarian global untuk topik, game, quest, dan **pengguna terdaftar**; ikon pencarian di navbar bisa diklik dan hasil mengikuti kata kunci di URL.
- Semua dropdown bawaan diganti komponen select kustom bertema (popover, centang pilihan aktif, tutup dengan Esc/klik luar).
- Tema user dan admin **terpisah** (`evenlyns-store` vs `evenlyns-admin-theme`), masing-masing menyimpan mode, aksen, densitas, dan gaya latar sendiri.
- Warna bar atas browser/mobile dan judul PWA mengikuti aksen tema melalui `meta theme-color` dan manifest dinamis di service worker.
- Notifikasi (lonceng menampilkan jumlah belum dibaca, hilang setelah ditandai dibaca), profil, keamanan, dan pengaturan akun. Form lupa password mengirim email yang sudah ditata.

### PWA dan Notifikasi

- **Installable PWA**: manifest, ikon 192/512 dan maskable, service worker, serta prompt "Pasang Evenlyns" di browser yang mendukung.
- **Offline shell**: halaman utama dan aset inti di-cache agar aplikasi tetap terbuka saat koneksi terputus.
- **Notification Center**: daftar notifikasi dibangun dari aktivitas nyata (streak, modul, kuis, reward), bukan data contoh, dengan status baca yang tersimpan.
- **Notifikasi browser**: pengguna bisa memberi izin dari Settings; pengingat muncul saat ada kemajuan belajar meski aplikasi tertutup. Klik notifikasi membuka halaman terkait.
- Preferensi notifikasi per kategori tersimpan di perangkat (scope admin terpisah dari user).
- Notification Center dan halaman Friends auto-refresh via realtime dengan fallback polling 12 detik; badge merah hanya muncul jika ada notifikasi belum dibaca.

### Admin / CMS Konten

Area admin dipisah dari akun user dan punya dashboard sendiri. Sesi login admin disimpan terpisah (`evenlyns-admin-auth`) sehingga login admin tidak membuat akun user ikut masuk; email admin juga ditolak di halaman masuk/daftar user.

- **Login admin**: `/admin/login` dengan email/password Supabase (field password punya toggel mata seperti login user). Hanya email dalam daftar `VITE_ADMIN_EMAILS` yang bisa masuk.
- Tema admin tersimpan terpisah dari user; mengubah tema di satu area tidak memengaruhi area lainnya.
- **Dashboard admin**: `/admin` berisi ringkasan pengguna, topik, kuis, dan pertanyaan.
- **Monitoring pengguna**: `/admin/users` menampilkan jumlah pengguna terdaftar, status onboarding, aktivitas tujuh hari terakhir, pencarian, dan filter pengguna.
- **Profil admin**: `/admin/profile` untuk mengubah nama, username, bio, dan foto profil; avatar gambar disimpan sebagai data URL base64 hasil kompresi kanvas (SVG ditolak).
- **Pengaturan admin**: `/admin/settings` berisi Akun, Penampilan, Notifikasi, Privasi data, Keamanan, Aksesibilitas, Layanan Terhubung, dan Bantuan. Preferensi notifikasi admin tersimpan terpisah dari user.
- Sidebar admin mengikuti pola sidebar pengguna: bagian yang bisa diciutkan, mode sidebar ringkas, drawer mobile, navigasi bawah, dan menu akun.
- **Kelola konten**: `/admin/content` untuk mengelola topik, modul pembelajaran, dan kuis, lengkap dengan filter jalur, pencarian, pagination, ekspor soal ke XLSX, unduh template bergaya Evenlyns, dan impor soal dari template tersebut.
- Topik bisa ditambah, diubah, atau dihapus, termasuk jalur, kelas, kesulitan, durasi, dan daftar modul.
- Kuis bisa ditambah, diubah, atau dihapus, termasuk pertanyaan, empat pilihan jawaban, kunci jawaban, dan pembahasan.
- Perubahan langsung dipakai Explore, Dashboard, Journey, Learning, Quiz, Search, Topic Detail, Universe Detail, Profile, dan Growth.
- Tombol **Kembalikan bawaan** mengembalikan seluruh konten ke versi awal.

---

## Sistem Tema dan Identitas Visual

- Default: **light mode biru** dengan aksen `#4E85FD`.
- Warna aksen pengguna diterapkan ke tombol, progress, sidebar, kartu, latar SVG, dan animasi.
- Dark mode tidak memakai palet statis: warna background, surface, line, dan teks diturunkan dari aksen yang dipilih.
- Halaman publik (landing, masuk, daftar) selalu kembali ke biru terang agar identitas produk konsisten.
- Avatar, ilustrasi pulau, dan latar halaman adalah SVG original yang disimpan di `public/assets/evenlyns/`.
- Animasi dibedakan per bagian: reveal mask di hero, stagger di fitur, pop dan rotasi di katalog, parallax di banner, sweep di kartu, serta popup api saat streak bertambah.

---

## Arsitektur dan Teknologi

| Lapisan | Teknologi |
|---|---|
| UI | React 19, TypeScript, Vite 7, React Router v7 |
| Styling | Tailwind CSS v4, CSS custom properties |
| State | Zustand dengan persist, TanStack Query |
| Form & validasi | react-hook-form, zod |
| Backend | Supabase Auth, PostgreSQL, Row Level Security |
| Visualisasi & ikon | Recharts, lucide-react |
| Testing | Vitest |
| Deployment | Vercel (SPA rewrite) |

Alur data singkat:

```text
UI (React)
  -> Zustand store (state pengguna, progres, tema, jalur aktif)
  -> backendSync -> Supabase (profiles, user_progress, quiz_results)
  -> localStorage sebagai fallback saat backend tidak dikonfigurasi
```

---

## Struktur Project

```text
src/
├── components/        AppShell, UI reusable, Illustrations, StreakPopup
├── data/              Katalog universe, topik, kuis, game, quest, materi
├── lib/               Supabase client, backend sync, validasi, util warna, jalur aktif
├── pages/             Halaman publik, auth, onboarding, dan /app/*
├── store/             Zustand store dengan persist
└── types/             Tipe domain

supabase/migrations/   Schema PostgreSQL dan RLS
public/assets/evenlyns/ Aset SVG original
scripts/               Utilitas pengembangan
screenshots/           Referensi visual
```

---

## Cara Menjalankan

### Prasyarat

- Node.js 20 atau lebih baru
- npm
- Supabase opsional untuk backend

### Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`.

Tanpa `.env.local`, aplikasi berjalan dengan data lokal dan `localStorage`.

### Build dan test

```bash
npm run build
npm test
npm run preview
```

Hasil build ada di `dist/`.

### Cara Penggunaan (untuk pengguna)

1. Daftar atau masuk (email/password atau Google), lalu cek email untuk verifikasi atau pemulihan kata sandi.
2. Selesaikan 7 langkah onboarding: fokus belajar, tujuan (maksimal 3), target harian, companion, dan tema.
3. Di Dashboard, lihat progres & target harian; klik **Mulai fokus** untuk membuka timer sesuai target, lalu lanjutkan materi dari kartu **Lanjutkan belajar**.
4. Jelajahi materi lewat Explore/Universe/Topic, baca modul, tulis catatan, simpan ke koleksi, lalu kerjakan kuis.
5. Gunakan game, quest, Journey, Growth, Friends/Chat, dan notifikasi untuk menjaga ritme belajar.
6. Atur tema, warna aksen, densitas, dan preferensi notifikasi lewat Settings/Personalization; admin memakai area terpisah di `/admin`.

---

## Backend Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Jalankan `supabase/migrations/0001_initial.sql` di SQL Editor.
3. Salin `.env.example` menjadi `.env.local`:

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
```

4. Restart dev server.
5. Aktifkan Google provider di **Authentication → Providers** bila ingin login Google.
6. Tambahkan URL aplikasi ke **Authentication → URL Configuration → Redirect URLs**, termasuk `**/reset-password`.
7. Untuk tampilan email reset yang sesuai identitas Evenlyns, salin isi `supabase/email-templates/recovery.html` ke **Authentication → Email Templates → Recovery**. Template memakai variabel Supabase `{{ .Email }}`, `{{ .ConfirmationURL }}`, dan `{{ .SiteURL }}`, serta logo SVG bawaan project. Sebagian klien email tidak merender SVG; ganti blok `<svg>` dengan `<img src="https://nalarin-seven.vercel.app/icons/icon-192.png" width="38" height="38" alt="Evenlyns" />` bila perlu.

Tabel utama:

| Tabel | Fungsi |
|---|---|
| `profiles` | Identitas, onboarding, tema, companion, XP, level, streak |
| `user_progress` | Lesson selesai, bookmark, catatan, reward, aktivitas |
| `quiz_results` | Riwayat kuis dan skor |

Semua tabel menggunakan Row Level Security sehingga pengguna hanya mengakses data sendiri. Sinkronisasi terjadi saat login dan saat state berubah, dengan debounce untuk menulis ke database.

Untuk halaman **Monitoring Pengguna**, jalankan juga `supabase/migrations/0002_admin_users.sql`. Migrasi ini membuat tabel `public.admin_emails` dan fungsi `public.admin_list_users()` yang hanya bisa dipanggil email admin; daftar pengguna tidak bisa dibaca akun biasa. Email admin harus ditambahkan ke `VITE_ADMIN_EMAILS` **dan** ke `public.admin_emails`. Tanpa Supabase, halaman pengguna menampilkan pesan bahwa backend belum dikonfigurasi (bukan data contoh).

Untuk **Friends**, jalankan `supabase/migrations/0003_friends.sql`. Migrasi ini membuat `friend_requests`, `friends`, fungsi `list_friend_candidates()` (semua akun user tampil, akun admin disembunyikan), `accept_friend_request()`, dan `remove_friendship()`. Permintaan masuk tampil di akun tujuan **dan di Notification Center**; setelah diterima, kedua akun saling tersimpan sebagai teman. RLS membatasi setiap akun hanya melihat dan mengubah data yang berkaitan dengan dirinya.

Untuk **Chat antar user**, jalankan `supabase/migrations/0004_messages.sql`. Tabel `messages` menyimpan pesan privat dengan RLS: hanya pengirim dan penerima yang bisa membaca, hanya pengirim yang bisa menulis. Daftar percakapan dan isi chat diambil langsung dari tabel tersebut, bukan data contoh. Migrasi 0004 juga menambahkan `friend_requests`, `friends`, dan `messages` ke publikasi `supabase_realtime`; jalankan ulang migrasi ini jika notifikasi realtime belum aktif.

---

## Pengujian dan Kualitas

- `npm test` menjalankan Vitest untuk validasi form autentikasi.
- `npm run build` menjalankan `tsc --noEmit` lalu build produksi.
- Build dan test dijalankan setelah setiap perubahan fitur.
- Tidak ada data dummy pada UI: angka berasal dari store atau database.
- Reward memakai idempotency key agar tidak bisa diklaim dua kali.
- Error autentikasi digeneralisasi supaya tidak membocorkan keberadaan email.

---

## Deployment

Aplikasi di-hosting di [nalarin-seven.vercel.app](https://nalarin-seven.vercel.app).

Konfigurasi `vercel.json` sudah menyiapkan rewrite SPA ke `index.html` dan header keamanan dasar. Untuk deploy:

1. Hubungkan repository ke Vercel.
2. Tambahkan environment variable `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
3. Set build command `npm run build` dan output directory `dist`.
4. Pastikan redirect URL Supabase memuat domain produksi.

---

## Catatan Keamanan

- Jangan menyimpan service role key di frontend.
- Google Client Secret tidak boleh masuk repository; gunakan environment variabel di layanan backend bila diperlukan.
- Rotasi Client Secret Google sebelum produksi jika pernah terekspos.
- Gunakan HTTPS di produksi.
- Session Supabase tersimpan di localStorage saat "Ingat saya" dicentang, atau sessionStorage saat tidak dicentang.

---

## Keterbatasan dan Pengembangan Lanjutan

- Friends dan chat sudah memakai data Supabase nyata, tetapi study room dan leaderboard masih memakai data contoh untuk entitas pendukungnya.
- Kuis dan modul hasil CMS masih disimpan di perangkat yang mengedit, belum tersinkron lintas akun.

Evenlyns dirancang modular sehingga bagian-bagian tersebut dapat ditambahkan tanpa mengubah fondasi aplikasi.
