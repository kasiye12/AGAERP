import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function DailyDeliveriesRedirectPage() {
  redirect("/materials/inventory?tab=deliveries");
}
