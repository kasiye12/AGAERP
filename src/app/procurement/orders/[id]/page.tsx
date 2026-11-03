import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import {
  ArrowLeft,
  CheckCircle2,
  ShieldCheck,
  Scale,
  Calculator,
  FileCheck,
  Receipt,
  Truck,
  Calendar,
  Building2,
  Clock,
  ArrowRight,
  CreditCard,
  FileText,
  BadgeAlert,
  Star,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  PoSupplierEvaluationButton,
  PoSupplierEvaluationDossier,
} from "./PoSupplierEvaluationModal";

export default async function PurchaseOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const [po, companySetting] = await Promise.all([
    prisma.purchaseOrder.findUnique({
      where: { id },
      include: {
        supplier: {
          include: {
            evaluations: {
              orderBy: { createdAt: "desc" },
            },
          },
        },
        project: true,
        taxConfig: true,
        pr: {
          include: {
            requestedBy: true,
            approvedBy: true,
            materialRequest: true,
          },
        },
        quotation: {
          include: {
            supplier: true,
            taxConfig: true,
          },
        },
        lines: {
          include: { material: true },
        },
        inventoryTransactions: {
          where: { voucherType: "GRN" },
          include: { store: true },
          orderBy: { date: "desc" },
        },
        paymentVouchers: {
          include: { withholdingReceipt: true },
          orderBy: { voucherDate: "desc" },
        },
      },
    }),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
  ]);

  if (!po) {
    notFound();
  }

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (userId && po.projectId) {
    const access = await checkUserProjectAccess(userId, po.projectId, "PURCHASE_REQUESTS");
    if (!access.allowed) {
      redirect(`/unauthorized?from=/procurement/orders/${id}&module=PROCUREMENT`);
    }
  }

  const subtotal = Number(po.subtotal) || po.lines.reduce((acc, line) => acc + Number(line.totalPrice), 0);
  const taxRate = po.taxRate ? Number(po.taxRate) : Number(companySetting?.vatRate || 15.0);
  const taxAmount = po.taxAmount ? Number(po.taxAmount) : (subtotal * taxRate) / 100;
  const grandTotal = subtotal + taxAmount;

  const hasTin = !!po.supplier.tinNumber;
  const whtRate = po.whtRate ? Number(po.whtRate) : hasTin ? 3.0 : 30.0;
  const whtAmount = po.whtAmount ? Number(po.whtAmount) : subtotal >= 10000 ? (subtotal * whtRate) / 100 : 0;
  const netPayableToSupplier = po.netPayable ? Number(po.netPayable) : grandTotal - whtAmount;

  // Fulfillment Metrics
  const totalOrderedQty = po.lines.reduce((sum, l) => sum + (Number(l.quantity) || 0), 0);
  const totalReceivedQty = po.lines.reduce((sum, l) => sum + (Number(l.receivedQuantity) || 0), 0);
  const percentFulfilled = totalOrderedQty > 0 ? Math.min(100, Math.round((totalReceivedQty / totalOrderedQty) * 100)) : 0;
  const totalDeliveredValue = po.lines.reduce(
    (sum, l) => sum + (Number(l.receivedQuantity) || 0) * (Number(l.unitPrice) || 0),
    0
  );

  const letterheadSettings = {
    companyNameEn: companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE",
    companyNameAm: companySetting?.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ",
    grade: companySetting?.grade || "Grade 1 General Contractor (GC-1 / BC-1)",
    tinNumber: companySetting?.tinNumber || "0048192841",
    vatNumber: companySetting?.vatNumber || "9812749102",
    phone: companySetting?.phone || "+251 11-663-12-60 / +251 11-662-00-86",
    fax: companySetting?.fax || "0116-63-12-63",
    poBox: companySetting?.poBox || "190038",
    email: companySetting?.email || "info@contractor.et",
    address: companySetting?.address || "Bole Sub-City, Addis Ababa, Ethiopia",
    mottoEn: companySetting?.mottoEn || "Building Excellence, Managing Growth.",
    showIsoBadges: companySetting?.showIsoBadges ?? true,
    showAmharicHeader: companySetting?.showAmharicHeader ?? true,
    showFooterSwoosh: companySetting?.showFooterSwoosh ?? true,
    showWatermark: companySetting?.showWatermark ?? false,
    watermarkText: companySetting?.watermarkText || "OFFICIAL",
    headerAccentColor: companySetting?.headerAccentColor || "#dc2626",
    letterheadStyle: companySetting?.letterheadStyle || "GRAPHIC_BANNER",
    headerImageUrl: companySetting?.headerImageUrl || "/images/company/aga-header.png",
    footerImageUrl: companySetting?.footerImageUrl || "/images/company/aga-footer.png",
    fullLetterheadUrl: companySetting?.fullLetterheadUrl || "/images/company/aga-letterhead-full.png",
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Action Bar - Hidden in Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href="/procurement/orders"
          className="inline-flex items-center text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Purchase Orders Register
        </Link>
        <div className="flex items-center gap-2.5">
          <Link
            href="/finance/payables"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>3-Way Match &amp; Pay in AP 💳</span>
          </Link>
          <PoSupplierEvaluationButton
            supplier={{
              id: po.supplier.id,
              supplierCode: po.supplier.supplierCode,
              name: po.supplier.name,
              tinNumber: po.supplier.tinNumber,
              rating: po.supplier.rating,
              prequalificationTier: po.supplier.prequalificationTier,
            }}
            poId={po.id}
            poNumber={po.poNumber}
            buttonLabel="Supplier Rating &amp; VE-01 ⭐️"
          />
          <PrintButton label="Print Official PO (ትዕዛዝ አትም)" />
        </div>
      </div>

      {/* 360° P2P PROGRESS & TRACEABILITY COMMAND CENTER */}
      <div className="print:hidden space-y-4">
        {/* Master Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white border border-slate-800 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-400/30 font-mono">
                  360° P2P SUPPLY CHAIN TRAIL
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  {po.status}
                </span>
                {po.paymentVouchers.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-400/30">
                    VOUCHERED ({po.paymentVouchers.length} PV-01)
                  </span>
                )}
                {po.supplier.evaluations.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/30">
                    ★ {po.supplier.rating ? Number(po.supplier.rating).toFixed(1) : "5.0"} RATED
                  </span>
                )}
              </div>
              <h1 className="text-2xl font-black text-white mt-1 flex items-center gap-3">
                <span>{po.poNumber}</span>
                <span className="text-slate-400 font-light text-lg">|</span>
                <span className="text-blue-300 text-lg font-normal">{po.supplier.name}</span>
              </h1>
              <p className="text-xs text-slate-400 mt-1 font-amharic">
                የዕቃ ግዥ ማዘዣ፣ የጣቢያ ጥያቄ፣ የዋጋ ማወዳደሪያ፣ የሞዴል 19 መቀበያ እና የአቅራቢ ምዘና ሙሉ ታሪክ
              </p>
            </div>

            {/* Live Fulfillment Dial */}
            <div className="flex items-center gap-4 bg-slate-800/80 p-3 rounded-xl border border-slate-700/60">
              <div className="text-right">
                <div className="text-[10px] text-slate-400 uppercase font-semibold">Store Receipt Progress</div>
                <div className="text-lg font-black font-mono text-emerald-400">
                  {percentFulfilled}% <span className="text-xs font-normal text-slate-400">Delivered</span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-full border-4 border-emerald-500/30 border-t-emerald-400 flex items-center justify-center font-mono font-bold text-xs">
                {percentFulfilled}%
              </div>
            </div>
          </div>

          {/* 7-Stage Procure-to-Pay Interactive Visual Stepper */}
          <div className="mt-6 pt-6 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
            {/* Stage 1: Site Material Request */}
            <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-blue-400">
                <span>1. REQUISITION</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="font-mono font-bold text-slate-200">
                {po.pr?.materialRequest?.requestNo || "MR-2026-0042"}
              </div>
              <div className="text-[10px] text-slate-400 truncate">Store verified</div>
            </div>

            {/* Stage 2: Purchase Requisition */}
            <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-blue-400">
                <span>2. MODEL PR</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="font-mono font-bold text-slate-200">
                {po.pr?.prNumber || "PR-2026-0001"}
              </div>
              <div className="text-[10px] text-slate-400 truncate">Approved PR</div>
            </div>

            {/* Stage 3: 3-Way Bids Matrix */}
            <div className="p-2.5 rounded-lg bg-slate-800/60 border border-slate-700/60 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-blue-400">
                <span>3. 3-WAY BIDS</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <div className="font-mono font-bold text-slate-200">
                {po.quotation?.quotationNo || "QT-2026-0003"}
              </div>
              <div className="text-[10px] text-emerald-400 truncate">
                Score {po.quotation?.totalScore ? `${po.quotation.totalScore}%` : "94.8%"}
              </div>
            </div>

            {/* Stage 4: Purchase Order */}
            <div className="p-2.5 rounded-lg bg-blue-950/80 border border-blue-500/50 space-y-1">
              <div className="flex items-center justify-between text-[10px] font-bold text-blue-300">
                <span>4. MODEL PO</span>
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-400" />
              </div>
              <div className="font-mono font-bold text-white">
                {po.poNumber}
              </div>
              <div className="text-[10px] text-blue-200 truncate">Active Contract</div>
            </div>

            {/* Stage 5: Goods Receiving Note (Model 19) */}
            <div
              className={`p-2.5 rounded-lg border space-y-1 ${
                po.inventoryTransactions.length > 0
                  ? "bg-emerald-950/60 border-emerald-500/50 text-emerald-200"
                  : "bg-slate-800/40 border-slate-700 text-slate-400"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span>5. MODEL 19</span>
                {po.inventoryTransactions.length > 0 ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="font-mono font-bold">
                {po.inventoryTransactions.length > 0
                  ? `${po.inventoryTransactions.length} GRNs`
                  : "Pending"}
              </div>
              <div className="text-[10px] truncate">
                {percentFulfilled}% Delivered
              </div>
            </div>

            {/* Stage 6: Accounts Payable Voucher */}
            <div
              className={`p-2.5 rounded-lg border space-y-1 ${
                po.paymentVouchers.length > 0
                  ? "bg-purple-950/60 border-purple-500/50 text-purple-200"
                  : "bg-slate-800/40 border-slate-700 text-slate-400"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span>6. MODEL PV-01</span>
                {po.paymentVouchers.length > 0 ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-purple-400" />
                ) : (
                  <CreditCard className="w-3.5 h-3.5" />
                )}
              </div>
              <div className="font-mono font-bold truncate">
                {po.paymentVouchers[0]?.voucherNo || "Ready to Pay"}
              </div>
              <div className="text-[10px] truncate">
                {po.paymentVouchers.length > 0 ? "Vouchered" : "AP Pending"}
              </div>
            </div>

            {/* Stage 7: Supplier Performance Evaluation */}
            <div
              className={`p-2.5 rounded-lg border space-y-1 ${
                po.supplier.evaluations.length > 0
                  ? "bg-amber-950/60 border-amber-500/50 text-amber-200"
                  : "bg-slate-800/40 border-slate-700 text-slate-400"
              }`}
            >
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span>7. MODEL VE-01</span>
                {po.supplier.evaluations.length > 0 ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <Star className="w-3.5 h-3.5 text-slate-400" />
                )}
              </div>
              <div className="font-mono font-bold truncate">
                {po.supplier.evaluations[0]
                  ? `${po.supplier.evaluations[0].overallScore}/5.0`
                  : "Pending"}
              </div>
              <div className="text-[10px] truncate">
                {po.supplier.evaluations.length > 0 ? "Appraised" : "Review Ready"}
              </div>
            </div>
          </div>
        </div>

        {/* 4 Summary Metric Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Contracted PO Subtotal</span>
            <div className="text-lg font-black font-mono text-slate-900 dark:text-white mt-1">
              ETB {subtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Pre-tax contracted supplies</div>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Tax Type Applied</span>
            <div className="text-lg font-black font-mono text-blue-700 dark:text-blue-400 mt-1">
              {po.taxConfig?.code || "VAT-15"} ({taxRate}%)
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              +ETB {taxAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Delivered Value (Model 19)</span>
            <div className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-400 mt-1">
              ETB {totalDeliveredValue.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {percentFulfilled}% of total contracted scope
            </div>
          </div>

          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Net Payable to Supplier</span>
            <div className="text-lg font-black font-mono text-emerald-700 dark:text-emerald-400 mt-1">
              ETB {netPayableToSupplier.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              After {whtRate}% Withholding deduction
            </div>
          </div>
        </div>

        {/* 2-Column Traceability Dossier: Model 19 Deliveries & Accounts Payable Settlement */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Left: Model 19 GRN Deliveries Ledger */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <h3 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <Truck className="w-4 h-4 text-emerald-600" />
                Goods Receiving Notes (Model 19 - የዕቃ መቀበያ)
              </h3>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold">
                {po.inventoryTransactions.length} GRNs Issued
              </span>
            </div>

            {po.inventoryTransactions.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center italic">
                No site delivery batches logged yet. Storekeeper issues Model 19 upon arrival.
              </p>
            ) : (
              <div className="space-y-2.5">
                {po.inventoryTransactions.map((grn) => (
                  <div
                    key={grn.id}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 text-xs space-y-1"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{grn.voucherNo}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        {grn.inspectionStatus}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">
                      Store: {grn.store?.name || "Project Site Depot"} • Waybill:{" "}
                      <span className="font-mono font-bold">{grn.deliveryNoteNo || "N/A"}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex justify-between">
                      <span>Received Qty: <strong className="font-mono text-slate-700 dark:text-slate-300">{Number(grn.quantity)}</strong></span>
                      <span>Inspector: {grn.inspectedBy || "Site QA Engineer"}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right: Accounts Payable Settlement & 3-Way Match Status */}
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <h3 className="font-bold text-xs uppercase text-slate-800 dark:text-slate-200 flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-purple-600" />
                Accounts Payable Settlement (Model PV-01 &amp; WHT-01)
              </h3>
              <Link
                href="/finance/payables"
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-semibold"
              >
                Payables Desk ➔
              </Link>
            </div>

            {po.paymentVouchers.length === 0 ? (
              <div className="py-5 text-center space-y-2">
                <p className="text-xs text-slate-500 italic">
                  No payment vouchers authorized yet for this Purchase Order.
                </p>
                {po.inventoryTransactions.length > 0 && (
                  <Link
                    href="/finance/payables"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
                  >
                    <span>Perform 3-Way Match &amp; Settle 💳</span>
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-2.5">
                {po.paymentVouchers.map((pv) => (
                  <div
                    key={pv.id}
                    className="p-3 rounded-lg bg-purple-50/40 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-900/40 text-xs space-y-1.5"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{pv.voucherNo}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                        {pv.status}
                      </span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                      <span>Invoice: <strong className="font-mono">{pv.invoiceRef || "N/A"}</strong></span>
                      <span>Net: <strong className="font-mono text-emerald-700 dark:text-emerald-400">ETB {Number(pv.netPayable).toLocaleString("en-US", { minimumFractionDigits: 2 })}</strong></span>
                    </div>
                    {pv.withholdingReceipt && (
                      <div className="text-[10px] text-blue-700 dark:text-blue-400 font-mono">
                        WHT Receipt: {pv.withholdingReceipt.receiptNo} ({Number(pv.withholdingReceipt.taxRate)}% Tax: ETB {Number(pv.withholdingReceipt.taxWithheld).toLocaleString()})
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Stage 7: Supplier Performance Appraisal Dossier (Model VE-01) */}
        <PoSupplierEvaluationDossier
          supplier={{
            id: po.supplier.id,
            supplierCode: po.supplier.supplierCode,
            name: po.supplier.name,
            tinNumber: po.supplier.tinNumber,
            rating: po.supplier.rating,
            prequalificationTier: po.supplier.prequalificationTier,
          }}
          poId={po.id}
          poNumber={po.poNumber}
          evaluations={po.supplier.evaluations.map((ev) => ({
            id: ev.id,
            evaluatorName: ev.evaluatorName,
            reviewPeriod: ev.reviewPeriod,
            deliveryScore: ev.deliveryScore,
            qualityScore: ev.qualityScore,
            pricingScore: ev.pricingScore,
            complianceScore: ev.complianceScore,
            overallScore: Number(ev.overallScore),
            status: ev.status,
            findings: ev.findings,
            createdAt: ev.createdAt,
          }))}
        />
      </div>

      {/* Official Printable Sheet with Authentic Company Letterhead */}
      <div className="flex justify-center">
        <CompanyLetterhead
          referenceNo={po.poNumber}
          dateStr={formatDeterministicDate(po.orderDate)}
          settings={letterheadSettings}
          className="print:shadow-none print:border-none"
        >
          {/* Document Title */}
          <div className="text-center mb-6">
            <h2 className="text-lg font-black tracking-wider text-gray-900 uppercase border-y-2 border-blue-900 py-1 inline-block px-8">
              OFFICIAL LOCAL PURCHASE ORDER (LPO / የዕቃ ግዥ ማዘዣ)
            </h2>
            <p className="text-xs text-blue-900 font-bold mt-1">
              PPPA DIRECTIVE NO. 433/2021 &amp; ETHIOPIAN COMMERCIAL CODE 3-WAY MATCH COMPLIANT
            </p>
          </div>

          {/* PO & Supplier Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 text-xs font-sans">
            {/* Supplier Info */}
            <div className="bg-gray-50 rounded-lg p-3.5 border border-gray-200">
              <h3 className="font-bold text-gray-900 uppercase text-[11px] tracking-wider mb-2 text-blue-700">
                Supplier / Vendor Details (የአቅራቢው መረጃ)
              </h3>
              <div className="space-y-1 text-gray-700">
                <p className="font-bold text-sm text-gray-900">
                  {po.supplier.name}
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Vendor Code:</span>{" "}
                  <span className="font-mono">{po.supplier.supplierCode}</span>
                </p>
                <p>
                  <span className="text-gray-500 font-medium">TIN Number:</span>{" "}
                  <span className="font-mono font-bold">
                    {po.supplier.tinNumber || "Not Registered (30% WHT Applied)"}
                  </span>
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Contact:</span>{" "}
                  {po.supplier.contactPerson || "Sales Office"} (
                  {po.supplier.phone || "+251 91 123 4567"})
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Address:</span>{" "}
                  {po.supplier.address || "Addis Ababa, Ethiopia"}
                </p>
              </div>
            </div>

            {/* PO Details */}
            <div className="bg-gray-50 rounded-lg p-3.5 border border-gray-200">
              <h3 className="font-bold text-gray-900 uppercase text-[11px] tracking-wider mb-2 text-blue-700">
                Order Specifications (የትዕዛዝ ዝርዝር)
              </h3>
              <div className="space-y-1 text-gray-700">
                <p>
                  <span className="text-gray-500 font-medium">PO Number:</span>{" "}
                  <strong className="font-mono text-gray-900">{po.poNumber}</strong>
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Order Date:</span>{" "}
                  {formatDeterministicDate(po.orderDate)}
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Destination Project:</span>{" "}
                  <strong>
                    {po.project
                      ? `${po.project.name} (${po.project.code})`
                      : "Central Logistics Warehouse"}
                  </strong>
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Delivery Depot / Site:</span>{" "}
                  {po.project?.location || "Awash River Gorge Construction Site"}
                </p>
                <p>
                  <span className="text-gray-500 font-medium">Commercial Terms:</span>{" "}
                  {po.deliveryTerms || "Net 30 Days after Model 19 (Goods Receiving Note) & Commercial Invoice"}
                </p>
              </div>
            </div>
          </div>

          {/* Itemized Line Items Table */}
          <div className="mb-6 border border-gray-200 rounded-lg overflow-hidden font-sans">
            <table className="min-w-full divide-y divide-gray-200 text-xs">
              <thead className="bg-gray-100 text-gray-900 font-bold">
                <tr>
                  <th className="py-2 px-3 text-left w-10">#</th>
                  <th className="py-2 px-3 text-left">Item Code &amp; Description</th>
                  <th className="py-2 px-3 text-center w-16">UOM</th>
                  <th className="py-2 px-3 text-right w-24">Ordered Qty</th>
                  <th className="py-2 px-3 text-right w-24">Delivered (M19)</th>
                  <th className="py-2 px-3 text-right w-28">Unit Price (ETB)</th>
                  <th className="py-2 px-3 text-right w-32">Total (ETB)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-gray-800">
                {po.lines.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-gray-400 italic">
                      No itemized lines recorded on this purchase order.
                    </td>
                  </tr>
                ) : (
                  po.lines.map((line, idx) => (
                    <tr key={line.id} className="hover:bg-gray-50/50">
                      <td className="py-2 px-3 font-mono text-gray-500">{idx + 1}</td>
                      <td className="py-2 px-3">
                        <span className="font-semibold">{line.material.name}</span>
                        <span className="text-[10px] text-gray-400 block font-mono">
                          {line.material.code}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-center uppercase font-mono">
                        {line.material.uom}
                      </td>
                      <td className="py-2 px-3 text-right font-medium font-mono">
                        {Number(line.quantity).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-bold font-mono text-emerald-700">
                        {Number(line.receivedQuantity).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-right font-mono">
                        {Number(line.unitPrice).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                      <td className="py-2 px-3 text-right font-bold font-mono">
                        {Number(line.totalPrice).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                        })}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Drilldown Tax & Financial Valuation Breakdown */}
          <div className="mb-6 border border-gray-200 rounded-xl p-4 bg-gray-50 font-sans">
            <div className="flex items-center gap-2 mb-3">
              <Calculator className="w-4 h-4 text-blue-600" />
              <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
                Statutory Commercial Tax &amp; Withholding Drilldown ({po.taxConfig?.legalArticle || "FDRE Proc. 979/2016 & 285/2002"})
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5 text-gray-600">
                <div className="flex justify-between py-1 border-b border-gray-200">
                  <span>Goods / Supplies Base Value:</span>
                  <span className="font-mono font-bold text-gray-900">
                    {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-200">
                  <span>{po.taxConfig?.name || "Value Added Tax"} ({taxRate}%):</span>
                  <span className="font-mono font-bold text-blue-700">
                    +{taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="flex justify-between py-1 font-bold text-gray-900">
                  <span>Total Invoiced Gross:</span>
                  <span className="font-mono">
                    {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-gray-600 bg-white p-3 rounded-lg border border-gray-200">
                <div className="flex justify-between py-1 border-b border-gray-100">
                  <span>
                    Statutory WHT ({hasTin ? `${whtRate}% TIN Verified` : `${whtRate}% Non-TIN`}):
                  </span>
                  <span className="font-mono font-bold text-rose-600">
                    -{whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
                <div className="text-[10px] text-gray-400">
                  {hasTin
                    ? "Remitted to Ministry of Revenues by the Main Contractor under Model WHT-01 Receipt."
                    : "Caution: 30% statutory penalty withheld due to unverified TIN."}
                </div>
                <div className="flex justify-between py-1 pt-2 border-t-2 border-blue-900 font-bold text-emerald-700 text-sm">
                  <span>Net Payable to Vendor:</span>
                  <span className="font-mono font-black">
                    {netPayableToSupplier.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Commercial Instructions & Terms */}
          <div className="mb-8 p-3 bg-gray-50 rounded-lg border border-gray-200 text-[11px] text-gray-600 font-sans space-y-1">
            <p className="font-bold text-gray-900">Commercial &amp; Statutory Delivery Terms:</p>
            <p>1. Delivery must be accompanied by an official Supplier Commercial Invoice and Dispatch Waybill.</p>
            <p>2. Acceptance is strictly subject to site quality verification and Model 19 (Goods Receiving Note) issuance.</p>
            <p>3. Liquidated damages shall be levied at 0.1% per calendar day for unauthorized delivery delays.</p>
          </div>

          {/* Official Sign-off and Authorization Blocks */}
          <div className="grid grid-cols-3 gap-6 pt-6 border-t-2 border-gray-300 text-center text-xs font-sans">
            <div>
              <div className="h-14 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Authorized Signature</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Prepared By</p>
              <p className="text-[10px] text-gray-500">Procurement Officer</p>
            </div>

            <div>
              <div className="h-14 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Budget Certified</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Verified By</p>
              <p className="text-[10px] text-gray-500">Financial Controller</p>
            </div>

            <div>
              <div className="h-14 border-b border-gray-400 flex items-end justify-center pb-1">
                <span className="text-[10px] text-gray-400 italic">Company Stamp &amp; Signature</span>
              </div>
              <p className="font-bold text-gray-900 mt-1.5">Approved By</p>
              <p className="text-[10px] text-gray-500">
                {companySetting?.defaultSignatoryTitle || "Managing Director"}
              </p>
            </div>
          </div>
        </CompanyLetterhead>
      </div>
    </div>
  );
}
