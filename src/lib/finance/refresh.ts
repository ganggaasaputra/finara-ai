import { revalidatePath } from "next/cache";

const PAGES = ["/dashboard", "/transactions", "/spending", "/budget", "/goals", "/score", "/report", "/checkup", "/consult"];

/** Perbarui halaman yang menampilkan data keuangan setelah datanya berubah. `also` = halaman lain yang ikut berubah. */
export function refreshFinance(...also: string[]) {
  for (const path of [...PAGES, ...also]) revalidatePath(path);
}
