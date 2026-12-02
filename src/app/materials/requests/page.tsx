import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function MaterialRequestsRedirectPage() {
  redirect("/materials/inventory?tab=requests");
}
