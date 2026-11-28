import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OF018ClientView } from "./OF018ClientView";
import { redirect } from "next/navigation";

export const metadata = {
  title: "OF/AGA/FIN/018 Cheque Book Register & Bank Check Disbursement Dossier • TNT ERP",
  description: "Official Tier-1 Cheque Register, Bank Disbursement Audit, and Treasury Remittance Certificate.",
};

export default async function ChequeDisbursementReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/auth/signin");
  }

  const [checksRaw, bankAccounts, chequeBooks] = await Promise.all([
    prisma.bankCheck.findMany({
      orderBy: [{ checkDate: "desc" }, { createdAt: "desc" }],
      include: {
        bankAccount: {
          select: {
            id: true,
            bankName: true,
            accountNumber: true,
            branchName: true,
            currency: true,
            currentBookBalance: true,
            currentBankBalance: true,
          },
        },
        chequeBook: {
          select: {
            id: true,
            bookNumber: true,
            seriesPrefix: true,
            startCheckNo: true,
            endCheckNo: true,
            totalLeaves: true,
            usedLeaves: true,
            availableLeaves: true,
            custodian: true,
            status: true,
          },
        },
        paymentVoucher: {
          select: {
            id: true,
            voucherNo: true,
            description: true,
          },
        },
        reprintRequests: {
          select: {
            id: true,
            reasonCategory: true,
            reason: true,
            status: true,
            requestedByName: true,
            requestedAt: true,
            reviewedByName: true,
            reviewedAt: true,
            authToken: true,
          },
        },
      },
    }),
    prisma.bankAccount.findMany({
      select: {
        id: true,
        bankName: true,
        accountNumber: true,
        branchName: true,
        currency: true,
      },
      orderBy: { bankName: "asc" },
    }),
    prisma.chequeBook.findMany({
      select: {
        id: true,
        bookNumber: true,
        bankAccountId: true,
        totalLeaves: true,
        usedLeaves: true,
        availableLeaves: true,
        custodian: true,
        status: true,
      },
      orderBy: { bookNumber: "asc" },
    }),
  ]);

  const serializedChecks = checksRaw.map((c) => ({
    id: c.id,
    checkNumber: c.checkNumber,
    bankAccountId: c.bankAccountId,
    bankName: c.bankAccount?.bankName || "Unknown Bank",
    accountNumber: c.bankAccount?.accountNumber || "N/A",
    branchName: c.bankAccount?.branchName || "Main Branch",
    chequeBookId: c.chequeBookId,
    bookNumber: c.chequeBook?.bookNumber || null,
    seriesPrefix: c.chequeBook?.seriesPrefix || null,
    custodian: c.chequeBook?.custodian || null,
    voucherNo: c.paymentVoucher?.voucherNo || c.voucherNo || null,
    paymentVoucherDesc: c.paymentVoucher?.description || null,
    payeeName: c.payeeName,
    payeeNameAmharic: c.payeeNameAmharic,
    amount: Number(c.amount) || 0,
    currency: c.currency || "ETB",
    checkDate: c.checkDate ? c.checkDate.toISOString() : new Date().toISOString(),
    checkDateEth: c.checkDateEth,
    memo: c.memo,
    isAccountPayee: Boolean(c.isAccountPayee),
    isBearerStruck: Boolean(c.isBearerStruck),
    signatories: c.signatories,
    isSecurityCheck: Boolean(c.isSecurityCheck),
    securityBeneficiary: c.securityBeneficiary,
    securityPurpose: c.securityPurpose,
    securityExpiryDate: c.securityExpiryDate ? c.securityExpiryDate.toISOString() : null,
    securityReturned: Boolean(c.securityReturned),
    clearanceDate: c.clearanceDate ? c.clearanceDate.toISOString() : null,
    clearanceRef: c.clearanceRef,
    bouncedDate: c.bouncedDate ? c.bouncedDate.toISOString() : null,
    bouncedReason: c.bouncedReason,
    cancelledDate: c.cancelledDate ? c.cancelledDate.toISOString() : null,
    cancelledReason: c.cancelledReason,
    stopPaymentNoticeRef: c.stopPaymentNoticeRef,
    status: c.status,
    printCount: c.printCount || 0,
    firstPrintedAt: c.firstPrintedAt ? c.firstPrintedAt.toISOString() : null,
    firstPrintedByName: c.firstPrintedByName,
    lastPrintedAt: c.lastPrintedAt ? c.lastPrintedAt.toISOString() : null,
    lastPrintedByName: c.lastPrintedByName,
    reprintRequests: (c.reprintRequests || []).map((r) => ({
      id: r.id,
      reasonCategory: r.reasonCategory,
      reason: r.reason,
      status: r.status,
      requestedByName: r.requestedByName,
      requestedAt: r.requestedAt ? r.requestedAt.toISOString() : null,
      reviewedByName: r.reviewedByName,
      reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
      authToken: r.authToken,
    })),
  }));

  const serializedBankAccounts = bankAccounts.map((b) => ({
    id: b.id,
    bankName: b.bankName,
    accountNumber: b.accountNumber,
    branchName: b.branchName,
    currency: b.currency,
  }));

  const serializedChequeBooks = chequeBooks.map((cb) => ({
    id: cb.id,
    bookNumber: cb.bookNumber,
    bankAccountId: cb.bankAccountId,
    totalLeaves: cb.totalLeaves,
    usedLeaves: cb.usedLeaves,
    availableLeaves: cb.availableLeaves,
    custodian: cb.custodian,
    status: cb.status,
  }));

  return (
    <OF018ClientView
      initialChecks={serializedChecks}
      bankAccounts={serializedBankAccounts}
      chequeBooks={serializedChequeBooks}
    />
  );
}
