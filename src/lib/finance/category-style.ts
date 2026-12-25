import { tr } from "@/lib/i18n/translate";

/** Emoji kategori bawaan, dan dua nama yang dipakai aplikasi sendiri. Kategori kustom menyimpan emojinya di database. */
const BUILT_IN_EMOJI = new Map([
  ["Makan", "🍜"],
  ["Transport", "🚗"],
  ["Belanja", "🛒"],
  ["Tagihan", "🧾"],
  ["Hiburan", "🎬"],
  ["Kesehatan", "💊"],
  ["Pendidikan", "📚"],
  ["Lainnya", "📦"],
  ["Gaji", "💰"],
  ["Freelance", "💻"],
  ["Lainnya (masuk)", "💵"],
  ["Tabungan", "🐷"],
]);

/** `name` adalah nama aslinya di database, bukan terjemahannya. */
export const categoryEmoji = (name: string, emoji?: string | null) => emoji || (BUILT_IN_EMOJI.get(name) ?? "🏷️");

// Pilihan tampilan untuk kategori kustom. Daftarnya tetap supaya yang tersimpan di database bisa divalidasi
// (hanya nilai dari sini yang diterima) dan tampilannya selalu konsisten di mode terang dan gelap.

/** Boleh ditambah, tetapi jangan menghapus yang sudah ada: kategori yang memakainya jadi tidak bisa disimpan ulang. */
export const CATEGORY_EMOJI_GROUPS = [
  { label: tr("Makanan dan minuman"), emojis: ["☕", "🍵", "🥤", "🍜", "🍚", "🍔", "🍕", "🍗", "🍳", "🍢", "🥗", "🍞", "🥩", "🐟", "🥦", "🍎", "🍰", "🍦", "🍫", "🍿", "🍽️"] },
  { label: tr("Transportasi dan perjalanan"), emojis: ["🚗", "🛵", "🚲", "🚕", "🚌", "🚆", "🚢", "✈️", "🚚", "⛽", "🅿️", "🔧", "🧳", "🏨", "🏖️", "⛰️", "🏕️", "🗺️", "🎫"] },
  { label: tr("Belanja dan penampilan"), emojis: ["🛒", "🛍️", "👕", "👖", "👗", "🧢", "👟", "👠", "👜", "👓", "⌚", "💍", "💄", "💇", "🧴", "🧼", "🎁", "💐"] },
  { label: tr("Rumah dan tagihan"), emojis: ["🏠", "🏢", "💡", "💧", "🔥", "📱", "☎️", "📶", "🌐", "📺", "🧾", "🛋️", "🛏️", "🚿", "🧺", "🧹", "🔨", "🛠️", "🌱", "🔑", "🔒", "🗑️"] },
  { label: tr("Kesehatan dan olahraga"), emojis: ["💊", "🩺", "🏥", "🦷", "🧠", "😷", "💪", "🏃", "🧘", "🏊", "🚴", "⚽", "🏀", "🏐", "🏸", "🎾", "🥊", "🥇"] },
  { label: tr("Hiburan dan hobi"), emojis: ["🎮", "🎬", "🎵", "🎧", "🎤", "🎸", "🎨", "📷", "🎲", "🧩", "🎯", "🎳", "🎣", "🧶", "🎡", "🎉"] },
  { label: tr("Pendidikan dan pekerjaan"), emojis: ["📚", "🎓", "🏫", "🎒", "✏️", "📝", "📐", "💻", "🖥️", "🖨️", "💼", "📊", "📅", "📎", "✉️", "📦", "⚙️"] },
  { label: tr("Keluarga, sosial, dan hewan"), emojis: ["👪", "👶", "🍼", "🧸", "❤️", "💒", "🎂", "🤝", "🙏", "🕌", "🕋", "⛪", "🐾", "🐱", "🐶", "🐰", "🐦", "🐠"] },
  { label: tr("Uang dan pemasukan"), emojis: ["💰", "💵", "💳", "💸", "🏦", "📈", "📉", "🐷", "🧧", "🏆", "🏪", "🤑", "⚖️", "⭐", "📌"] },
];

export const CATEGORY_EMOJIS = CATEGORY_EMOJI_GROUPS.flatMap((g) => g.emojis);

export const CATEGORY_COLORS = ["#fb8a00", "#00c853", "#2979ff", "#7c4dff", "#e91e63", "#00acc1", "#d32f2f", "#607d8b"] as const;

/** Batas kategori kustom per pengguna. */
export const MAX_CUSTOM_CATEGORIES = 20;

/** Nama yang dipakai aplikasi sendiri, tidak boleh dijadikan kategori kustom. */
export const RESERVED_CATEGORY_NAMES = ["tanpa kategori", "tabungan"];
