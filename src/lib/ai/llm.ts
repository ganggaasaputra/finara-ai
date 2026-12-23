import { geminiJson } from "./gemini";

/** Permintaan ekstraksi JSON: teks, atau teks + gambar (struk). */
export type JsonRequest = {
  system: string;
  text?: string;
  image?: { mimeType: string; base64: string };
  schema: Record<string, unknown>;
  maxTokens: number;
};

/** Ekstrak JSON terstruktur dari teks atau gambar. Mengembalikan null bila hasilnya tidak bisa dipakai. */
export function generateJson(req: JsonRequest): Promise<unknown | null> {
  return geminiJson(req);
}
