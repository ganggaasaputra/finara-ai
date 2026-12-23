# Finara AI

> AI-powered personal finance web app: log transactions by chat, scan receipts, set budgets, and get bill reminders. Built with Next.js, Supabase, and Gemini.

Aplikasi pengelolaan keuangan berbasis AI, dibuat untuk pemakaian pribadi dan portofolio. Next.js (App Router) + Supabase (Auth + Postgres) + Prisma + Gemini (function calling), dideploy ke Vercel.

Prinsip: **semua angka dihitung SQL/kode** (`src/lib/finance/queries.ts`). Gemini hanya memanggil tool lalu menjelaskan hasilnya (`src/lib/ai/`).

## Fitur

- **Catat dengan kalimat**: tulis "makan siang 25rb", AI mengisi jumlah dan kategorinya. Bisa juga menambah tagihan atau menandainya lunas.
- **Scan struk**: foto struk dari kamera, total dan kategorinya dibaca Gemini.
- **Tanya AI**: tanya jawab soal pengeluaran, budget, tabungan, dan tagihan dari data sendiri.
- **Budget, tabungan, dan tagihan**, termasuk cicilan dan email pengingat jatuh tempo.
- **Kunci PIN**, login email atau Google, dan verifikasi kode lewat email.
- **Ekspor CSV dan cadangan ke Google Drive**, bisa dipulihkan lagi.
- Bahasa Indonesia dan Inggris, mode terang dan gelap, tampilan HP dan desktop.

## Setup

1. **Supabase**: buat project gratis. Ambil URL, anon key, dan connection string (pooler port 6543 untuk `DATABASE_URL`, port 5432 untuk `DIRECT_URL`).
2. **Gemini**: buat API key di [Google AI Studio](https://aistudio.google.com/apikey). Ada tier gratis; langganan Gemini Plus tidak mencakup API.
3. Salin `.env.example` menjadi `.env.local` lalu isi nilainya.
4. Buat tabel di Supabase: skema `prisma/schema.prisma` sudah diterapkan ke project lewat SQL (RLS aktif tanpa policy). Pada project baru, jalankan `npx prisma db push`. Jangan pakai `prisma migrate dev` pada database yang tabelnya sudah ada.
5. Install dan jalankan:

```bash
npm install --ignore-scripts
npx prisma generate
npm run dev
```

Buka http://localhost:3000, daftar akun, lalu catat transaksi dan coba menu **Tanya AI**.

> `.npmrc` menyalakan `legacy-peer-deps` karena ada konflik peer dependency pada scaffold. Jika `npm install` gagal di skrip `esbuild`, pakai `--ignore-scripts` seperti di atas.

## Struktur

```
prisma/schema.prisma          skema database
src/proxy.ts                  refresh sesi Supabase + redirect ke /login
src/lib/finance/queries.ts    semua perhitungan (selalu menyaring userId)
src/lib/ai/tools.ts           deklarasi + eksekutor tool Gemini (userId dari sesi, bukan dari model)
src/lib/ai/gemini.ts          loop function calling
src/app/api/chat/route.ts     endpoint chat (batas 30 pesan/hari/user)
src/app/(app)/                beranda, transaksi, statistik, chat, profil
```

## Keamanan

- Prisma terhubung langsung ke database dan **melewati RLS**. Karena itu setiap query wajib menyaring `userId`. Jangan menerima `userId` dari input klien atau argumen model.
- Untuk lapisan tambahan, aktifkan RLS di Supabase pada semua tabel (tanpa policy) agar akses lewat API publik Supabase tertutup.
- `GEMINI_API_KEY` hanya dipakai di server. Simpan di Environment Variables Vercel.

## Deploy ke Vercel

```bash
npx vercel@latest login
npx vercel@latest link      # sekali saja, menghubungkan folder ini ke project Vercel
npm run deploy
```

Sebelum deploy pertama, isi Environment Variables (Production) di dashboard Vercel dengan isi `.env.local`. `APP_URL` diisi alamat Vercel-nya. Setelah mengubah nilai, deploy ulang supaya terpakai.

Setelah alamatnya jadi, daftarkan di:

- Supabase > Authentication > URL Configuration: Site URL dan Redirect URLs (`<alamat>/**`).
- Google Cloud > Clients: Redirect URI `<alamat>/api/drive/callback` (untuk cadangan Drive).

Server dijalankan di Singapura (`regions` di `vercel.json`), sama dengan database Supabase.

### Email pengingat tagihan

`vercel.json` menjadwalkan `/api/cron/reminders` tiap 00:00 UTC (di paket gratis bisa bergeser sampai 07:59 WIB). Vercel mengirim `CRON_SECRET` sendiri di header Authorization. Pengguna menyalakannya di Profil > Preferensi.

## Roadmap

- Tes akurasi AI dengan 50-100 contoh pertanyaan.
