import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF056ClientView,
  SerializedContraCharge,
} from "./OF056ClientView";

export const dynamic = "force-dynamic";

export default async function OF056ContraChargeReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "SUBCONTRACTORS")
    : null;

  const projectWhereClause =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectFilterWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const [chargesRaw, projects] = await Promise.all([
    prisma.subcontractorContraCharge.findMany({
      where: projectWhereClause,
      include: {
        project: true,
        subContractor: true,
      },
      orderBy: {
        chargeDate: "desc",
      },
    }),
    prisma.project.findMany({
      where: projectFilterWhere,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: {
        code: "asc",
      },
    }),
  ]);

  const serializedCharges: SerializedContraCharge[] = chargesRaw.map((c) => ({
    id: c.id,
    chargeRef: c.chargeRef,
    docRef: c.docRef,
    subContractorId: c.subContractorId,
    subContractorName: c.subContractor?.name || "Unknown Subcontractor",
    subContractorTrade: c.subContractor?.trade || "General Works",
    subContractorTin: c.subContractor?.tinNumber || null,
    subContractorVat: c.subContractor?.vatNumber || null,
    projectId: c.projectId,
    projectName: c.project?.name || "Corporate Account",
    projectCode: c.project?.code || "HO",
    projectLocation: c.project?.location || null,
    chargeCategory: c.chargeCategory,
    chargeDate: c.chargeDate.toISOString(),
    description: c.description,
    supportingDocRef: c.supportingDocRef,
    quantity: c.quantity !== null && c.quantity !== undefined ? Number(c.quantity) : null,
    unitOfMeasure: c.unitOfMeasure,
    unitRate: c.unitRate !== null && c.unitRate !== undefined ? Number(c.unitRate) : null,
    grossAmount: Number(c.grossAmount),
    administrativeMarkup: c.administrativeMarkup !== null && c.administrativeMarkup !== undefined ? Number(c.administrativeMarkup) : null,
    markupAmount: c.markupAmount !== null && c.markupAmount !== undefined ? Number(c.markupAmount) : null,
    totalChargeAmount: Number(c.totalChargeAmount),
    deductedFromIpcRef: c.deductedFromIpcRef,
    status: c.status,
    issuedBy: c.issuedBy,
    subcontractorRepresentative: c.subcontractorRepresentative,
    pmApprovedBy: c.pmApprovedBy,
    agreedDate: c.agreedDate ? c.agreedDate.toISOString() : null,
    disputeNotes: c.disputeNotes,
    remarks: c.remarks,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  }));

  return (
    <div className="container mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <OF056ClientView
        charges={serializedCharges}
        projects={projects}
      />
    </div>
  );
}
