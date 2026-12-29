import { tr } from "@/lib/i18n/translate";

// Tanya jawab tentang aplikasi. Dipakai halaman FAQ (Profil > FAQ) dan jadi bahan jawaban asisten.

export type FaqItem = {
  topic: string;
  q: string;
  a: string;
  /** Jawaban untuk aplikasi HP bila caranya berbeda dari web. null = fiturnya baru ada di web. */
  onPhone?: string | null;
};

export const FAQ_TOPICS = [tr("Mencatat"), tr("Tabungan dan budget"), tr("Laporan dan saran"), tr("Keamanan dan akun")] as const;

const FAQ: FaqItem[] = [
  {
    topic: tr("Mencatat"),
    q: tr("Bagaimana cara mencatat transaksi?"),
    a: tr("Buka Transaksi dan tulis satu kalimat, misalnya “makan siang 25 ribu” atau “nabung 500 ribu buat liburan”. Boleh beberapa sekaligus. Kamu juga bisa membuka Isi manual di halaman yang sama. Kalau ada yang salah, tekan catatannya di Riwayat untuk memperbaiki."),
    onPhone: tr("Buka Transaksi dan tulis satu kalimat, misalnya “makan siang 25 ribu”. Kamu juga bisa membuka Isi manual di halaman yang sama. Catatan atau penerima yang terakhir dipakai tinggal ditekan, dan kategorinya ikut terpilih."),
  },
  {
    topic: tr("Mencatat"),
    q: tr("Bisakah mencatat dari foto struk?"),
    a: tr("Bisa. Tekan tombol scan di tengah menu bawah, atau Scan struk di Beranda kalau memakai komputer, lalu potret struknya atau pilih foto dari galeri. Totalnya langsung tercatat. Kalau ada yang salah baca atau tercatat dobel, tekan Ubah."),
    onPhone: tr("Bisa. Tekan tombol scan di tengah menu bawah, atau Scan struk di Beranda kalau memakai komputer, lalu potret struknya atau pilih foto dari galeri. Totalnya langsung tercatat, jadi periksa hasilnya dan hapus kalau salah baca."),
  },
  {
    topic: tr("Mencatat"),
    q: tr("Bisakah memasukkan mutasi rekening atau e-statement?"),
    a: tr("Bisa. Di Transaksi, buka Impor mutasi, lalu unggah PDF e-statement atau screenshot mutasi dari aplikasi bank dan dompet digitalmu. Transaksi yang sudah tercatat dan pindahan antar rekeningmu sendiri dilewati. Kamu memeriksa semuanya dulu sebelum disimpan, dan filenya tidak disimpan."),
    onPhone: null,
  },
  {
    topic: tr("Mencatat"),
    q: tr("Bagaimana menandai pembayaran lewat bank, GoPay, atau tunai?"),
    a: tr("Tambahkan bank, dompet digital, atau kartumu di Profil > Kelola sumber dana. Setelah itu pilih sumbernya saat mencatat, dan untuk bank atau dompet digital pilih juga QRIS atau Transfer. Di riwayat, tulisannya muncul di bawah nominal dan bisa diketuk untuk diganti. Kalau mencatat dengan mengetik, cukup sebut, misalnya “kopi 18 ribu pakai GoPay”."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Bagaimana tabungan dan tagihan bekerja?"),
    a: tr("Buka Transaksi. “Tambah tagihan atau cicilan” menyimpan tagihan bulananmu, dan “Setor atau tarik tabungan” mencatat tabungan tanpa mengubah sisa bulan ini. Daftarnya ada di Riwayat, bagian Tagihan dan Tabungan. Tagihan juga bisa langsung diketik, misalnya “kredit laptop 1.353.000 per bulan, tenor 12 bulan, setiap tanggal 12”. Tekan Bayar, atau tulis “bayar cicilan laptop”, untuk menandainya lunas dan mencatatnya sebagai pengeluaran. Keduanya hanya catatan, tidak ada uang yang dipindahkan. Statistik menampilkan grafik dan ringkasannya."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Bagaimana membuat target keuangan?"),
    a: tr("Buka Target di Beranda, lalu isi nama, nominal, dan tenggatnya. Finara menghitung setoran per bulannya. Isinya adalah tabungan yang kamu tujukan ke target itu, jadi menyetor ke target juga menambah saldo Tabungan. Yang tidak punya target tetap di tabungan umum dan bisa dipindahkan kapan saja."),
    onPhone: null,
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Bagaimana mengatur budget?"),
    a: tr("Buka Budget di Beranda. Tekan Buatkan budget supaya Finara menyusunnya dari kebiasaan, tagihan, dan targetmu, atau isi sendiri per kategori. Budget berlanjut otomatis tiap bulan sampai kamu ubah atau hapus."),
    onPhone: tr("Di Beranda, buka Atur budget, pilih kategori, isi batas per bulan, lalu simpan. Budget berlanjut otomatis tiap bulan sampai kamu ubah atau hapus di tempat yang sama. Jatah per hari dihitung dari sisa budget."),
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Dari mana jatah per hari dihitung?"),
    a: tr("Dari yang lebih kecil: sisa budgetmu di luar tagihan, atau uang bulan ini setelah tagihan, tabungan, dan setoran target. Hasilnya dibagi sisa hari bulan ini, jadi jatahnya berubah setiap kali kamu mencatat."),
    onPhone: null,
  },
  {
    topic: tr("Tabungan dan budget"),
    q: tr("Apa arti Sisa bulan ini dan Tabungan?"),
    a: tr("Sisa bulan ini adalah pemasukan dikurangi pengeluaran pada bulan itu. Tabungan adalah saldo dari setoran dan penarikan yang kamu catat sendiri. Keduanya bukan saldo rekening bank."),
  },
  {
    topic: tr("Laporan dan saran"),
    q: tr("Di mana laporan keuanganku?"),
    a: tr("Buka Laporan di Beranda dan pilih bulannya. Isinya pemasukan, pengeluaran, budget, tagihan, tabungan, dan semua transaksi bulan itu. Laporannya bisa disimpan sebagai PDF atau CSV."),
    onPhone: null,
  },
  {
    topic: tr("Laporan dan saran"),
    q: tr("Bagaimana Skor Cash Flow dihitung?"),
    a: tr("Dari catatan 90 hari terakhir: perbandingan pengeluaran dengan pemasukan, arah belanja, beban tagihan, dan tabungan cadangan. Nilainya 0 sampai 100. Halaman Skor menunjukkan bagian mana yang paling perlu dibenahi."),
    onPhone: null,
  },
  {
    topic: tr("Laporan dan saran"),
    q: tr("Kapan Cek Finansial diperbarui?"),
    a: tr("Setiap Senin. Finara merangkum 7 hari terakhir, asalkan ada minimal 5 transaksi di dalamnya. Ringkasan minggu sebelumnya tetap bisa dibuka."),
    onPhone: null,
  },
  {
    topic: tr("Laporan dan saran"),
    q: tr("Apa bedanya Konsultan dan Tanya AI?"),
    a: tr("Tanya AI untuk bertanya apa saja. Konsultan membahas satu topik, misalnya dana darurat atau melunasi utang, lalu memberi langkah yang bisa langsung kamu terapkan jadi budget atau target. Sarannya umum, bukan nasihat investasi."),
    onPhone: null,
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

/** Tanya jawab untuk web, atau untuk aplikasi HP. */
export const faqFor = (phone: boolean) => FAQ.flatMap(({ topic, q, a, onPhone }) => (phone && onPhone === null ? [] : [{ topic, q, a: (phone && onPhone) || a }]));
