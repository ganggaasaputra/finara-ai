import { tr } from "@/lib/i18n/translate";

/** Isi kebijakan privasi. Dipakai di Profil dan di halaman publik /privacy. */
export const PRIVACY_SECTIONS = [
  {
    title: tr("Yang disimpan"),
    items: [
      tr("Email akun dan data diri yang kamu isi"),
      tr("Transaksi, budget, tagihan, tabungan, target, dan riwayat chat"),
      tr("Hasil Cek Finansial dan konsultasi"),
      tr("Nama bank, dompet digital, dan kartu yang kamu tambahkan, serta 4 angka terakhir kartu"),
      tr("Foto profil berukuran kecil"),
      tr("PIN dalam bentuk hash, bukan angka aslinya"),
    ],
  },
  {
    title: tr("Yang tidak disimpan"),
    items: [tr("Foto struk dan berkas mutasi rekening"), tr("Rekaman suara"), tr("Foto kartu identitas dan selfie"), tr("Nomor rekening, nomor kartu lengkap, masa berlaku, dan CVC")],
  },
  {
    title: tr("Yang dikirim ke Google Gemini"),
    items: [
      tr("Kalimat yang kamu ketik untuk dicatat, beserta nama kategori, tagihan, dan sumber danamu"),
      tr("Foto struk yang kamu scan dan berkas mutasi yang kamu unggah"),
      tr("Rekaman pesan suara, untuk diubah menjadi teks"),
      tr("Pesan chat dan angka keuangan yang dibutuhkan untuk menjawabnya"),
      tr("Ringkasan keuanganmu saat kamu meminta usulan budget, Cek Finansial, atau konsultasi"),
      tr("Pada paket gratis, Google dapat memakai data kiriman untuk meningkatkan layanannya"),
    ],
  },
  {
    title: tr("Kalau jawaban chat dibacakan"),
    items: [
      tr("Suaranya berasal dari browser atau HP-mu"),
      tr("Sebagian browser mengirim teks jawaban ke pembuatnya, misalnya Google atau Microsoft, untuk diubah menjadi suara"),
    ],
  },
  {
    title: tr("Kalau kamu menyambungkan Google Drive"),
    items: [
      tr("Finara AI hanya bisa membuka file backup yang dibuatnya sendiri, bukan file lain di Drive"),
      tr("Yang disimpan: email akun Google itu, izin akses yang terenkripsi, dan catatan backup terakhir"),
      tr("Sambungan bisa diputus kapan saja di Profil"),
    ],
  },
];
