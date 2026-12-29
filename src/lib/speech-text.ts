const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu;
const MONEY = /Rp\s?(?:(\d{1,3}(?:\.\d{3})+)(?![\d.,]*\d)|(\d+(?:[.,]\d+)?))(\s?(?:rb|ribu|jt|juta|miliar|triliun|thousand|million|billion)\b)?/g;

/**
 * Jawaban AI dalam bentuk yang enak dibacakan: tanpa tanda markdown dan emoji, dan "Rp1.650.000" menjadi
 * "1650000 rupiah", karena suara berbahasa Inggris membaca titik ribuan sebagai koma desimal.
 */
export function speechText(text: string) {
  return text
    .replace(/[*#`_]/g, "")
    .replace(EMOJI, "")
    .replace(MONEY, (_, grouped: string | undefined, plain: string | undefined, unit = "") => `${grouped?.replaceAll(".", "") ?? plain}${unit} rupiah`)
    // Tiap butir daftar dibaca sebagai kalimat sendiri.
    .replace(/([^\s.!?:,;])\s*\n+\s*/g, "$1. ")
    .replace(/\s+/g, " ")
    .replace(/ ([.,!?])/g, "$1")
    .trim();
}

/** Potong per kalimat. Chrome berhenti sendiri di tengah jalan bila satu ucapan terlalu panjang. */
export const sentences = (text: string) => text.match(/(?:[^.!?]|[.!?](?=\S))+[.!?]*\s*/g) ?? [];
