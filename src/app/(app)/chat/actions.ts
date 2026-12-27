"use server";

import { revalidatePath } from "next/cache";
import { resetChat } from "@/lib/ai/answer";
import { requireUser } from "@/lib/auth";
import { getT } from "@/lib/i18n/server";

export async function startNewChat(): Promise<{ error?: string }> {
  const t = await getT();
  const user = await requireUser();
  const result = await resetChat(user.id, t);
  if (!result.error) revalidatePath("/chat/room");
  return result;
}
