"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type FormEvent } from "react";
import { AiLoading } from "@/components/ai-loading";
import { GoalIcon } from "@/components/feature-icons";
import { fieldLabel } from "@/components/form";
import Link from "@/components/link";
import { Modal, SheetActions, useSheet } from "@/components/modal";
import { BudgetIcon, CardIcon, CashIcon, ChevronIcon, ShieldIcon, TagIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import { CONSULT_NOTE_MAX, CONSULT_TOPICS, needsNote, topicOf, type ConsultTopic } from "@/lib/finance/consult-topics";
import { useT } from "@/lib/i18n/provider";
import { startConsult } from "./actions";

const ICON = { hemat: BudgetIcon, gaji: CashIcon, darurat: ShieldIcon, target: GoalIcon, cicilan: CardIcon, beli: TagIcon } satisfies Record<ConsultTopic, unknown>;

/** Daftar topik. Yang sudah pernah dibahas membuka hasil terakhirnya; yang belum membuka formulir singkat. */
export function TopicList({ done }: { /** Tanggal konsultasi terakhir tiap topik, siap tampil. */ done: Partial<Record<ConsultTopic, string>> }) {
  const t = useT();
  const sheet = useSheet<ConsultTopic>();
  return (
    <>
      <ul className="card divide-y divide-line px-4 md:grid md:grid-cols-2 md:gap-4 md:divide-y-0 md:rounded-none md:bg-transparent md:px-0 md:shadow-none!">
        {CONSULT_TOPICS.map(({ id, title, hint }, i) => {
          const Icon = ICON[id];
          const row = (
            <>
              <Icon width={26} height={26} className="shrink-0 text-accent" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{t(title)}</span>
                <span className="block text-xs text-muted">{done[id] ? t("Terakhir {date}", { date: done[id] }) : t(hint)}</span>
              </span>
              <ChevronIcon width={16} height={16} className="shrink-0 text-muted" />
            </>
          );
          const look = "flex w-full items-center gap-3.5 py-4 text-left md:card md:h-full md:px-5 md:transition-colors md:hover:text-accent";
          return (
            <li key={id} className="rise" style={{ animationDelay: `${60 + i * 50}ms` }}>
              {done[id] ? (
                <Link href={`/consult?topik=${id}`} className={look}>
                  {row}
                </Link>
              ) : (
                <button type="button" onClick={() => sheet.open(id)} className={look}>
                  {row}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {sheet.value && <ConsultDialog key={sheet.key} topic={sheet.value} onClosed={sheet.closed} />}
    </>
  );
}

/** Tombol untuk membahas topik yang sama lagi, dengan catatan terbaru. */
export function ConsultAgain({ topic }: { topic: ConsultTopic }) {
  const t = useT();
  const sheet = useSheet<true>();
  return (
    <>
      <button type="button" onClick={() => sheet.open(true)} className="btn btn-quiet min-h-10! px-4! text-sm">
        {t("Konsultasi lagi")}
      </button>
      {sheet.value && <ConsultDialog key={sheet.key} topic={topic} onClosed={sheet.closed} />}
    </>
  );
}

function ConsultDialog({ topic, onClosed }: { topic: ConsultTopic; onClosed: () => void }) {
  const t = useT();
  const id = useId();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const required = needsNote(topic);
  const ready = !required || note.trim().length >= 3;

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || pending) return;
    setError("");
    start(async () => {
      const result = await attempt(startConsult(topic, note), t);
      if (result.error) return setError(result.error);
      dialog.current?.close();
      router.push(`/consult?topik=${topic}`);
    });
  }

  return (
    <Modal ref={dialog} title={t(topicOf(topic).title)} onClosed={onClosed}>
      {pending ? (
        <AiLoading>{t("Mempelajari keuanganmu")}</AiLoading>
      ) : (
        <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
          <div>
            <label htmlFor={`${id}-note`} className={fieldLabel}>
              {required ? t("Mau beli apa, dan kira-kira berapa harganya?") : t("Ada yang mau diceritakan? (opsional)")}
            </label>
            <textarea
              id={`${id}-note`}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={CONSULT_NOTE_MAX}
              rows={3}
              placeholder={required ? t("Misalnya HP baru 5 juta, maunya bulan depan") : t("Misalnya gajiku habis sebelum tanggal 20")}
              className="bare-input mt-2 block w-full resize-none rounded-2xl border border-line bg-surface px-4 py-3 text-base transition placeholder:text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/15"
            />
          </div>
          <SheetActions error={error}>
            <button className="btn btn-primary" disabled={!ready}>
              {t("Mulai konsultasi")}
            </button>
          </SheetActions>
        </form>
      )}
    </Modal>
  );
}
