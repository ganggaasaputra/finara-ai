"use client";

import { useState, useTransition } from "react";
import { Spinner } from "@/components/form";
import { CheckIcon } from "@/components/ui";
import { attempt } from "@/lib/attempt";
import type { EntryResult } from "@/lib/finance/entry";
import { useT } from "@/lib/i18n/provider";
import { setBudget } from "../budget/actions";
import { saveGoal } from "../goals/actions";

type Props = {
  /** Yang dikerjakan saat ditekan. */
  run: { kind: "budget"; categoryId: string; limit: number } | { kind: "goal"; name: string; target: number; dueMonth: string | null };
  /** Tulisan tombolnya, dan tulisan setelah selesai. */
  text: string;
  doneText: string;
  /** Sudah sesuai saran ini, dibaca dari data terbaru. */
  done: boolean;
};

/** Satu langkah konsultasi yang bisa langsung dikerjakan di tempat. */
export function StepAction({ run, text, doneText, done }: Props) {
  const t = useT();
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  if (done) {
    return (
      <p role="status" className="rise mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-gain">
        <CheckIcon width={18} height={18} />
        {doneText}
      </p>
    );
  }

  function apply() {
    setError("");
    start(async () => {
      let action: Promise<EntryResult>;
      if (run.kind === "budget") action = setBudget(run.categoryId, run.limit);
      else {
        const fd = new FormData();
        fd.set("name", run.name);
        fd.set("target", String(run.target));
        fd.set("dueMonth", run.dueMonth ?? "");
        action = saveGoal(fd);
      }
      const result = await attempt(action, t);
      if (result.error) setError(result.error);
    });
  }

  return (
    <div className="mt-3">
      <button type="button" onClick={apply} disabled={pending} className="btn btn-primary min-h-10! px-4! text-sm">
        {pending && <Spinner />}
        {text}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-xs text-over">
          {error}
        </p>
      )}
    </div>
  );
}
