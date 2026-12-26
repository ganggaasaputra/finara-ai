"use client";

import { useState } from "react";
import { forgotPin } from "./actions";
import { useT } from "@/lib/i18n/provider";

/** Tautan "Lupa PIN?" di setiap layar yang meminta PIN. Akibatnya dijelaskan dulu sebelum user dikeluarkan. */
export function ForgotPin() {
  const t = useT();
  const [confirming, setConfirming] = useState(false);
  return (
    <form action={forgotPin} className="mt-4 text-center md:text-left">
      {confirming ? (
        <>
          <p className="text-sm text-muted">{t("Kamu akan keluar. Setelah masuk lagi, PIN lama dihapus.")}</p>
          <div className="mt-2 flex justify-center gap-4 text-sm font-medium md:justify-start">
            <button className="text-accent">{t("Keluar dan reset")}</button>
            <button type="button" onClick={() => setConfirming(false)} className="text-muted">
              {t("Batal")}
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => setConfirming(true)} className="text-sm font-medium text-accent">
          {t("Lupa PIN?")}
        </button>
      )}
    </form>
  );
}
