import { FAQ_TOPICS, faqFor } from "@/lib/faq";
import { mobileRoute, reply } from "@/lib/mobile-api";

// Tanya jawab di layar Bantuan.
//   GET /api/mobile/faq

export const GET = mobileRoute(async ({ t }) => {
  const items = faqFor(true);
  const topics = FAQ_TOPICS.filter((topic) => items.some((f) => f.topic === topic));
  return reply({ topics: topics.map((topic) => t(topic)), items: items.map((f) => ({ topic: t(f.topic), q: t(f.q), a: t(f.a) })) });
});
