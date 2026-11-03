import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import { ArrowLeft, FileCheck } from "lucide-react";
import NewCertificateForm, {
  SubcontractorOption,
  BoqItemOption,
  PriorPaymentMap,
} from "./NewCertificateForm";

export default async function NewCertificatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ subContractorId?: string }>;
}) {
  const { id: projectId } = await params;
  const { subContractorId } = await searchParams;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (userId) {
    const access = await checkUserProjectAccess(userId, projectId, "SUBCONTRACTORS");
    if (!access.allowed) {
      redirect(`/unauthorized?from=/projects/${projectId}/subcontractors/new-cert&module=SUBCONTRACTORS`);
    }
  }

  const [project, boqItemsRaw, priorCerts] = await Promise.all([
    prisma.project.findUnique({
      where: { id: projectId },
      include: {
        subContractors: {
          include: {
            paymentCertificates: {
              select: { id: true, certificateNo: true, amount: true, status: true },
            },
          },
          orderBy: { name: "asc" },
        },
      },
    }),
    prisma.boqItem.findMany({
      where: { projectId },
      include: {
        costCategory: { select: { id: true, code: true, name: true } },
      },
      orderBy: [{ displayOrder: "asc" }, { itemNumber: "asc" }],
    }),
    prisma.paymentCertificate.findMany({
      where: {
        subContractor: { projectId },
      },
      include: {
        items: true,
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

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

  const serializedBoqItems: BoqItemOption[] = boqItemsRaw.map((b) => ({
    id: b.id,
    itemNumber: b.itemNumber,
    description: b.description,
    unit: b.unit,
    quantity: Number(b.quantity),
    unitRate: Number(b.unitRate),
    revenueAmount: Number(b.revenueAmount) || Number(b.quantity) * Number(b.unitRate),
    categoryCode: b.costCategory?.code || null,
    categoryName: b.costCategory?.name || null,
  }));

  const priorPayments: PriorPaymentMap = {};

  for (const sc of project.subContractors) {
    const certs = priorCerts.filter((c) => c.subContractorId === sc.id);
    const byBoqId: Record<string, { qty: number; amount: number }> = {};
    const byItemNum: Record<string, { qty: number; amount: number }> = {};
    const byDesc: Record<string, { qty: number; amount: number }> = {};

    for (const cert of certs) {
      if (cert.items && cert.items.length > 0) {
        for (const item of cert.items) {
          const q = Number(item.currentQty) || 0;
          const a = Number(item.currentAmount) || 0;
          if (item.boqItemId) {
            byBoqId[item.boqItemId] = {
              qty: (byBoqId[item.boqItemId]?.qty || 0) + q,
              amount: (byBoqId[item.boqItemId]?.amount || 0) + a,
            };
          }
          if (item.itemNumber) {
            byItemNum[item.itemNumber] = {
              qty: (byItemNum[item.itemNumber]?.qty || 0) + q,
              amount: (byItemNum[item.itemNumber]?.amount || 0) + a,
            };
          }
          if (item.description) {
            const key = item.description.trim().toLowerCase();
            byDesc[key] = {
              qty: (byDesc[key]?.qty || 0) + q,
              amount: (byDesc[key]?.amount || 0) + a,
            };
          }
        }
      } else {
        const q = Number(cert.currentQty) || 0;
        const a = Number(cert.amount) || 0;
        if (cert.description) {
          const key = cert.description.trim().toLowerCase();
          byDesc[key] = {
            qty: (byDesc[key]?.qty || 0) + q,
            amount: (byDesc[key]?.amount || 0) + a,
          };
        }
      }
    }

    priorPayments[sc.id] = {
      byBoqId,
      byItemNum,
      byDesc,
      count: certs.length,
      lastCertNo: certs[certs.length - 1]?.certificateNo,
    };
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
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
              Issue Subcontract Payment Certificate & Summary (Model IPC-01)
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              የንዑስ ተቋራጭ የክፍያ ማጠቃለያ ሰነድ • Project: {project.name} ({project.code})
            </p>
          </div>
          <div className="text-xs font-mono text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-slate-800 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700">
            FIDIC Subcontract 2011 / Ethiopian PPA Standard
          </div>
        </div>
      </div>

      <NewCertificateForm
        projectId={projectId}
        projectCode={project.code}
        projectName={project.name}
        subContractors={serializedSubcontractors}
        boqItems={serializedBoqItems}
        priorPayments={priorPayments}
        initialSubContractorId={subContractorId}
        defaultCertNo={defaultCertNo}
      />
    </div>
  );
}
