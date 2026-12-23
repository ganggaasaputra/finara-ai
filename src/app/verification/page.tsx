import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { VerificationFlow } from "./verification-flow";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return { title: t("Verifikasi akun") };
}

export default async function VerificationPage() {
  await requireUser();
  return (
    <main className="flex flex-1 flex-col">
      <VerificationFlow />
    </main>
  );
}
