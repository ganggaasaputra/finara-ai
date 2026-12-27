import { suggestFromNote } from "@/lib/finance/record";
import { mobileRoute, readBody, reply } from "@/lib/mobile-api";

// Saran kategori dari catatan yang sedang diketik. `categoryId` null bila AI tidak yakin atau jatah hariannya habis.
//   POST /api/mobile/transactions/suggest  { note, kind }

export const POST = mobileRoute(async ({ user, request }) => {
  const { note, kind } = await readBody(request);
  return reply({ categoryId: (await suggestFromNote(user.id, note, kind))?.categoryId ?? null });
});
