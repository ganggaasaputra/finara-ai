import { requireUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { homeData } from "@/lib/finance/home";
import { payBill } from "../transactions/bill-saving-actions";
import { deleteBudget, setBudget } from "./actions";
import { HomeView } from "./home-view";

export default async function DashboardPage() {
  const user = await requireUser();
  return <HomeView setBudget={setBudget} deleteBudget={deleteBudget} payBill={payBill} data={await homeData(getDb(), user.id)} />;
}
