import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF033ClientView,
  SerializedDailyDeliveryLog,
} from "./OF033ClientView";

export const dynamic = "force-dynamic";

export default async function OF033DailyDeliveryReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  let accessibleNames: string[] | null = null;
  if (accessibleProjectIds !== null) {
    const accessibleProjects = await prisma.project.findMany({
      where: { id: { in: accessibleProjectIds } },
      select: { name: true, code: true },
    });
    accessibleNames = accessibleProjects.flatMap((p) => [p.name, p.code]);
  }

  const deliveryWhere = accessibleNames !== null ? { projectName: { in: accessibleNames } } : undefined;

  const [deliveriesRaw, distinctCategoriesRaw, distinctProjectsRaw] = await Promise.all([
    prisma.dailyDeliveryLog.findMany({
      where: deliveryWhere,
      orderBy: [{ deliveryDate: "desc" }, { createdAt: "desc" }],
    }),
    prisma.dailyDeliveryLog.groupBy({
      where: deliveryWhere,
      by: ["category"],
    }),
    prisma.dailyDeliveryLog.groupBy({
      where: deliveryWhere,
      by: ["projectName"],
    }),
  ]);

  const deliveries: SerializedDailyDeliveryLog[] = deliveriesRaw.map((d) => ({
    id: d.id,
    docNo: d.docNo || "OF/TNT/SUP/033",
    formCode: "MODEL SUP-01",
    docRef: "OF/AGA/MAT/033",
    issueNo: "01 • 2026",
    projectName: d.projectName,
    category: d.category,
    itemDescription: d.itemDescription,
    unit: d.unit,
    quantity: Number(d.quantity),
    issueVoucherNo: d.issueVoucherNo,
    receiptVoucherNo: d.receiptVoucherNo,
    deliveryDate: d.deliveryDate ? d.deliveryDate.toISOString() : null,
    deliveryDateStr: d.deliveryDateStr,
    fromSource: d.fromSource,
    plateNo: d.plateNo,
    damagedQty: d.damagedQty ? Number(d.damagedQty) : null,
    shortageQty: d.shortageQty ? Number(d.shortageQty) : null,
    remarks: d.remarks,
    isDigitalVoucher: d.isDigitalVoucher,
    digitalSignatureHash: d.digitalSignatureHash,
    authorizationTier: d.authorizationTier,
    createdAt: d.createdAt.toISOString(),
    updatedAt: d.updatedAt.toISOString(),
  }));

  const categories = distinctCategoriesRaw.map((c) => c.category).sort();
  const projects = distinctProjectsRaw.map((p) => p.projectName).sort();

  return (
    <OF033ClientView
      deliveries={deliveries}
      categories={categories}
      projects={projects}
    />
  );
}
