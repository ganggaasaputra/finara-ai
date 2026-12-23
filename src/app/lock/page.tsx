import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { isLocked } from "@/lib/pin-lock";
import { LockScreen } from "./lock-screen";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Terkunci") };
}

export default async function LockPage() {
  const user = await requireSession();
  if (!(await isLocked(user.id, user.lastSignInAt))) redirect("/dashboard");
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-sm flex-1 flex-col px-6 py-6">
      <LockScreen name={user.name} />
    </main>
  );
}
