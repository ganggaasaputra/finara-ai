import { attempt } from "@/lib/attempt";
import type { T } from "@/lib/i18n/translate";
import type { ScanResult } from "@/lib/finance/receipt";

const MAX_SIDE = 1600;

/** Gambar menjadi JPEG maks 1600px, supaya cepat diunggah dan hemat biaya AI. */
export function toJpeg(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("gagal"))), "image/jpeg", 0.82),
  );
}

/** Perkecil foto pilihan pengguna langsung di browser. */
export async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    return await toJpeg(bitmap, bitmap.width, bitmap.height);
  } finally {
    bitmap.close();
  }
}

/** Hasil untuk foto yang tidak bisa dibuka browser. */
export const unreadable = (t: T): ScanResult => ({ ok: false, message: t("Foto tidak bisa dibaca. Coba ambil ulang dengan cahaya yang cukup.") });

/** Kirim foto ke server untuk dibaca AI. */
export async function sendReceipt(photo: Blob, scan: (formData: FormData) => Promise<ScanResult>, t: T): Promise<ScanResult> {
  const data = new FormData();
  data.append("receipt", new File([photo], "struk.jpg", { type: "image/jpeg" }));
  const result = await attempt(scan(data), t);
  return "error" in result ? { ok: false, message: result.error } : result;
}
