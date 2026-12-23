<p align="center">
  <img src="public/logo/finara-mark.png" alt="Logo Finara AI" width="84">
</p>

<h1 align="center">Finara AI</h1>

<p align="center">
  Aplikasi web keuangan pribadi berbasis AI.<br>
  Catat transaksi dengan satu kalimat, scan struk, atur budget, dan tanya AI soal keuanganmu.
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

> **In English:** Finara AI is an AI-powered personal finance web app. Log transactions in plain language, scan receipts, set budgets, track bills, and ask questions about your own spending. Built with Next.js, Supabase, Prisma, and Google Gemini. The interface is available in Indonesian and English.

## Daftar isi

- [Tentang proyek](#tentang-proyek)
- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Cara kerja](#cara-kerja)
- [Menjalankan di komputer sendiri](#menjalankan-di-komputer-sendiri)
- [Variabel lingkungan](#variabel-lingkungan)
- [Perintah](#perintah)
- [Struktur folder](#struktur-folder)
- [Keamanan dan privasi](#keamanan-dan-privasi)
- [Deploy](#deploy)
- [Rencana berikutnya](#rencana-berikutnya)
- [Lisensi](#lisensi)

## Tentang proyek

Mencatat keuangan sering berhenti di tengah jalan karena mengisi form terasa merepotkan. Finara AI memangkas langkah itu: cukup tulis "makan siang 25 ribu" atau potret struknya, lalu AI mengisi jumlah dan kategorinya.

Prinsip utamanya: **semua angka dihitung oleh kode dan database, bukan oleh AI.** Gemini hanya memahami kalimat, membaca struk, dan menjelaskan hasil perhitungan.

Finara AI hanya mencatat dan menganalisis. Aplikasi ini tidak terhubung ke rekening bank dan tidak bisa mengirim uang.

Proyek ini dibuat untuk pemakaian pribadi dan portofolio.

## Fitur

### Pencatatan

- **Catat dengan kalimat.** Transaksi, tagihan baru, dan pelunasan tagihan bisa dicatat dari satu kalimat.
- **Scan struk.** Kamera terbuka langsung dari aplikasi. Total dan kategorinya dibaca oleh Gemini.
- **Form manual** dengan saran kategori dari AI.
- **Kategori kustom** dengan emoji dan warna.

### Perencanaan

- **Budget bulanan** per kategori, lengkap dengan jatah per hari dan peringatan saat hampir habis.
- **Tabungan** dengan catatan setoran dan penarikan.
- **Tagihan rutin dan cicilan** dengan penghitung tenor, misalnya cicilan ke-6 dari 24.
- **Email pengingat** untuk tagihan yang jatuh tempo dalam 3 hari atau sudah terlambat.

### Analisis

- **Tanya AI.** Tanya jawab soal pengeluaran, budget, tabungan, dan tagihan berdasarkan data sendiri.
- **Statistik** bulanan per kategori. Perbandingan antar bulan bisa ditanyakan ke AI.

### Akun dan data

- Masuk dengan email atau Google, dengan verifikasi kode 6 angka saat mendaftar.
- Kunci PIN 4 angka.
- Ekspor CSV serta cadangan dan pemulihan lewat Google Drive.
- Bahasa Indonesia dan Inggris, mode terang dan gelap, tampilan HP dan desktop.

## Teknologi

| Bagian | Teknologi |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Actions), React 19, TypeScript |
| Tampilan | Tailwind CSS 4, Bootstrap Icons |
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
  N -->|kalimat, foto struk, pertanyaan| G[Gemini]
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

Jika model utama penuh atau kuotanya habis, permintaan dialihkan ke model Gemini cadangan.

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
npm install --ignore-scripts
npx prisma generate
```

**2. Siapkan variabel lingkungan**

Salin `.env.example` menjadi `.env.local`, lalu isi nilainya. Penjelasannya ada di [Variabel lingkungan](#variabel-lingkungan).

**3. Buat tabel di database baru**

```bash
npx prisma db push
```

**4. Aktifkan Row Level Security**

Langkah ini wajib. Tanpa RLS, tabel bisa dibaca lewat API publik Supabase. Jalankan di **Supabase > SQL Editor**:

```sql
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;
```

Tidak perlu membuat policy, karena aplikasi mengakses data hanya lewat server.

**5. Atur email verifikasi**

Di **Supabase > Authentication > Email Templates > Confirm signup**, tampilkan kode dengan `{{ .Token }}`, karena aplikasi meminta kode 6 angka.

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
| `GOOGLE_CLIENT_ID` | Tidak | Cadangan ke Google Drive |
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
| `npm run icons` | Membuat ulang berkas ikon |

## Struktur folder

```text
prisma/schema.prisma      Skema database
public/                   Logo dan ikon
scripts/                  Pemeriksa terjemahan dan pembuat ikon
src/
  app/
    (app)/                Halaman setelah login: beranda, transaksi, statistik, chat, profil
    api/                  Chat, ekspor CSV, Google Drive, dan jadwal pengingat
    login, signup, pin    Masuk, daftar, dan kunci PIN
  components/             Komponen yang dipakai bersama
  lib/
    ai/                   Gemini: baca kalimat, baca struk, chat, dan tool
    finance/              Perhitungan, budget, cicilan, pengingat, ekspor, dan pemulihan
    i18n/                 Terjemahan Indonesia dan Inggris
    supabase/             Koneksi Supabase Auth
  proxy.ts                Menyegarkan sesi dan mengarahkan tamu ke halaman masuk
vercel.json               Lokasi server dan jadwal pengingat
```

## Keamanan dan privasi

- **Data terpisah per pengguna.** ID pengguna selalu diambil dari sesi login, tidak pernah dari input browser atau jawaban AI.
- **Akses langsung ke tabel ditutup.** RLS aktif tanpa policy. Prisma melewati RLS, jadi setiap query wajib menyaring `userId`.
- **PIN tidak disimpan apa adanya.** Yang tersimpan hanya hash PBKDF2 beserta salt. Setelah 5 kali salah, percobaan ditolak selama 15 menit.
- **Data kartu dibatasi.** Hanya nama pemegang, merek, dan 4 angka terakhir yang disimpan.
- **Akses Google Drive minimal.** Aplikasi hanya bisa membuka berkas yang dibuatnya sendiri, dan token disimpan terenkripsi.
- **Kunci rahasia hanya ada di server.**
- **Pemakaian AI dibatasi per pengguna** supaya kuota tidak habis: 30 pesan chat per hari, serta 50 pencatatan per hari untuk kalimat dan scan struk.

Kalimat, foto struk, dan pertanyaan yang memakai fitur AI dikirim ke Google Gemini untuk diproses.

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

## Rencana berikutnya

- [ ] Uji akurasi AI dengan 50 sampai 100 contoh kalimat dan pertanyaan
- [ ] Tes otomatis untuk perhitungan keuangan

## Lisensi

Kode ini dibagikan sebagai portofolio dan belum memakai lisensi terbuka. Silakan membaca dan mempelajarinya. Untuk memakai ulang atau menyebarkannya, minta izin dulu kepada pemilik repo.
