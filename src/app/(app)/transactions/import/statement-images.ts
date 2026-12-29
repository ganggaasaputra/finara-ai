// Menyiapkan gambar mutasi di browser: diperkecil supaya cepat diunggah, tetapi tulisannya tetap terbaca.

const PORTRAIT_WIDTH = 1100;
const LANDSCAPE_WIDTH = 2000;
/** Lebih panjang dari ini berarti tangkapan layar yang digulir: dipotong, karena AI mengecilkan gambar yang terlalu panjang. */
const LONG = 3;
const PIECE = 2.2;
const OVERLAP = 0.15;

/** Satu gambar menjadi satu atau beberapa JPEG. Potongannya sedikit bertumpang tindih, jadi tidak ada baris yang terbelah. */
export async function statementImages(file: File): Promise<File[]> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = bitmap;
    const scale = Math.min(1, (height > width ? PORTRAIT_WIDTH : LANDSCAPE_WIDTH) / width);
    const piece = height > width * LONG ? Math.round(width * PIECE) : height;
    const overlap = piece < height ? Math.round(width * OVERLAP) : 0;
    const pieces: File[] = [];
    for (let top = 0; top + overlap < height; top += piece - overlap) {
      const tall = Math.min(piece, height - top);
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(tall * scale);
      canvas.getContext("2d")!.drawImage(bitmap, 0, top, width, tall, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("gagal"))), "image/jpeg", 0.82));
      pieces.push(new File([blob], `${pieces.length + 1}.jpg`, { type: "image/jpeg" }));
    }
    return pieces;
  } finally {
    bitmap.close();
  }
}
