import type { Content, FunctionDeclaration, GoogleGenAI } from "@google/genai";

const MAX_STEPS = 5;

/** Dipakai berurutan bila model utama sedang penuh, kuotanya habis, atau sudah dihapus Google. */
const FALLBACK_MODELS = ["gemini-3.1-flash-lite", "gemini-3.5-flash"];
const ROUNDS = 2;
const ROUND_PAUSE_MS = 1500;
/** Batas satu percobaan. Permintaan yang membaca banyak halaman boleh meminta lebih lama. */
const ATTEMPT_TIMEOUT_MS = 20_000;
/** Lewat batas ini tidak ada percobaan baru, supaya pengguna tidak menunggu terlalu lama. */
const GIVE_UP_AFTER_MS = 30_000;

/** Semua model sedang tidak bisa menjawab. Bukan salah input pengguna, jadi pesannya dibedakan. */
export class AiBusyError extends Error {}

/** Kode HTTP dari ApiError pustaka Gemini. */
function statusOf(e: unknown) {
  return e instanceof Error && "status" in e && typeof e.status === "number" ? e.status : undefined;
}

/** Masalah di pihak model (penuh, kuota, dihapus, terlalu lama), bukan di permintaan kita. */
function canTryNextModel(e: unknown) {
  const status = statusOf(e);
  if (status !== undefined) return [404, 408, 429, 500, 502, 503, 504].includes(status);
  return e instanceof Error && (e.name === "AbortError" || e.name === "TimeoutError" || e.message.includes("fetch failed"));
}

/**
 * Jalankan dengan model utama; bila bermasalah, langsung pindah ke model cadangan. Setelah semua dicoba,
 * jeda sebentar lalu satu putaran lagi, karena server penuh biasanya hanya sesaat.
 */
async function withFallback<R>(run: (ai: GoogleGenAI, model: string) => Promise<R>): Promise<R> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY belum diisi");
  // Dimuat saat dipakai saja: pustakanya besar, dan modul ini ikut terhubung ke semua halaman lewat tombol scan.
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey, httpOptions: { timeout: ATTEMPT_TIMEOUT_MS } });
  const started = Date.now();
  let models = [...new Set([process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", ...FALLBACK_MODELS])];

  let last: unknown;
  for (let round = 0; round < ROUNDS && models.length > 0; round++) {
    if (round > 0) await new Promise((resolve) => setTimeout(resolve, ROUND_PAUSE_MS));
    for (const model of models) {
      if (Date.now() - started > GIVE_UP_AFTER_MS) break;
      try {
        return await run(ai, model);
      } catch (e) {
        if (!canTryNextModel(e)) throw e;
        last = e;
        const status = statusOf(e);
        console.warn(`Gemini ${model} gagal:`, status ?? e);
        // Kuota habis atau model dihapus tidak akan pulih dalam hitungan detik.
        if (status === 429 || status === 404) models = models.filter((m) => m !== model);
      }
    }
  }
  throw new AiBusyError("Semua model Gemini sedang tidak tersedia", { cause: last });
}

type Media = { mimeType: string; base64: string };

type JsonRequest = {
  system: string;
  text: string;
  /** Foto struk, mutasi rekening, atau rekaman suara. */
  media?: Media | Media[];
  timeoutMs?: number;
  /** Bentuk JSON yang diminta. Pemanggil tetap harus memvalidasi hasilnya dengan Zod. */
  schema: Record<string, unknown>;
};

/** Ekstrak JSON terstruktur dari teks, gambar, atau suara. Mengembalikan null bila jawabannya bukan JSON. */
export async function geminiJson(req: JsonRequest): Promise<unknown | null> {
  const parts: NonNullable<Content["parts"]> = [];
  for (const m of [req.media ?? []].flat()) parts.push({ inlineData: { mimeType: m.mimeType, data: m.base64 } });
  parts.push({ text: req.text });

  const res = await withFallback((ai, model) =>
    ai.models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: req.system,
        responseMimeType: "application/json",
        responseJsonSchema: req.schema,
        ...(req.timeoutMs ? { httpOptions: { timeout: req.timeoutMs } } : {}),
      },
    }),
  );

  try {
    return JSON.parse(res.text ?? "");
  } catch {
    return null;
  }
}

type ChatOptions = {
  system: string;
  history: { role: "user" | "assistant"; content: string }[];
  message: string;
  tools: FunctionDeclaration[];
  runTool: (name: string, args: unknown) => Promise<unknown>;
  /** Jawaban cadangan, dalam bahasa pengguna. */
  fallbacks: { empty: string; tooManySteps: string };
};

/** Bila model berganti di tengah jalan, percakapan diulang dari awal. Aman, karena semua tool hanya membaca data. */
export function geminiChat(opts: ChatOptions): Promise<string> {
  return withFallback((ai, model) => chatOnce(ai, model, opts));
}

async function chatOnce(ai: GoogleGenAI, model: string, opts: ChatOptions): Promise<string> {
  const contents: Content[] = [
    ...opts.history.map((m) => ({
      role: m.role === "user" ? "user" : "model",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: opts.message }] },
  ];

  for (let step = 0; step < MAX_STEPS; step++) {
    const res = await ai.models.generateContent({
      model,
      contents,
      config: { systemInstruction: opts.system, tools: [{ functionDeclarations: opts.tools }] },
    });

    const calls = res.functionCalls;
    if (!calls || calls.length === 0) {
      return res.text?.trim() || opts.fallbacks.empty;
    }

    // Simpan giliran model (berisi functionCall) lalu kirim hasil tool.
    const modelContent = res.candidates?.[0]?.content;
    if (modelContent) contents.push(modelContent);

    const results = await Promise.all(
      calls.map(async (c) => ({
        functionResponse: {
          name: c.name ?? "",
          response: { output: await opts.runTool(c.name ?? "", c.args) },
        },
      })),
    );
    contents.push({ role: "user", parts: results });
  }
  return opts.fallbacks.tooManySteps;
}
