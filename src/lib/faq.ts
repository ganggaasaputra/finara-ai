import { tr } from "@/lib/i18n/translate";

// Tanya jawab tentang aplikasi. Dipakai halaman FAQ (Profil > FAQ) dan jadi bahan jawaban asisten.

export type FaqItem = { topic: string; q: string; a: string };

export const FAQ_TOPICS = [tr("Mencatat"), tr("Tabungan dan budget"), tr("Keamanan dan akun")] as const;

export const FAQ: FaqItem[] = [
  {
    topic: tr("Mencatat"),
    q: tr("Bagaimana cara mencatat transaksi?"),
    a: tr("Buka Beranda lalu tekan Catat transaksi dan tulis satu kalimat, misalnya “makan siang 25 ribu”. Kamu juga bisa mengisi form manual di halaman Transaksi."),
  },
  {
    topic: tr("Mencatat"),
    q: tr("Bisakah mencatat dari foto struk?"),
    a: tr("Bisa. Tekan tombol scan di tengah menu bawah atau Scan struk di Beranda, lalu potret struknya atau pilih foto dari galeri. Totalnya langsung tercatat, jadi periksa hasilnya dan hapus kalau salah baca."),
  },
  {
    topic: tr("Mencatat"),
    q: tr("Apa itu Catat bayar?"),
    a: tr("Di Beranda, Catat bayar menyimpan pembayaran yang sudah kamu lakukan: penerima, nominal, tujuan, dan cara bayar. Tidak ada uang yang dikirim oleh aplikasi."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Bagaimana tabungan dan tagihan bekerja?"),
    a: tr("Di Statistik, tab Tabungan mencatat setoran dan penarikanmu, dan tidak mengubah sisa bulan ini. Tab Tagihan menyimpan tagihan rutin dan cicilan. Tambahkan lewat form di tab itu, atau cukup tulis di Catat dengan kalimat, misalnya “kredit laptop 1.353.000 per bulan, tenor 12 bulan, setiap tanggal 12”. Tekan Bayar, atau tulis “bayar cicilan laptop”, untuk menandainya lunas dan mencatatnya sebagai pengeluaran. Keduanya hanya catatan, tidak ada uang yang dipindahkan."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Bagaimana mengatur budget?"),
    a: tr("Di Beranda, buka Atur budget, pilih kategori, isi batas bulan ini, lalu simpan. Jatah per hari dihitung dari sisa budget."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Apa arti Sisa bulan ini dan Tabungan?"),
    a: tr("Sisa bulan ini adalah pemasukan dikurangi pengeluaran pada bulan itu. Tabungan adalah saldo dari setoran dan penarikan yang kamu catat sendiri di tab Tabungan. Keduanya bukan saldo rekening bank."),
  },
  {
    topic: tr("Keamanan dan akun"),
    q: tr("Apakah aplikasi ini bisa mengirim uang atau membayar?"),
    a: tr("Tidak. Aplikasi ini hanya mencatat dan menganalisis keuangan."),
  },
  {
    topic: tr("Keamanan dan akun"),
    q: tr("Data kartu apa yang disimpan?"),
    a: tr("Hanya nama pemegang, jenis kartu, dan 4 angka terakhir. Nomor lengkap dan CVC tidak disimpan."),
  },
  {
    topic: tr("Keamanan dan akun"),
    q: tr("Lupa PIN, bagaimana?"),
    a: tr("Di layar PIN tekan Lupa PIN. Kamu akan keluar, lalu setelah masuk lagi PIN lama dihapus."),
  },
  {
    topic: tr("Keamanan dan akun"),
    q: tr("Lupa password, bagaimana?"),
    a: tr("Di halaman masuk tekan Lupa password dan ikuti tautan yang dikirim ke emailmu."),
  },
];
