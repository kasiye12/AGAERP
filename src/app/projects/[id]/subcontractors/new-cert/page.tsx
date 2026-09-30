import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileCheck } from "lucide-react";
import NewCertificateForm, { SubcontractorOption } from "./NewCertificateForm";

export default async function NewCertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ subContractorId?: string }>;
}) {
  const { id: projectId } = await params;
  const { subContractorId } = await searchParams;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      subContractors: {
        include: {
          paymentCertificates: {
            select: { id: true },
          },
        },
        orderBy: { name: "asc" },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const defaultCertNo = `IPC-${project.code}-${Date.now().toString().slice(-4)}`;

  const serializedSubcontractors: SubcontractorOption[] = project.subContractors.map((sc) => ({
    id: sc.id,
    name: sc.name,
    trade: sc.trade,
    agreementNo: sc.agreementNo,
    tinNumber: sc.tinNumber,
    vatNumber: sc.vatNumber,
    contractSum: sc.contractSum ? Number(sc.contractSum) : null,
    advancePayment: sc.advancePayment ? Number(sc.advancePayment) : 0,
    advanceRecoveryRate: sc.advanceRecoveryRate ? Number(sc.advanceRecoveryRate) : 20.0,
    recoveredAdvance: sc.recoveredAdvance ? Number(sc.recoveredAdvance) : 0,
    retentionRate: sc.retentionRate ? Number(sc.retentionRate) : 5.0,
    cumulativeRetention: sc.cumulativeRetention ? Number(sc.cumulativeRetention) : 0,
    contactPerson: sc.contactPerson,
    contactPhone: sc.contactPhone,
    paymentCertificatesCount: sc.paymentCertificates.length,
  }));

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-16">
      <div>
        <Link
          href={`/projects/${projectId}/subcontractors`}
          className="inline-flex items-center text-xs font-semibold text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-2 transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Subcontractors Register
        </Link>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileCheck className="w-6 h-6 text-blue-600" />
              Issue Interim Payment Certificate (Model IPC-01)
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              የመካከለኛ ክፍያ ማረጋገጫ ሰነድ • Project: {project.name} ({project.code})
            </p>
          </div>
          <div className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700">
            FIDIC 1999 Red Book / Ethiopian PPA Standard
          </div>
        </div>
      </div>

      <NewCertificateForm
        projectId={projectId}
        projectCode={project.code}
        projectName={project.name}
        subContractors={serializedSubcontractors}
        initialSubContractorId={subContractorId}
        defaultCertNo={defaultCertNo}
      />
    </div>
  );
}
