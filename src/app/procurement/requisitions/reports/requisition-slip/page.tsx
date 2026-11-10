import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  ArrowLeft,
  FileSpreadsheet,
  Building,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  DollarSign,
  Briefcase,
  ShieldCheck,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatETB } from "@/lib/statutoryTaxes";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface PurchaseRequisitionSlipPageProps {
  searchParams: Promise<{ id?: string; q?: string }>;
}

export default async function PurchaseRequisitionSlipReportPage({
  searchParams,
}: PurchaseRequisitionSlipPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const requisitionId = params.id;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "PURCHASE_REQUESTS")
    : null;

  const whereClause: any = {};
  if (requisitionId) {
    whereClause.id = requisitionId;
  }
  if (accessibleProjectIds !== null) {
    whereClause.projectId = { in: accessibleProjectIds };
  }

  const requisitions = await prisma.purchaseRequisition.findMany({
    where: whereClause,
    orderBy: { requisitionDate: "desc" },
    include: {
      project: true,
      requestedBy: true,
      approvedBy: true,
      materialRequest: {
        include: {
          project: true,
        },
      },
      items: {
        include: {
          material: true,
        },
      },
      quotations: {
        include: {
          supplier: true,
        },
      },
    },
    take: requisitionId ? 1 : 50,
  });

  if (requisitionId && requisitions.length === 0) {
    const exists = await prisma.purchaseRequisition.findUnique({
      where: { id: requisitionId },
      select: { id: true, projectId: true },
    });
    if (exists && exists.projectId && accessibleProjectIds !== null && !accessibleProjectIds.includes(exists.projectId)) {
      redirect("/unauthorized");
    }
  }

  const totalPRs = requisitions.length;
  const totalItemsCount = requisitions.reduce((sum, pr) => sum + pr.items.length, 0);
  const highEmergencyCount = requisitions.filter(
    (pr) => pr.urgency === "HIGH" || pr.urgency === "EMERGENCY"
  ).length;

  const grandTotalValuation = requisitions.reduce((sum, pr) => {
    const prTotal = pr.items.reduce((iSum, it) => {
      const lineCost = it.estimatedTotalPrice
        ? Number(it.estimatedTotalPrice)
        : Number(it.quantityRequested || 0) * Number(it.estimatedUnitPrice || 0);
      return iSum + lineCost;
    }, 0);
    return sum + prTotal;
  }, 0);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/procurement/requisitions"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Purchase Requisitions
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton
            label="Print Requisition Voucher (OF-001)"
            className="bg-blue-600 hover:bg-blue-700"
          />
        </div>
      </div>

      {/* Main Printable Container */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              Procurement &amp; Supply Chain Dept.
            </div>
          </div>

          {/* Bilingual Corporate Header */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-sm sm:text-base font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              የዕቃ ግዥ መጠየቂያ ሰነድ • Purchase Requisition Voucher (PRV)
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Public Procurement &amp; Property Administration (PPPA) &amp; ISO 9001:2015 Procurement Standard
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/PRC/001</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">
                  Page 1 of {requisitions.length || 1}
                </span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Standard:</span>
              <span className="font-bold text-xs text-blue-900 uppercase">PPPA &amp; ISO 9001:2015</span>
            </div>
          </div>
        </div>

        {/* Executive Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">
              Purchase Requisitions
            </span>
            <span className="text-lg font-black text-black">{totalPRs} Vouchers</span>
          </div>
          <div className="border border-black p-2 bg-blue-50/50">
            <span className="text-[10px] text-blue-800 font-bold block uppercase">
              Requisitioned Line Items
            </span>
            <span className="text-lg font-black text-blue-900">{totalItemsCount} Material Lines</span>
          </div>
          <div className="border border-black p-2 bg-amber-50/50">
            <span className="text-[10px] text-amber-800 font-bold block uppercase">
              High / Emergency Urgency
            </span>
            <span className="text-lg font-black text-amber-900">{highEmergencyCount} Expedited PRs</span>
          </div>
          <div className="border border-black p-2 bg-emerald-50/50">
            <span className="text-[10px] text-emerald-800 font-bold block uppercase">
              Est. Procurement Commitment
            </span>
            <span className="text-lg font-black text-emerald-900">
              {formatETB(grandTotalValuation)}
            </span>
          </div>
        </div>

        {/* Purchase Requisitions Content */}
        <div className="space-y-8">
          {requisitions.length === 0 ? (
            <div className="p-8 text-center text-slate-500 border border-dashed border-slate-300 rounded">
              No Purchase Requisitions found matching the selected criteria.
            </div>
          ) : (
            requisitions.map((pr, index) => {
              const prDate = formatDeterministicDate(pr.requisitionDate);
              const prEthDate = pr.requisitionDateEth || "—";
              const subtotalValuation = pr.items.reduce((sum, it) => {
                const rowCost = it.estimatedTotalPrice
                  ? Number(it.estimatedTotalPrice)
                  : Number(it.quantityRequested || 0) * Number(it.estimatedUnitPrice || 0);
                return sum + rowCost;
              }, 0);
              const estimatedVat = subtotalValuation * 0.15;
              const totalWithVat = subtotalValuation + estimatedVat;

              return (
                <div
                  key={pr.id}
                  className="border border-black p-4 space-y-4 rounded bg-white break-inside-avoid shadow-sm"
                >
                  {/* Requisition Meta Details Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50/60 p-3 border border-slate-300">
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        Requisition №:
                      </span>
                      <span className="font-mono font-black text-sm text-blue-900">
                        {pr.prNumber}
                      </span>
                      {pr.materialRequest && (
                        <div className="text-[10px] text-blue-700 font-mono mt-0.5">
                          Upstream MR: {pr.materialRequest.requestNo}
                        </div>
                      )}
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        Requisition Date:
                      </span>
                      <span className="font-mono font-bold text-black">{prDate}</span>
                      <div className="text-[10px] text-slate-600 font-medium">E.C: {prEthDate}</div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        Target Project / Site:
                      </span>
                      <span className="font-bold text-black block truncate">
                        {pr.project ? `${pr.project.name} (${pr.project.code})` : "Head Office / Central Reserve"}
                      </span>
                      <span className="text-[10px] text-slate-600 block">
                        Dept: {pr.department.replace(/_/g, " ")}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">
                        Status &amp; Priority:
                      </span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            pr.urgency === "EMERGENCY"
                              ? "bg-rose-100 text-rose-800 border-rose-300"
                              : pr.urgency === "HIGH"
                              ? "bg-amber-100 text-amber-800 border-amber-300"
                              : "bg-slate-100 text-slate-800 border-slate-300"
                          }`}
                        >
                          {pr.urgency}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border ${
                            pr.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                              : pr.status === "PENDING_APPROVAL"
                              ? "bg-amber-100 text-amber-800 border-amber-300"
                              : "bg-blue-100 text-blue-800 border-blue-300"
                          }`}
                        >
                          {pr.status.replace(/_/g, " ")}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Procurement Purpose / Stated Justification */}
                  {pr.purpose && (
                    <div className="text-xs bg-blue-50/40 p-2.5 border border-blue-200">
                      <span className="font-bold text-blue-900 uppercase text-[10px] block">
                        Procurement Justification &amp; Purpose / የግዥው ምክንያትና ዝርዝር አጠቃቀም:
                      </span>
                      <p className="text-slate-800 text-xs mt-0.5 italic">{pr.purpose}</p>
                    </div>
                  )}

                  {/* Itemized Line Items Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse border border-black">
                      <thead className="bg-slate-100 text-black uppercase font-bold text-[10px] border-b border-black">
                        <tr>
                          <th className="border border-black p-1.5 w-10 text-center">Item №</th>
                          <th className="border border-black p-1.5">
                            Material Description &amp; Technical Specifications
                          </th>
                          <th className="border border-black p-1.5 w-28">Item Code / SKU</th>
                          <th className="border border-black p-1.5 w-16 text-center">UOM</th>
                          <th className="border border-black p-1.5 w-24 text-right">Requested Qty</th>
                          <th className="border border-black p-1.5 w-28 text-right">
                            Est. Unit Cost (ETB)
                          </th>
                          <th className="border border-black p-1.5 w-32 text-right">
                            Est. Total Cost (ETB)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/40">
                        {pr.items.map((it, itemIdx) => {
                          const qty = Number(it.quantityRequested || 0);
                          const unitPrice = it.estimatedUnitPrice
                            ? Number(it.estimatedUnitPrice)
                            : Number(it.material.unitCost || 0);
                          const lineTotal = it.estimatedTotalPrice
                            ? Number(it.estimatedTotalPrice)
                            : qty * unitPrice;

                          return (
                            <tr key={it.id} className="hover:bg-slate-50/50">
                              <td className="border border-black p-1.5 text-center font-mono font-medium">
                                {itemIdx + 1}
                              </td>
                              <td className="border border-black p-1.5">
                                <div className="font-bold text-black">{it.material.name}</div>
                                {it.specifications && (
                                  <div className="text-[10px] text-slate-600 italic">
                                    Spec: {it.specifications}
                                  </div>
                                )}
                              </td>
                              <td className="border border-black p-1.5 font-mono text-slate-800 font-semibold text-[11px]">
                                {it.material.code}
                              </td>
                              <td className="border border-black p-1.5 text-center font-mono font-medium">
                                {it.material.uom}
                              </td>
                              <td className="border border-black p-1.5 text-right font-mono font-bold">
                                {qty.toLocaleString("en-US", {
                                  minimumFractionDigits: 1,
                                  maximumFractionDigits: 2,
                                })}
                              </td>
                              <td className="border border-black p-1.5 text-right font-mono text-slate-800">
                                {formatETB(unitPrice)}
                              </td>
                              <td className="border border-black p-1.5 text-right font-mono font-bold text-black">
                                {formatETB(lineTotal)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot className="bg-slate-100 border-t-2 border-black font-bold text-xs">
                        <tr>
                          <td colSpan={6} className="p-1.5 text-right uppercase border border-black">
                            Subtotal Estimated Cost (ያለ ቫት):
                          </td>
                          <td className="p-1.5 text-right font-mono text-black border border-black">
                            {formatETB(subtotalValuation)}
                          </td>
                        </tr>
                        <tr>
                          <td colSpan={6} className="p-1.5 text-right uppercase border border-black text-slate-700">
                            Estimated Statutory VAT (15% የተጨማሪ እሴት ታክስ):
                          </td>
                          <td className="p-1.5 text-right font-mono text-slate-700 border border-black">
                            {formatETB(estimatedVat)}
                          </td>
                        </tr>
                        <tr className="bg-blue-50/80">
                          <td colSpan={6} className="p-1.5 text-right uppercase border border-black text-blue-950 font-black">
                            Grand Total Estimated Commitment (ከነ ቫት ድምር):
                          </td>
                          <td className="p-1.5 text-right font-mono text-blue-950 font-black border border-black">
                            {formatETB(totalWithVat)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* Stock Exhaustion / Central Warehouse Non-Availability Certificate */}
                  <div className="border border-dashed border-slate-400 p-2.5 bg-slate-50 text-[10px] text-slate-700 space-y-1">
                    <span className="font-bold uppercase tracking-wider text-black block flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-800 inline" />
                      Warehouse Stock Balance &amp; Non-Availability Certification (የመጋዘን ክምችት ማረጋገጫ)
                    </span>
                    <p>
                      This is to formally certify that the materials and equipment spares requisitioned above have been
                      thoroughly checked against central depot stock registers and ongoing project site transfers. Stock balances
                      are currently zero (Nil) or below critical site reorder levels. Internal store transfer is unavailable,
                      and external commercial purchase under PPPA rules is formally approved.
                    </p>
                  </div>

                  {/* 4-Tier ISO Sign-Off Matrix */}
                  <div className="border border-black grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black text-[11px] bg-slate-50/50">
                    {/* 1. Requisitioned By */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          1. Requisitioned By / ጠያቂ
                        </span>
                        <div className="font-bold text-black mt-1">
                          {pr.requestedBy.firstName} {pr.requestedBy.lastName}
                        </div>
                        <div className="text-[10px] text-slate-600">Site Engineer / Storekeeper</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: {prDate}</div>
                      </div>
                    </div>

                    {/* 2. Warehouse Stock Checked */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          2. Store Verification / የመጋዘን አረጋጋጭ
                        </span>
                        <div className="font-bold text-black mt-1">Central Warehouse Officer</div>
                        <div className="text-[10px] text-slate-600">Stock Balance Confirmed Nil</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: _______________</div>
                      </div>
                    </div>

                    {/* 3. Budget / Cost Controller */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          3. Budget Controller / የበጀት ቁጥጥር
                        </span>
                        <div className="font-bold text-black mt-1">Finance &amp; Cost Control</div>
                        <div className="text-[10px] text-slate-600">Budget Vote &amp; Fund Verified</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: _______________</div>
                      </div>
                    </div>

                    {/* 4. Approved By */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          4. Authorized By / ፈቃጅና አፅዳቂ
                        </span>
                        <div className="font-bold text-black mt-1">
                          {pr.approvedBy
                            ? `${pr.approvedBy.firstName} ${pr.approvedBy.lastName}`
                            : "Project Manager / Director"}
                        </div>
                        <div className="text-[10px] text-slate-600">
                          {pr.approvalRemarks ? `“${pr.approvalRemarks}”` : "Delegation of Authority (DoA)"}
                        </div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: _______________</div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Corporate Statutory Document Footer */}
        <div className="border-t-2 border-black pt-3 text-[10px] text-slate-600 flex flex-col sm:flex-row justify-between items-center gap-2">
          <div className="flex items-center gap-2">
            <CompanyLogo size={18} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div className="font-mono">
            Form Ref: OF/AGA/PRC/001 • ISO 9001:2015 Clause 8.4 • PPPA Requisition Guideline
          </div>
        </div>
      </div>
    </div>
  );
}
