"use client";

import { useRef, useState, useTransition, type DragEvent } from "react";
import { AiLoading } from "@/components/ai-loading";
import { ImportIcon } from "@/components/feature-icons";
import { Alert, CloseIcon, FileTextIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import type { Source } from "@/lib/finance/sources";
import type { StatementData } from "@/lib/finance/statement";
import { MAX_STATEMENT_FILES, MAX_STATEMENT_MB, STATEMENT_TYPES, statementTooBig } from "@/lib/finance/statement-file";
import { useT } from "@/lib/i18n/provider";
import type { Category } from "../transaction-dialog";
import { readMutation } from "./actions";
import { statementImages } from "./statement-images";
import { StatementReview } from "./statement-review";

type Picked = { name: string; parts: File[] };

/** Impor mutasi: pilih berkas, tunggu dibaca, lalu periksa hasilnya. Tidak ada yang tersimpan sebelum diperiksa. */
export function StatementImport({ categories, sources, today }: { categories: Category[]; sources: Source[]; today: string }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const [data, setData] = useState<StatementData | null>(null);
  const [preparing, prepare] = useTransition();
  const [reading, read] = useTransition();

  function add(files: File[]) {
    setError("");
    prepare(async () => {
      const added: Picked[] = [];
      for (const file of files) {
        if (file.type === "application/pdf") {
          added.push({ name: file.name, parts: [file] });
          continue;
        }
        const parts = await statementImages(file).catch(() => null);
        if (parts) added.push({ name: file.name, parts });
        else setError(t("{name} tidak bisa dibuka. Pakai PDF, JPG, PNG, atau WebP.", { name: file.name }));
      }
      // Berkas yang sama dipilih dua kali cukup dibaca sekali.
      setPicked((now) => [...now, ...added.filter((a) => !now.some((p) => p.name === a.name && p.parts[0].size === a.parts[0].size))]);
    });
  }

  function start() {
    const files = picked.flatMap((p) => p.parts);
    if (files.length > MAX_STATEMENT_FILES || statementTooBig(files)) {
      return setError(t("Terlalu besar untuk sekali baca (maksimal {max} MB). Baca sebagian dulu, lalu ulangi untuk sisanya.", { max: MAX_STATEMENT_MB.toLocaleString("id-ID") }));
    }
    setError("");
    const formData = new FormData();
    for (const file of files) formData.append("files", file);
    read(async () => {
      const result = await attempt(readMutation(formData), t);
      if (result.error !== undefined) return setError(result.error);
      setPicked([]);
      setData(result);
      window.scrollTo({ top: 0 });
    });
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    if (!reading) add([...e.dataTransfer.files]);
  }

  if (data) return <StatementReview key={data.id} data={data} categories={categories} sources={sources} today={today} onRestart={() => setData(null)} />;

  if (reading) {
    return (
      <section className="card rise px-5 py-8">
        <AiLoading>{t("Membaca mutasimu. Bisa sampai satu menit.")}</AiLoading>
      </section>
    );
  }

  return (
    <section
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={drop}
      className="card rise flex flex-col gap-4 p-5 sm:p-6 md:p-8"
    >
      <div className={`flex flex-col items-center gap-4 rounded-3xl border-2 border-dashed px-5 py-9 text-center transition-colors md:py-14 ${over ? "border-accent bg-accent-soft" : "border-accent/40 bg-accent-soft/60"}`}>
        <ImportIcon width={44} height={44} className="text-accent" />
        <div>
          <h2 className="font-display text-lg font-semibold">{t("Unggah mutasi rekening")}</h2>
          <p className="mx-auto mt-1 max-w-sm text-pretty text-sm text-muted">{t("E-statement PDF atau tangkapan layar dari m-banking, GoPay, dan sejenisnya")}</p>
        </div>
        <label className={`btn cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent ${picked.length > 0 ? "btn-quiet" : "btn-primary"} ${preparing ? "pointer-events-none opacity-60" : ""}`}>
          {preparing ? t("Menyiapkan berkas") : picked.length > 0 ? t("Tambah berkas") : t("Pilih berkas")}
          <input
            ref={input}
            type="file"
            multiple
            accept={STATEMENT_TYPES.join(",")}
            disabled={preparing}
            onChange={(e) => {
              add([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
            className="sr-only"
          />
        </label>
      </div>

      {picked.length > 0 && (
        <>
          <ul className="divide-y divide-line">
            {picked.map((p) => (
              <li key={`${p.name}-${p.parts[0].size}`} className="rise flex items-center gap-3 py-2.5">
                <FileTextIcon width={22} height={22} className="shrink-0 text-accent" />
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                <button
                  type="button"
                  aria-label={t("Hapus {title}", { title: p.name })}
                  onClick={() => setPicked((now) => now.filter((x) => x !== p))}
                  className="-mr-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-muted transition hover:bg-over-soft hover:text-over active:scale-90"
                >
                  <CloseIcon width={15} height={15} />
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={start} disabled={preparing} className="btn btn-primary md:mx-auto md:min-w-60">
            {t("Baca mutasi")}
          </button>
        </>
      )}
      {error && <Alert tone="error">{error}</Alert>}
      <p className="text-pretty text-center text-xs text-muted">{t("Berkas dikirim ke Google Gemini untuk dibaca dan tidak disimpan di aplikasi ini.")}</p>
    </section>
  );
}
