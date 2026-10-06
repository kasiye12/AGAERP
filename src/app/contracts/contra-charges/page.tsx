import { prisma } from "@/lib/prisma";
import { ContraChargeClientView } from "./ContraChargeClientView";

export const dynamic = "force-dynamic";

export default async function ContraChargesPage() {
  const [charges, projects, subcontractors] = await Promise.all([
    prisma.subcontractorContraCharge.findMany({
      include: {
        subContractor: true,
        project: true,
      },
      orderBy: { chargeDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
    prisma.subContractor.findMany({
      select: {
        id: true,
        name: true,
        trade: true,
        agreementNo: true,
        contractSum: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <ContraChargeClientView
        charges={charges}
        projects={projects}
        subcontractors={subcontractors}
      />
    </div>
  );
}
