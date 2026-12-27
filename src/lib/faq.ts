import { tr } from "@/lib/i18n/translate";

// Tanya jawab tentang aplikasi. Dipakai halaman FAQ (Profil > FAQ) dan jadi bahan jawaban asisten.

/** `onPhone` = jawaban untuk aplikasi HP, bila caranya berbeda dari web. */
export type FaqItem = { topic: string; q: string; a: string; onPhone?: string };

export const FAQ_TOPICS = [tr("Mencatat"), tr("Tabungan dan budget"), tr("Keamanan dan akun")] as const;

export const FAQ: FaqItem[] = [
  {
    topic: tr("Mencatat"),
    q: tr("Bagaimana cara mencatat transaksi?"),
    a: tr("Buka Transaksi dan tulis satu kalimat, misalnya “makan siang 25 ribu”. Kamu juga bisa membuka Isi manual di halaman yang sama. Catatan atau penerima yang terakhir dipakai tinggal ditekan, dan kategorinya ikut terpilih."),
  },
  {
    topic: tr("Mencatat"),
    q: tr("Bisakah mencatat dari foto struk?"),
    a: tr("Bisa. Tekan tombol scan di tengah menu bawah, atau Scan struk di Beranda kalau memakai komputer, lalu potret struknya atau pilih foto dari galeri. Totalnya langsung tercatat, jadi periksa hasilnya dan hapus kalau salah baca."),
  },
  {
    topic: tr("Mencatat"),
    q: tr("Bagaimana menandai pembayaran lewat bank, GoPay, atau tunai?"),
    a: tr("Tambahkan bank, dompet digital, atau kartumu di Profil > Kelola sumber dana. Setelah itu pilih sumbernya saat mencatat, dan untuk bank atau dompet digital pilih juga QRIS atau Transfer. Di riwayat, tulisannya muncul di bawah nominal dan bisa diketuk untuk diganti. Di Catat dengan kalimat, cukup sebut, misalnya “kopi 18 ribu pakai GoPay”."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Bagaimana tabungan dan tagihan bekerja?"),
    a: tr("Buka Transaksi. “Tambah tagihan atau cicilan” menyimpan tagihan bulananmu, dan “Setor atau tarik tabungan” mencatat tabungan tanpa mengubah sisa bulan ini. Daftarnya ada di Riwayat, bagian Tagihan dan Tabungan. Tagihan juga bisa ditulis di Catat dengan kalimat, misalnya “kredit laptop 1.353.000 per bulan, tenor 12 bulan, setiap tanggal 12”. Tekan Bayar, atau tulis “bayar cicilan laptop”, untuk menandainya lunas dan mencatatnya sebagai pengeluaran. Keduanya hanya catatan, tidak ada uang yang dipindahkan. Statistik menampilkan grafik dan ringkasannya."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Bagaimana mengatur budget?"),
    a: tr("Di Beranda, buka Atur budget, pilih kategori, isi batas per bulan, lalu simpan. Budget berlanjut otomatis tiap bulan sampai kamu ubah atau hapus di tempat yang sama. Jatah per hari dihitung dari sisa budget."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Apa arti Sisa bulan ini dan Tabungan?"),
    a: tr("Sisa bulan ini adalah pemasukan dikurangi pengeluaran pada bulan itu. Tabungan adalah saldo dari setoran dan penarikan yang kamu catat sendiri. Keduanya bukan saldo rekening bank."),
  },
  {
    topic: tr("Keamanan dan akun"),
    q: tr("Bagaimana cara mengganti bahasa?"),
    a: tr("Buka Profil, lalu pilih Bahasa di bagian Preferensi. Tampilan, jawaban Finara, dan isi chat lamamu ikut berganti. Catatan, nama tagihan, dan kategori buatanmu tetap seperti yang kamu tulis."),
  },
  {
    topic: tr("Keamanan dan akun"),
    q: tr("Apakah aplikasi ini bisa mengirim uang atau membayar?"),
    a: tr("Tidak. Aplikasi ini hanya mencatat dan menganalisis keuangan."),
  },
  {
    topic: tr("Keamanan dan akun"),
    q: tr("Data bank, dompet digital, dan kartu apa yang disimpan?"),
    a: tr("Hanya nama dan jenisnya, ditambah 4 angka terakhir untuk kartu. Nomor rekening, nomor kartu lengkap, PIN bank, dan CVC tidak pernah diminta."),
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
    onPhone: tr("Di layar masuk tekan Lupa password, lalu masukkan kode 6 angka yang dikirim ke emailmu dan buat password baru."),
  },
];
