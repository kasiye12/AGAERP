import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  OF042ClientView,
  SerializedIpcRecord,
} from "./OF042ClientView";

export const dynamic = "force-dynamic";

export default async function OfficialOF042IpcPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const [certificatesRaw, projectsRaw] = await Promise.all([
    prisma.paymentCertificate.findMany({
      include: {
        subContractor: {
          include: {
            project: {
              select: { id: true, code: true, name: true, location: true },
            },
          },
        },
        items: {
          orderBy: { itemNumber: "asc" },
        },
        paymentVoucher: true,
      },
      orderBy: { certificateNo: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { code: "asc" },
    }),
  ]);

  const serializedRecords: SerializedIpcRecord[] = certificatesRaw.map((c) => ({
    id: c.id,
    certificateNo: c.certificateNo,
    description: c.description,
    unit: c.unit,
    rate: Number(c.rate),
    previousQty: Number(c.previousQty),
    currentQty: Number(c.currentQty),
    amount: Number(c.amount),
    status: c.status,
    grossAmount: c.grossAmount ? Number(c.grossAmount) : Number(c.amount),
    advanceDeduction: Number(c.advanceDeduction || 0),
    retentionDeduction: Number(c.retentionDeduction || 0),
    materialFuelDeduction: Number(c.materialFuelDeduction || 0),
    otherDeductions: Number(c.otherDeductions || 0),
    vatRate: Number(c.vatRate || 15),
    vatAmount: Number(c.vatAmount || 0),
    whtRate: Number(c.whtRate || 2),
    whtAmount: Number(c.whtAmount || 0),
    netPayable: c.netPayable ? Number(c.netPayable) : Number(c.amount),
    paymentVoucherNo: c.paymentVoucher ? c.paymentVoucher.voucherNo : null,
    createdAt: c.createdAt.toISOString(),
    subContractorId: c.subContractorId,
    subContractor: {
      id: c.subContractor.id,
      name: c.subContractor.name,
      trade: c.subContractor.trade,
      agreementNo: c.subContractor.agreementNo,
      tinNumber: c.subContractor.tinNumber,
      vatNumber: c.subContractor.vatNumber,
      contractSum: Number(c.subContractor.contractSum),
      advancePayment: Number(c.subContractor.advancePayment),
      advanceRecoveryRate: Number(c.subContractor.advanceRecoveryRate),
      recoveredAdvance: Number(c.subContractor.recoveredAdvance),
      retentionRate: Number(c.subContractor.retentionRate),
      cumulativeRetention: Number(c.subContractor.cumulativeRetention),
      projectId: c.subContractor.projectId,
      project: {
        id: c.subContractor.project.id,
        code: c.subContractor.project.code,
        name: c.subContractor.project.name,
        location: c.subContractor.project.location,
      },
    },
    items: c.items.map((it) => ({
      id: it.id,
      itemNumber: it.itemNumber,
      description: it.description,
      unit: it.unit,
      rate: Number(it.rate),
      contractQty: Number(it.contractQty),
      contractAmount: Number(it.contractAmount),
      previousQty: Number(it.previousQty),
      previousAmount: Number(it.previousAmount),
      currentQty: Number(it.currentQty),
      currentAmount: Number(it.currentAmount),
      todateQty: Number(it.todateQty),
      todateAmount: Number(it.todateAmount),
      remark: it.remark,
    })),
  }));

  return (
    <OF042ClientView
      records={serializedRecords}
      projects={projectsRaw}
    />
  );
}
