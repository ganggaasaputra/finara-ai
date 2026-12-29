import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkupStatus } from "@/lib/finance/checkup";
import { homeData } from "@/lib/finance/home";
import { cashFlowScore } from "@/lib/finance/score";
import { HomeView } from "./home-view";

export default async function DashboardPage() {
  const user = await requireUser();
  const db = getDb();
  const [data, score, checkup] = await Promise.all([homeData(db, user.id), cashFlowScore(db, user.id), checkupStatus(db, user.id)]);
  return <HomeView data={data} score={score} checkup={checkup} />;
}
