import { sourceUsage, storeSource } from "@/lib/finance/source-store";
import { mobileRoute, readBody, reply } from "@/lib/mobile-api";

// Bank, dompet digital, dan kartu, beserta pengeluarannya bulan ini.
//   GET  /api/mobile/sources
//   POST /api/mobile/sources  { kind, brand, name, last4 }

export const GET = mobileRoute(async ({ user, t }) => reply({ sources: await sourceUsage(user.id, t) }));

export const POST = mobileRoute(async ({ user, request, t }) => {
  const result = await storeSource(user.id, { brand: null, last4: null, ...(await readBody(request)) }, t);
  return reply(result, result.error ? 400 : 200);
});
