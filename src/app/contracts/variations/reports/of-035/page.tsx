import { prisma } from "@/lib/prisma";
import {
  OF035ClientView,
  SerializedVariationDossier,
} from "./OF035ClientView";

export const dynamic = "force-dynamic";

export default async function OfficialOF035ReportPage() {
  const [variationsRaw, projects] = await Promise.all([
    prisma.subcontractorVariationOrder.findMany({
      include: {
        project: true,
        subContractor: true,
      },
      orderBy: { effectiveDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const variations: SerializedVariationDossier[] = variationsRaw.map((v) => ({
    id: v.id,
    voNumber: v.voNumber,
    formCode: v.formCode || "FORM OF-059",
    docRef: v.docRef || "OF/AGA/CON/035",
    issueNo: v.issueNo || "02 • 2026",
    subContractorId: v.subContractorId,
    subcontractorName: v.subContractor?.name || "General Subcontractor",
    subcontractorTrade: v.subContractor?.trade || "Civil & Structural Works",
    agreementNo: v.subContractor?.agreementNo || null,
    projectId: v.projectId,
    projectCode: v.project?.code || "HO",
    projectName: v.project?.name || "Main Project",
    projectLocation: v.project?.location || null,
    title: v.title,
    variationType: v.variationType,
    description: v.description,
    boqItemRef: v.boqItemRef,
    unit: v.unit,
    quantity: Number(v.quantity || 1),
    unitRate: Number(v.unitRate || 0),
    amount: Number(v.amount || 0),
    eotDays: v.eotDays || 0,
    baseContractSum: Number(v.baseContractSum || 0),
    previousVoSum: Number(v.previousVoSum || 0),
    revisedSubcontractSum: Number(v.revisedSubcontractSum || 0),
    justification: v.justification,
    siteInstructionRef: v.siteInstructionRef,
    consultantApprovalRef: v.consultantApprovalRef,
    status: v.status,
    effectiveDate: v.effectiveDate.toISOString(),
    preparedBy: v.preparedBy,
    reviewedBy: v.reviewedBy,
    certifiedBy: v.certifiedBy,
    approvedBy: v.approvedBy,
  }));

  return <OF035ClientView variations={variations} projects={projects} />;
}
