<p align="center">
  <img src="public/logo/finara-mark.png" alt="Logo Finara AI" width="84">
</p>

<h1 align="center">Finara AI</h1>

<p align="center">
  Aplikasi web keuangan pribadi berbasis AI.<br>
  Catat transaksi dengan satu kalimat, scan struk, impor mutasi, kejar target, dan konsultasi soal keuanganmu.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Supabase-Postgres-3FCF8E?logo=supabase&logoColor=white" alt="Supabase Postgres">
  <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma&logoColor=white" alt="Prisma 7">
  <img src="https://img.shields.io/badge/Google-Gemini-8E75B2?logo=googlegemini&logoColor=white" alt="Google Gemini">
</p>

> **In English:** Finara AI is an AI-powered personal finance web app. Log transactions in plain language, scan receipts, import bank statements, let AI draft your budget, save toward goals, track bills, and get advice based on your own records. Built with Next.js, Supabase, Prisma, and Google Gemini, with a responsive Liquid Glass interface in Indonesian and English.

<p align="center">
  <img src="docs/tampilan/desktop-dan-hp.webp" alt="Beranda Finara AI di desktop dan di HP" width="900">
</p>

## Daftar isi

- [Tentang proyek](#tentang-proyek)
- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Cara kerja](#cara-kerja)
- [Tampilan](#tampilan)
- [Menjalankan di komputer sendiri](#menjalankan-di-komputer-sendiri)
- [Variabel lingkungan](#variabel-lingkungan)
- [Perintah](#perintah)
- [Struktur folder](#struktur-folder)
- [Keamanan dan privasi](#keamanan-dan-privasi)
- [API untuk aplikasi HP](#api-untuk-aplikasi-hp)
- [Deploy](#deploy)
- [Pemeliharaan](#pemeliharaan)
- [Rencana berikutnya](#rencana-berikutnya)
- [Lisensi](#lisensi)

## Tentang proyek

Mencatat keuangan sering berhenti di tengah jalan karena mengisi form terasa merepotkan. Finara AI memangkas langkah itu: cukup tulis "makan siang 25 ribu" atau potret struknya, lalu AI mengisi jumlah dan kategorinya.

Prinsip utamanya: **semua angka dihitung oleh kode dan database, bukan oleh AI.** Gemini hanya memahami kalimat, membaca struk dan mutasi, dan menjelaskan hasil perhitungan.

Finara AI hanya mencatat dan menganalisis. Aplikasi ini tidak terhubung ke rekening bank dan tidak bisa mengirim uang.

Proyek ini dibuat untuk pemakaian pribadi dan portofolio.

## Fitur

### Pencatatan

- **Catat transaksi pakai AI.** Ketik sampai 10 transaksi sekaligus, termasuk tagihan baru, pelunasan tagihan, dan setoran tabungan. Kategorinya dipilih otomatis.
- **Scan struk.** Di HP, kamera terbuka langsung dari tombol tengah. Di desktop, pilih berkas fotonya. Total, tanggal, dan kategorinya dibaca oleh Gemini, dan struk yang sepertinya sudah tercatat diberi tanda.
- **Impor mutasi.** Unggah e-statement PDF atau tangkapan layar mutasi dari aplikasi bank dan dompet digital. Yang sudah tercatat dan pindahan antar rekening sendiri dilewati, dan semuanya diperiksa dulu sebelum disimpan.
- **Form manual** dengan saran kategori dari AI. Semua catatan bisa diubah lagi dari Riwayat.
- **Sumber dana.** Pilih tunai, bank, dompet digital, atau kartu saat mencatat. Riwayat menunjukkan cara bayarnya, misalnya QRIS GoPay atau Transfer BCA, lengkap dengan logonya.
- **Kategori** dengan emoji. Bisa menambah kategori sendiri, lengkap dengan emoji pilihan.

### Perencanaan

- **Budget bulanan** per kategori yang berlanjut otomatis tiap bulan, lengkap dengan jatah per hari dan peringatan saat hampir habis. AI bisa menyusunkan usulannya dari kebiasaan belanja, tagihan, dan target.
- **Target finansial** seperti dana darurat atau liburan, dengan setoran per bulan yang dihitung otomatis dari tenggatnya.
- **Tabungan** dengan catatan setoran dan penarikan, terbagi menjadi tabungan umum dan isi tiap target.
- **Tagihan rutin dan cicilan** dengan penghitung tenor, misalnya cicilan ke-6 dari 24.
- **Email pengingat** untuk tagihan yang jatuh tempo dalam 3 hari atau sudah terlambat.

### Analisis

- **Sorotan di Beranda** yang mengikuti keadaan keuangan, misalnya uang yang akan kurang, budget yang cepat habis, atau belanja yang naik dari bulan lalu.
- **Skor Cash Flow** dari 0 sampai 100, dinilai dari perbandingan pengeluaran dengan pemasukan, arah belanja, beban tagihan, dan dana cadangan. Tiap bagian menunjukkan langkah untuk memperbaikinya.
- **Cek Finansial mingguan.** Ringkasan tujuh hari terakhir dari AI, diperbarui setiap Senin bila ada minimal 5 transaksi.
- **Konsultan Keuangan.** Saran per topik, misalnya dana darurat atau melunasi utang. Langkahnya bisa langsung dipasang menjadi budget atau target.
- **Laporan keuangan** bulanan yang bisa disimpan sebagai PDF atau CSV.
- **Tanya AI.** Tanya jawab soal pengeluaran, budget, tabungan, target, dan tagihan berdasarkan data sendiri. Pertanyaannya bisa diucapkan, dan jawabannya bisa dibacakan.
- **Statistik** bulanan untuk pengeluaran, pemasukan, tagihan, dan tabungan. Perbandingan antar bulan bisa ditanyakan ke AI.

### Akun dan data

- Masuk dengan email atau Google, dengan verifikasi kode 6 angka saat mendaftar.
- Kunci PIN 4 angka.
- Ekspor CSV serta cadangan dan pemulihan lewat Google Drive.
- Bahasa Indonesia dan Inggris, termasuk jawaban AI dan isi chat sebelumnya.
- Mode terang dan gelap.
- Bisa dipasang di HP seperti aplikasi, dengan ikon sendiri dan layar penuh. Tetap butuh internet untuk dipakai.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| Tampilan | Tailwind CSS 4, React View Transitions, Bootstrap Icons |
| Database | PostgreSQL di Supabase, Prisma 7 |
| Login | Supabase Auth (email dan Google OAuth) |
| AI | Google Gemini (function calling, keluaran JSON terstruktur, baca gambar) |
| Validasi | Zod |
| Email | Resend |
| Cadangan | Google Drive API |
| Hosting | Vercel (termasuk Cron Jobs) |

## Cara kerja

```mermaid
flowchart LR
  U[Pengguna] --> N[Next.js di Vercel]
  N -->|sesi login| A[Supabase Auth]
  N -->|Prisma| D[(PostgreSQL)]
  N -->|kalimat, struk, mutasi, pertanyaan| G[Gemini]
  G -->|minta data lewat tool| N
  C[Vercel Cron] -->|setiap hari| N
  N -->|pengingat| R[Resend]
  N -->|cadangan| V[Google Drive]
```

**Mencatat dengan kalimat atau struk**

1. Kalimat atau foto dikirim ke Gemini dengan skema JSON yang tetap.
2. Hasilnya diperiksa lagi dengan Zod: jumlah, jenis transaksi, dan kategori harus sah.
3. Data yang lolos disimpan ke database. Foto struk tidak disimpan.

**Tanya AI**

1. Gemini memilih tool yang diperlukan, misalnya ringkasan bulan atau status budget.
2. Server menjalankan tool itu dengan query yang selalu dibatasi pada pengguna yang sedang login.
3. Gemini menjelaskan hasilnya. Angkanya berasal dari query, bukan perkiraan model.

**Budget, Cek Finansial, dan Konsultan**

1. Server menghitung keadaan keuangannya: pemasukan dan pengeluaran rutin, tagihan, budget, target, dan sisa uang.
2. Gemini menulis usulan atau saran dari angka itu dengan skema JSON yang tetap.
3. Nominal usulannya diperiksa dan dibatasi oleh kode. Tidak ada yang berubah sebelum pengguna menekan tombolnya.

Jika model utama penuh atau kuotanya habis, permintaan dialihkan ke model Gemini cadangan.

## Tampilan

Temanya **Liquid Glass**: latar bercahaya lembut, kartu tembus pandang, serta menu dan dialog dari kaca buram. Warna, bahan kaca, dan kurva geraknya didefinisikan sebagai token di `src/app/globals.css`, jadi mode terang dan gelap memakai komponen yang sama.

| Beranda | Catat transaksi | Riwayat |
| :---: | :---: | :---: |
| <img src="docs/tampilan/beranda.webp" alt="Beranda: sisa bulan ini, pengeluaran 7 hari, pengingat tagihan, dan sorotan" width="230"> | <img src="docs/tampilan/catat.webp" alt="Catat transaksi dengan kalimat atau scan struk" width="230"> | <img src="docs/tampilan/riwayat.webp" alt="Riwayat transaksi lengkap dengan cara bayar dan logo sumber dananya" width="230"> |
| **Statistik** | **Sumber dana** | **Tanya AI** |
| <img src="docs/tampilan/statistik.webp" alt="Statistik pengeluaran per minggu dan per kategori" width="230"> | <img src="docs/tampilan/sumber-dana.webp" alt="Daftar bank, dompet digital, dan kartu dengan pengeluaran bulan ini" width="230"> | <img src="docs/tampilan/tanya-ai.webp" alt="Tanya AI menjawab pertanyaan dari data transaksi sendiri" width="230"> |

<p align="center">
  <img src="docs/tampilan/mode-gelap.webp" alt="Mode gelap: Statistik di desktop dan Tanya AI di HP" width="900">
</p>

Semua gambar memakai data contoh. Jawaban di Tanya AI adalah jawaban asli dari Gemini.

- **Responsif.** Diperiksa pada lebar 320, 360, 390, 768, dan 1280 piksel. HP memakai menu bawah, layar lebar memakai menu di atas.
- **Halus tanpa membebani HP.** Halaman berganti dengan View Transitions, dan efek blur hanya dipakai pada lapisan yang benar-benar dilewati isi halaman.
- **Bisa dipakai semua orang.** Kontras teks mengikuti batas WCAG AA dan fokus keyboard selalu terlihat. Animasi dan efek tembus pandang dikurangi bila perangkat memintanya.
- **Tahan koneksi putus.** Formulir menampilkan pesan di tempatnya dan isiannya tidak hilang.

## Menjalankan di komputer sendiri

### Yang dibutuhkan

- Node.js 22.12 atau lebih baru
- Project [Supabase](https://supabase.com)
- API key Gemini dari [Google AI Studio](https://aistudio.google.com/apikey)

### Langkah

**1. Unduh kode dan pasang paketnya**

```bash
git clone <alamat-repo-ini>
cd finara-ai
npm install
```

**2. Siapkan variabel lingkungan**

Salin `.env.example` menjadi `.env.local`, lalu isi nilainya. Penjelasannya ada di [Variabel lingkungan](#variabel-lingkungan).

**3. Buat tabel di database baru**

```bash
npx prisma db push
```

**4. Tutup akses langsung ke tabel**

Langkah ini wajib. Tanpa Row Level Security (RLS), tabel bisa dibaca lewat API publik Supabase. Izin bawaan untuk API itu juga dicabut. Jalankan di **Supabase > SQL Editor**:

```sql
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

revoke all on all tables in schema public from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
```

Tidak perlu membuat policy, karena aplikasi mengakses data hanya lewat server.

**5. Atur email verifikasi**

Di **Supabase > Authentication > Email Templates > Confirm signup**, tampilkan kode dengan `{{ .Token }}`, karena aplikasi meminta kode 6 angka. Lakukan hal yang sama di template **Reset password** kalau aplikasi HP dipakai.

**6. Jalankan**

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000), lalu daftar akun.

## Variabel lingkungan

| Nama | Wajib | Kegunaan |
| --- | :---: | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Ya | Alamat project Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Ya | Kunci publik Supabase (anon atau publishable), jangan isi dengan secret key |
| `DATABASE_URL` | Ya | Koneksi pooler mode transaksi, port 6543, dipakai aplikasi |
| `DIRECT_URL` | Ya | Koneksi port 5432, dipakai Prisma CLI |
| `GEMINI_API_KEY` | Ya | Kunci API Gemini |
| `GEMINI_MODEL` | Tidak | Model utama. Ada nilai bawaan kalau dikosongkan |
| `RESEND_API_KEY` | Tidak | Mengirim email pengingat tagihan |
| `EMAIL_FROM` | Tidak | Alamat pengirim email |
| `APP_URL` | Tidak | Alamat aplikasi untuk tombol di dalam email |
| `CRON_SECRET` | Tidak | Kunci untuk `/api/cron/reminders`. Wajib kalau pengingat email dipakai |
| `GOOGLE_CLIENT_ID` | Tidak | Cadangan ke Google Drive. Aktifkan juga Google Drive API di project Google Cloud yang sama |
| `GOOGLE_CLIENT_SECRET` | Tidak | Cadangan ke Google Drive |

Login dengan Google diatur terpisah di **Supabase > Authentication > Providers**.

> Jangan pernah menyimpan `.env.local` ke Git. Berkas itu sudah dikecualikan lewat `.gitignore`.

## Perintah

| Perintah | Kegunaan |
| --- | --- |
| `npm run dev` | Menjalankan server pengembangan |
| `npm run build` | Membuat versi produksi |
| `npm start` | Menjalankan hasil build |
| `npm run lint` | Memeriksa gaya dan kesalahan kode |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm run i18n` | Memeriksa kelengkapan terjemahan Inggris |
| `npm run icons` | Membuat ulang ikon dari paket Bootstrap Icons |

## Struktur folder

```text
docs/tampilan/            Gambar aplikasi untuk README
prisma/schema.prisma      Skema database
public/                   Logo dan ikon aplikasi, logo sumber dana, dan halaman tanpa koneksi
scripts/                  Pemeriksa terjemahan dan pembuat ikon
src/
  app/
    (app)/                Halaman setelah login
      dashboard/          Beranda: sisa uang, menu fitur, sorotan, dan pengingat
      transactions/       Catat dan riwayat: kalimat, struk, mutasi, manual, tagihan, tabungan
      spending/           Statistik
      budget/, goals/     Budget dan target finansial
      report/, score/     Laporan bulanan dan Skor Cash Flow
      checkup/, consult/  Cek Finansial mingguan dan Konsultan Keuangan
      chat/               Tanya AI
      sources/            Bank, dompet digital, dan kartu
      account/            Profil, kategori, preferensi, ekspor, dan cadangan
    api/                  Chat, pesan suara, dan terjemahannya, ekspor CSV, Google Drive, jadwal pengingat, dan data untuk aplikasi HP
    onboarding, signup,   Perkenalan, daftar, pengaturan awal, masuk,
    setup, login, pin…    dan kunci PIN
    manifest.ts           Identitas aplikasi saat dipasang di HP
    globals.css           Tema: warna, bahan kaca, dan gerak
  components/             Komponen yang dipakai bersama
  lib/
    ai/                   Gemini: baca kalimat, struk, dan mutasi, usulan budget, saran, chat, suara, dan tool
    finance/              Perhitungan, sorotan, budget, target, skor, cicilan, laporan, ekspor, dan pemulihan
    i18n/                 Terjemahan Indonesia dan Inggris
    supabase/             Koneksi Supabase Auth
  proxy.ts                Sesi login, Content-Security-Policy, dan pengalihan tamu
vercel.json               Lokasi server dan jadwal pengingat
```

## Keamanan dan privasi

- **Data terpisah per pengguna.** ID pengguna selalu diambil dari sesi login, tidak pernah dari input browser atau jawaban AI.
- **Akses langsung ke tabel ditutup.** RLS aktif tanpa policy, dan API publik Supabase tidak punya izin ke tabel mana pun. Prisma melewati RLS, jadi setiap query wajib menyaring `userId`.
- **Skrip asing ditolak browser.** Setiap halaman dikirim dengan Content-Security-Policy yang memakai kode acak baru (nonce), ditambah header pelindung lain di `next.config.ts`.
- **Data keuangan tidak ditinggal di HP.** Service worker hanya menyimpan halaman "tidak ada koneksi", bukan isi halaman lain.
- **Sesi tidak bisa dibaca JavaScript.** Cookie-nya `HttpOnly`, `Secure`, dan `SameSite=Lax`. Aksi yang dikirim dari situs lain ditolak.
- **PIN tidak disimpan apa adanya.** Yang tersimpan hanya hash PBKDF2 beserta salt. Mengubah PIN atau password harus memasukkan PIN yang sekarang. Setelah 5 kali salah, percobaan ditolak selama 15 menit.
- **Data sumber dana dibatasi.** Hanya nama, jenis, dan 4 angka terakhir kartu yang disimpan. Nomor rekening, nomor kartu lengkap, dan CVC tidak pernah diminta.
- **Akses Google Drive minimal.** Aplikasi hanya bisa membuka berkas yang dibuatnya sendiri, dan token disimpan terenkripsi (AES-GCM).
- **Kunci rahasia hanya ada di server.**
- **Pemakaian AI dibatasi per pengguna** supaya kuota tidak habis: 30 pesan chat, 30 pesan suara, 50 pencatatan lewat kalimat dan scan struk, 10 mutasi, 10 usulan budget, 10 konsultasi, 5 Cek Finansial, 60 saran kategori, serta 20 terjemahan isi chat per hari.

Kalimat, foto struk, berkas mutasi, rekaman suara, pertanyaan, dan ringkasan keuangan yang memakai fitur AI dikirim ke Google Gemini untuk diproses. Foto, berkas mutasi, dan rekaman suara tidak disimpan oleh Finara.

## API untuk aplikasi HP

Versi React Native-nya, di repo terpisah, memakai data yang sama lewat `/api/mobile`. Setiap permintaan membawa token login Supabase di `Authorization`. Kalau PIN dipasang, permintaan juga membawa token PIN di `X-Unlock`. Bahasa jawabannya mengikuti `X-Locale`.

| Alamat | Kegunaan |
| --- | --- |
| `home`, `stats` | Isi Beranda dan Statistik |
| `transactions`, `quick-add`, `receipt` | Riwayat, catat manual, catat lewat kalimat, dan scan struk |
| `bills`, `savings`, `budgets`, `sources` | Tagihan, tabungan, budget, dan sumber dana |
| `chat` | Tanya AI, pesan suara, chat baru, dan terjemahan chat lama |
| `account`, `categories`, `pin`, `password` | Data diri, preferensi, kategori, PIN, dan password |
| `options`, `faq` | Pilihan formulir dan isi Bantuan |
| `unlock`, `forgot-pin` | Membuka kunci PIN dan lupa PIN |

Aturan pencatatannya satu untuk web dan HP, di `src/lib/finance`. Penjelasan isian setiap alamat ada di awal berkas `route.ts` masing-masing.

## Deploy

Proyek ini disiapkan untuk Vercel.

1. Impor repo ini di Vercel lewat **Add New > Project**.
2. Isi variabel lingkungan untuk Production.
3. Klik **Deploy**.
4. Isi `APP_URL` dengan alamat yang didapat, lalu deploy ulang.
5. Daftarkan alamat itu di:
   - **Supabase > Authentication > URL Configuration**: Site URL, dan `<alamat>/**` di Redirect URLs.
   - **Google Cloud > Clients**: `<alamat>/api/drive/callback` di Redirect URI, kalau cadangan Drive dipakai.

Pengingat tagihan dijadwalkan di `vercel.json` setiap 00.00 UTC (07.00 WIB). Di paket gratis Vercel, waktunya bisa bergeser sampai 07.59 WIB. Lokasi server juga diatur di berkas itu, jadi sesuaikan dengan lokasi database.

## Pemeliharaan

- **Sebelum menyimpan perubahan**, jalankan `npm run typecheck`, `npm run lint`, `npm run i18n`, dan `npm run build`.
- **Versi** mengikuti [Semantic Versioning](https://semver.org/lang/id/) dan tampil di halaman Profil. Naikkan dengan `npm version patch`, `minor`, atau `major`.
- **Mengubah tabel** cukup lewat `prisma/schema.prisma` lalu `npx prisma db push`. Proyek ini tidak memakai berkas migrasi. Aktifkan RLS lagi untuk tabel baru.
- **`overrides` di `package.json`** menaikkan dua paket di dalam Prisma CLI (`effect` dan `mysql2`) ke versi yang celahnya sudah ditutup. Hapus setelah Prisma memakainya sendiri.

## Rencana berikutnya

- [ ] Uji akurasi AI dengan 50 sampai 100 contoh kalimat dan pertanyaan
- [ ] Tes otomatis untuk perhitungan keuangan

## Lisensi

Kode ini dibagikan sebagai portofolio dan belum memakai lisensi terbuka. Silakan membaca dan mempelajarinya. Untuk memakai ulang atau menyebarkannya, minta izin dulu kepada pemilik repo.

Logo bank, dompet digital, dan jaringan kartu di `public/brands` dan di gambar tampilan adalah milik perusahaannya masing-masing. Logo itu hanya dipakai untuk menandai sumber dana, bukan tanda kerja sama.
