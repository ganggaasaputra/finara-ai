import { unstable_isUnrecognizedActionError, unstable_rethrow } from "next/navigation";
import type { T } from "@/lib/i18n/translate";

type Failed<R> = { [K in Exclude<keyof R, "error">]?: undefined } & { error: string };

/**
 * Menunggu server action dari sisi klien. Koneksi yang putus menjadi pesan biasa di tempatnya, bukan layar gangguan
 * satu halaman. Perpindahan halaman dari server (redirect) tetap diteruskan.
 */
export async function attempt<R>(action: Promise<R>, t: T): Promise<R | Failed<R>> {
  try {
    return await action;
  } catch (e) {
    unstable_rethrow(e);
    // Halaman ini dibuka sebelum versi baru dipasang, jadi tombolnya menunjuk ke kode server yang sudah tidak ada.
    const error = unstable_isUnrecognizedActionError(e) ? t("Finara AI baru saja diperbarui. Muat ulang halaman ini, lalu coba lagi.") : t("Koneksi terputus. Coba lagi.");
    return { error } as Failed<R>;
  }
}
