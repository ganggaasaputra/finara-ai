import { FAQ, FAQ_TOPICS } from "@/lib/faq";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Tanya jawab di layar Bantuan.
//   GET /api/mobile/faq

export const GET = mobileRoute(async ({ t }) =>
  reply({ topics: FAQ_TOPICS.map((topic) => t(topic)), items: FAQ.map((f) => ({ topic: t(f.topic), q: t(f.q), a: t(f.onPhone ?? f.a) })) }),
);
