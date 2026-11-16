import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  getBankChecks,
  getCheckTemplates,
  getCheckPrintLogs,
  getCheckSecurityStats,
  getChequeBooks,
} from "./actions";
import { ChecksClientView } from "./ChecksClientView";

export const metadata = {
  title: "Bank Check Printing & Security Management • TNT ERP",
  description: "Dynamic bank check templates, calibration studio, and reprint authorization security system.",
};

export default async function CheckManagementPage() {
  const session = await getServerSession(authOptions);

  const currentUser = {
    username: session?.user?.username || (session?.user as any)?.name || "system_user",
    role: (session?.user as any)?.role || "User",
    isAdmin:
      (session?.user as any)?.role?.code === "ROLE_SYS_ADMIN" ||
      (session?.user as any)?.role?.name?.toLowerCase().includes("admin") ||
      session?.user?.username === "admin",
  };

  const [
    checks,
    templates,
    reprintRequests,
    auditLogs,
    stats,
    bankAccounts,
    paymentVouchers,
    chequeBooks,
  ] = await Promise.all([
    getBankChecks(),
    getCheckTemplates(),
    prisma.checkReprintRequest.findMany({
      include: {
        check: {
          select: {
            id: true,
            checkNumber: true,
            payeeName: true,
            amount: true,
            bankAccount: { select: { bankName: true, accountNumber: true } },
          },
        },
      },
      orderBy: { requestedAt: "desc" },
      take: 50,
    }),
    getCheckPrintLogs(undefined, 100),
    getCheckSecurityStats(),
    prisma.bankAccount.findMany({
      where: { status: "ACTIVE" },
      select: {
        id: true,
        bankName: true,
        accountNumber: true,
        branchName: true,
        currency: true,
        defaultTemplateId: true,
      },
      orderBy: { bankName: "asc" },
    }),
    prisma.paymentVoucher.findMany({
      where: {
        status: { in: ["APPROVED", "VERIFIED", "POSTED", "DISBURSED"] },
      },
      include: {
        project: { select: { id: true, code: true, name: true } },
        supplier: { select: { id: true, name: true } },
        subContractor: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    getChequeBooks(),
  ]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
      <ChecksClientView
        initialChecks={checks}
        initialTemplates={templates}
        initialReprintRequests={reprintRequests}
        initialAuditLogs={auditLogs}
        initialStats={stats}
        initialChequeBooks={chequeBooks}
        bankAccounts={bankAccounts}
        paymentVouchers={paymentVouchers}
        currentUser={currentUser}
      />
    </div>
  );
}
