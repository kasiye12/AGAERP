import { prisma } from "@/lib/prisma";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import SubcontractorsClientView, {
  SerializedProjectDetail,
  SerializedSubcontractor,
  SerializedPaymentCertificate,
} from "./SubcontractorsClientView";

export const dynamic = "force-dynamic";

export default async function SubContractorsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (userId) {
    const access = await checkUserProjectAccess(userId, resolvedParams.id, "SUBCONTRACTORS");
    if (!access.allowed) {
      redirect(`/unauthorized?from=/projects/${resolvedParams.id}/subcontractors&module=SUBCONTRACTORS`);
    }
  }

  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      subContractors: {
        include: {
          paymentCertificates: {
            orderBy: { certificateNo: "desc" },
          },
        },
        orderBy: { agreementDate: "desc" },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const serializedProject: SerializedProjectDetail = {
    id: project.id,
    name: project.name,
    code: project.code,
    location: project.location,
    budget: project.budget ? Number(project.budget) : null,
  };

  const serializedSubcontractors: SerializedSubcontractor[] = project.subContractors.map((sc) => ({
    id: sc.id,
    name: sc.name,
    trade: sc.trade,
    agreementDate: sc.agreementDate.toISOString(),
    status: sc.status,
    performanceRating: sc.performanceRating,
    adequateManpower: sc.adequateManpower,
    qualityOfWork: sc.qualityOfWork,
    agreementNo: sc.agreementNo,
    tinNumber: sc.tinNumber,
    vatNumber: sc.vatNumber,
    contractSum: sc.contractSum ? Number(sc.contractSum) : null,
    advancePayment: sc.advancePayment ? Number(sc.advancePayment) : 0,
    advanceRecoveryRate: sc.advanceRecoveryRate ? Number(sc.advanceRecoveryRate) : 20,
    recoveredAdvance: sc.recoveredAdvance ? Number(sc.recoveredAdvance) : 0,
    retentionRate: sc.retentionRate ? Number(sc.retentionRate) : 5,
    cumulativeRetention: sc.cumulativeRetention ? Number(sc.cumulativeRetention) : 0,
    contactPerson: sc.contactPerson,
    contactPhone: sc.contactPhone,
    evaluationNotes: sc.evaluationNotes,
    projectId: sc.projectId,
    paymentCertificates: sc.paymentCertificates.map((c) => ({
      id: c.id,
      certificateNo: c.certificateNo,
      description: c.description,
      unit: c.unit,
      rate: Number(c.rate),
      previousQty: Number(c.previousQty),
      currentQty: Number(c.currentQty),
      amount: Number(c.amount),
      grossAmount: c.grossAmount ? Number(c.grossAmount) : Number(c.amount),
      advanceDeduction: c.advanceDeduction ? Number(c.advanceDeduction) : 0,
      retentionDeduction: c.retentionDeduction ? Number(c.retentionDeduction) : 0,
      materialFuelDeduction: c.materialFuelDeduction ? Number(c.materialFuelDeduction) : 0,
      otherDeductions: c.otherDeductions ? Number(c.otherDeductions) : 0,
      vatRate: c.vatRate ? Number(c.vatRate) : 15,
      vatAmount: c.vatAmount ? Number(c.vatAmount) : 0,
      whtRate: c.whtRate ? Number(c.whtRate) : 3,
      whtAmount: c.whtAmount ? Number(c.whtAmount) : 0,
      netPayable: c.netPayable ? Number(c.netPayable) : Number(c.amount),
      paymentVoucherId: c.paymentVoucherId,
      status: c.status,
      subContractorId: c.subContractorId,
    })),
  }));

  return (
    <SubcontractorsClientView
      project={serializedProject}
      subContractors={serializedSubcontractors}
    />
  );
}
