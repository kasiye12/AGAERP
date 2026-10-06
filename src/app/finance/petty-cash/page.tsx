import { prisma } from "@/lib/prisma";
import { PettyCashClientView } from "./PettyCashClientView";

export const dynamic = "force-dynamic";

export default async function PettyCashPage() {
  const [floats, vouchers, replenishments, projects] = await Promise.all([
    prisma.siteImprestFloat.findMany({
      include: {
        project: true,
      },
      orderBy: { floatCode: "asc" },
    }),
    prisma.pettyCashVoucher.findMany({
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
