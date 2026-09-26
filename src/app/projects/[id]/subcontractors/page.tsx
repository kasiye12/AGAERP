import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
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
    tinNumber: sc.tinNumber,
    contractSum: sc.contractSum ? Number(sc.contractSum) : null,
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
