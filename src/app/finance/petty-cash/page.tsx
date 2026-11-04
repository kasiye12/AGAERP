import { prisma } from "@/lib/prisma";
import { PettyCashClientView } from "./PettyCashClientView";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";

export const dynamic = "force-dynamic";

export default async function PettyCashPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "VIEW_FINANCIALS")
    : null;

  const floatWhere = accessibleProjectIds !== null ? { projectId: { in: accessibleProjectIds } } : undefined;
  const voucherWhere = accessibleProjectIds !== null ? { imprestFloat: { projectId: { in: accessibleProjectIds } } } : undefined;
  const replenishmentWhere = accessibleProjectIds !== null ? { imprestFloat: { projectId: { in: accessibleProjectIds } } } : undefined;
  const projectWhere = accessibleProjectIds !== null ? { id: { in: accessibleProjectIds } } : undefined;

  const [floats, vouchers, replenishments, projects] = await Promise.all([
    prisma.siteImprestFloat.findMany({
      where: floatWhere,
      include: {
        project: true,
      },
      orderBy: { floatCode: "asc" },
    }),
    prisma.pettyCashVoucher.findMany({
      where: voucherWhere,
      include: {
        imprestFloat: {
          include: {
            project: true,
          },
        },
      },
      orderBy: { voucherDate: "desc" },
    }),
    prisma.imprestReplenishment.findMany({
      where: replenishmentWhere,
      include: {
        imprestFloat: {
          include: {
            project: true,
          },
        },
      },
      orderBy: { requestDate: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <PettyCashClientView
        floats={floats}
        vouchers={vouchers}
        replenishments={replenishments}
        projects={projects}
      />
    </div>
  );
}
