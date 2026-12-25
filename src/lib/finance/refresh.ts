import { revalidatePath } from "next/cache";

/** Perbarui halaman yang menampilkan data keuangan setelah datanya berubah. `also` = halaman lain yang ikut berubah. */
export function refreshFinance(...also: string[]) {
  for (const path of ["/dashboard", "/transactions", "/spending", ...also]) revalidatePath(path);
}
