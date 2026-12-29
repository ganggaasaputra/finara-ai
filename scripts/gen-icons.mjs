// Membuat src/components/bootstrap-icons.generated.ts dari paket bootstrap-icons.
// Hanya ikon yang tercantum di bawah yang dimasukkan, jadi bundel tetap kecil.
// Jalankan ulang setelah menambah ikon: npm run icons
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const iconDir = join(root, "node_modules", "bootstrap-icons", "icons");

// nama di aplikasi -> nama file di bootstrap-icons
const ICONS = {
  chat: "chat-dots",
  plus: "plus-lg",
  camera: "camera",
  chevron: "chevron-right",
  moon: "moon",
  sun: "sun",
  eye: "eye",
  eyeOff: "eye-slash",
  check: "check-lg",
  mail: "envelope",
  lock: "lock",
  user: "person",
  search: "search",
  info: "info-circle",
  send: "send",
  mic: "mic",
  volume: "volume-up",
  stop: "stop-fill",
  close: "x-lg",
  trash: "trash3",
  stars: "stars",
  bolt: "lightning-charge-fill",
  bell: "bell",
  shield: "shield-check",
  card: "credit-card",
  key: "key",
  personLock: "person-lock",
  globe: "globe2",
  gear: "gear",
  warn: "exclamation-triangle",
  pencil: "pencil",
  tag: "tag",
  download: "download",
  fileText: "file-earmark-text",
  cloud: "cloud",
  database: "database",
  bank: "bank",
  phone: "phone",
  cash: "cash-stack",
  qr: "qr-code",
  transfer: "arrow-left-right",
  place: "geo-alt",
};

const out = {};
for (const [name, file] of Object.entries(ICONS)) {
  const svg = readFileSync(join(iconDir, `${file}.svg`), "utf8");
  const tags = [...svg.matchAll(/<(\w+)([^>]*)\/>/g)].filter((m) => m[1] !== "svg");
  if (tags.some((m) => m[1] !== "path")) throw new Error(`${file}.svg memakai elemen selain <path>`);
  out[name] = tags.map((m) => ({
    d: /\sd="([^"]+)"/.exec(m[2])[1],
    evenodd: /fill-rule="evenodd"/.test(m[2]) || undefined,
  }));
}

const body =
  "// DIHASILKAN oleh scripts/gen-icons.mjs dari paket bootstrap-icons (MIT). Jangan diubah manual.\n" +
  "export const BOOTSTRAP_ICONS: Record<string, { d: string; evenodd?: true }[]> = " +
  JSON.stringify(out, null, 2) +
  ";\n";
writeFileSync(join(root, "src", "components", "bootstrap-icons.generated.ts"), body);
console.log(`${Object.keys(out).length} ikon ditulis`);
