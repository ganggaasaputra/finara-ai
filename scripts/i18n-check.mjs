// Memeriksa kamus bahasa Inggris. Jalankan: npm run i18n
// - Semua teks yang dibungkus t("...") di src/ harus ada di kamus (src/lib/i18n/en.ts dan en/*.ts).
// - Penanda {nama} di teks Indonesia dan Inggris harus sama.
// - Kunci kamus yang tidak dipakai lagi dilaporkan sebagai peringatan.
// Keluar dengan kode 1 bila ada yang kurang, supaya bisa dipakai di CI.
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");

function files(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) files(path, out);
    else if (/\.(ts|tsx)$/.test(entry.name) && !entry.name.includes(".generated.")) out.push(path);
  }
  return out;
}

const parse = (file) =>
  ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
const place = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join(",");

const dict = new Map(); // kunci -> { value, file }
const dictFiles = files(join(src, "lib", "i18n")).filter((f) => /[\\/]en(\.ts|[\\/])/.test(f));
for (const file of dictFiles) {
  (function visit(node) {
    if (ts.isPropertyAssignment(node) && (ts.isStringLiteral(node.name) || ts.isNoSubstitutionTemplateLiteral(node.name))) {
      const v = node.initializer;
      if (ts.isStringLiteral(v) || ts.isNoSubstitutionTemplateLiteral(v)) dict.set(node.name.text, { value: v.text, file });
    }
    ts.forEachChild(node, visit);
  })(parse(file));
}

const used = new Map(); // kunci -> "berkas:baris"
const problems = [];
let dynamicCalls = 0;
for (const file of files(src)) {
  if (dictFiles.includes(file)) continue;
  const sf = parse(file);
  (function visit(node) {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && ["t", "tr"].includes(node.expression.text) && node.arguments.length) {
      const arg = node.arguments[0];
      const where = `${relative(root, file)}:${sf.getLineAndCharacterOfPosition(arg.getStart()).line + 1}`;
      // t("a") atau t(kondisi ? "a" : "b"): semua teks langsung di dalamnya dihitung.
      const literals = [];
      (function pick(n) {
        if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) literals.push(n.text);
        else if (ts.isConditionalExpression(n)) { pick(n.whenTrue); pick(n.whenFalse); }
        else if (ts.isParenthesizedExpression(n)) pick(n.expression);
      })(arg);
      if (literals.length) {
        for (const text of literals) if (!used.has(text)) used.set(text, where);
      } else {
        // Argumen bukan teks langsung: nilainya harus berasal dari tr("...") atau data (mis. nama kategori bawaan).
        dynamicCalls++;
      }
    }
    ts.forEachChild(node, visit);
  })(sf);
}

const missing = [...used].filter(([key]) => !dict.has(key));
const unused = [...dict.keys()].filter((key) => !used.has(key));
const mismatch = [...dict].filter(([key, { value }]) => place(key) !== place(value));

if (problems.length) console.log("\nMasalah pemakaian:\n" + problems.map((p) => "  " + p).join("\n"));
if (missing.length) console.log(`\nBelum ada di kamus (${missing.length}):\n` + missing.map(([k, w]) => `  ${w}  ${JSON.stringify(k)}`).join("\n"));
if (mismatch.length) console.log("\nPenanda {nama} tidak sama:\n" + mismatch.map(([k, { value }]) => `  ${JSON.stringify(k)} -> ${JSON.stringify(value)}`).join("\n"));
if (unused.length) console.log(`\nPeringatan: ${unused.length} kunci kamus tidak dipakai:\n` + unused.slice(0, 40).map((k) => "  " + JSON.stringify(k)).join("\n"));

console.log(`\nDipakai: ${used.size}, kamus: ${dict.size}, kurang: ${missing.length}, penanda beda: ${mismatch.length}, masalah: ${problems.length} (t() dengan nilai dinamis: ${dynamicCalls})`);
process.exit(missing.length || mismatch.length || problems.length ? 1 : 0);
