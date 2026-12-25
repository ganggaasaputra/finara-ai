"use client";

import { useState } from "react";
import { AddSourceDialog } from "@/components/source-picker";
import { PlusIcon } from "@/components/ui";
import { useT } from "@/lib/i18n/provider";

export function AddSourceButton({ className = "" }: { className?: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={`btn btn-primary ${className}`}>
        <PlusIcon width={18} height={18} />
        {t("Tambah sumber dana")}
      </button>
      {open && <AddSourceDialog onClose={() => setOpen(false)} />}
    </>
  );
}
