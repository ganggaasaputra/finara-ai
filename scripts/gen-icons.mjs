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
  home: "house",
  list: "list-ul",
  chat: "chat-dots",
  plus: "plus-lg",
  camera: "camera",
  arrowDown: "arrow-down",
  arrowUp: "arrow-up",
  chevron: "chevron-right",
  sun: "sun",
  moon: "moon",
  eye: "eye",
  eyeOff: "eye-slash",
  check: "check-lg",
  mail: "envelope",
  lock: "lock",
  user: "person",
  search: "search",
  wallet: "wallet2",
  pie: "pie-chart",
  info: "info-circle",
  send: "send",
  help: "question-circle",
  trash: "trash3",
  cashCoin: "cash-coin",
  robot: "robot",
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
