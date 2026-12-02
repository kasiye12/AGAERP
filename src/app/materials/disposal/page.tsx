import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function MaterialDisposalRedirectPage() {
  redirect("/materials/inventory?tab=disposal");
}
