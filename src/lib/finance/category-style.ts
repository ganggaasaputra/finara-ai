// Pilihan tampilan untuk kategori kustom. Daftarnya tetap supaya yang tersimpan di database bisa divalidasi
// (hanya nilai dari sini yang diterima) dan tampilannya selalu konsisten di mode terang dan gelap.

export const CATEGORY_EMOJIS = ["☕", "🍔", "🛒", "🚗", "🏠", "💡", "🎮", "🎬", "💪", "🐾", "🎁", "🧳", "📚", "💊", "👕", "📱"] as const;

export const CATEGORY_COLORS = ["#fb8a00", "#00c853", "#2979ff", "#7c4dff", "#e91e63", "#00acc1", "#d32f2f", "#607d8b"] as const;

/** Batas kategori kustom per pengguna. */
export const MAX_CUSTOM_CATEGORIES = 20;

/** Nama yang dipakai aplikasi sendiri, tidak boleh dijadikan kategori kustom. */
export const RESERVED_CATEGORY_NAMES = ["tanpa kategori", "tabungan"];
