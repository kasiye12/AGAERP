import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  ArrowLeft,
  Package,
  Wrench,
  Truck,
  Building,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Layers,
  Gauge,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { formatETB } from "@/lib/statutoryTaxes";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface RequisitionSlipPageProps {
  searchParams: Promise<{ id?: string; q?: string }>;
}

export default async function RequisitionSlipReportPage({ searchParams }: RequisitionSlipPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const requestId = params.id;

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "MATERIAL_REQUESTS")
    : null;

  const whereClause: any = {};
  if (requestId) {
    whereClause.id = requestId;
  }
  if (accessibleProjectIds !== null) {
    whereClause.projectId = { in: accessibleProjectIds };
  }

  const requests = await prisma.materialRequest.findMany({
    where: whereClause,
    orderBy: { requestDate: "desc" },
    include: {
      project: true,
      requestor: true,
      approver: true,
      items: {
        include: {
          material: {
            include: {
              inventory: true,
            },
          },
        },
      },
    },
    take: requestId ? 1 : 50,
  });

  if (requestId && requests.length === 0) {
    const exists = await prisma.materialRequest.findUnique({
      where: { id: requestId },
      select: { id: true, projectId: true },
    });
    if (exists && exists.projectId && accessibleProjectIds !== null && !accessibleProjectIds.includes(exists.projectId)) {
      redirect("/unauthorized");
    }
  }

  const totalRequisitions = requests.length;
  const totalItemsCount = requests.reduce((sum, r) => sum + r.items.length, 0);
  const mrEqCount = requests.filter((r) => r.requestType === "MR_EQ").length;

  const grandTotalValuation = requests.reduce((sum, r) => {
    const rSum = r.items.reduce((iSum, it) => {
      const unit = Number(it.material.unitCost || 0);
      return iSum + Number(it.quantity || 0) * unit;
    }, 0);
    return sum + rSum;
  }, 0);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/materials/requests"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Material Requisitions
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton label="Print Requisition Voucher (OF-012)" className="bg-blue-600 hover:bg-blue-700" />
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
              Materials &amp; Logistics Dept.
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
              የሳይት ዕቃ መጠየቂያ ሰነድ • Site Material Requisition Slip (MRV)
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Public Procurement &amp; Property Administration (PPPA) &amp; ISO 9001:2015 Site Requisition Standard
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/MAT/012</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of {requests.length || 1}</span>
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
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Requisition Slips</span>
            <span className="text-lg font-black text-black">{totalRequisitions} Records</span>
          </div>
          <div className="border border-black p-2 bg-blue-50/50">
            <span className="text-[10px] text-blue-800 font-bold block uppercase">Requested Line Items</span>
            <span className="text-lg font-black text-blue-900">{totalItemsCount} Material Items</span>
          </div>
          <div className="border border-black p-2 bg-amber-50/50">
            <span className="text-[10px] text-amber-800 font-bold block uppercase">Equipment Spare Parts (MR-EQ)</span>
            <span className="text-lg font-black text-amber-900">{mrEqCount} Machine Requests</span>
          </div>
          <div className="border border-black p-2 bg-emerald-50/50">
            <span className="text-[10px] text-emerald-800 font-bold block uppercase">Total Estimated Value</span>
            <span className="text-lg font-black text-emerald-900">{formatETB(grandTotalValuation)}</span>
          </div>
        </div>

        {/* Requisitions List */}
        <div className="space-y-8">
          {requests.length === 0 ? (
            <div className="p-8 text-center text-slate-500 border border-dashed border-slate-300 rounded">
              No Material Requisitions matching the selected criteria.
            </div>
          ) : (
            requests.map((req, idx) => {
              const reqDate = formatDeterministicDate(req.requestDate);
              const isMrEq = req.requestType === "MR_EQ";

              const reqValuation = req.items.reduce((acc, it) => {
                const uCost = Number(it.material.unitCost || 0);
                return acc + Number(it.quantity || 0) * uCost;
              }, 0);

              return (
                <div
                  key={req.id}
                  className="border-2 border-black p-5 space-y-4 break-inside-avoid page-break-inside-avoid print:page-break-after-always"
                >
                  {/* Requisition Banner */}
                  <div className="flex flex-wrap items-center justify-between border-b-2 border-black pb-2 gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="bg-blue-900 text-white font-mono font-bold px-2 py-0.5 text-xs">
                        VOUCHER #{idx + 1}
                      </span>
                      <span className="font-bold text-base text-black">
                        Requisition №: <span className="font-mono text-blue-900">{req.requestNo}</span>
                      </span>
                      <span className="text-[11px] text-slate-600 font-medium">
                        (የዕቃ መጠየቂያ ሰነድ ቁጥር)
                      </span>
                      {isMrEq && (
                        <span className="font-mono font-bold text-[10px] bg-amber-100 text-amber-900 border border-amber-400 px-2 py-0.5 rounded">
                          MR-EQ • SPARE PARTS
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-semibold">
                      <span>
                        Date: <span className="font-mono">{reqDate}</span>
                      </span>
                      <span className="border border-black px-2.5 py-0.5 uppercase text-[10px] font-bold bg-slate-50">
                        Status: {req.status}
                      </span>
                    </div>
                  </div>

                  {/* Site & Requestor Metadata Block */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 border border-black p-3 bg-slate-50/70 text-xs">
                    <div>
                      <span className="text-[10px] text-slate-600 uppercase font-bold block">
                        Project Site / ፕሮጀክት:
                      </span>
                      <span className="font-bold text-black text-sm">
                        {req.project?.name || "General Central Depot"}
                      </span>
                      {req.project?.code && (
                        <span className="text-[10px] text-slate-600 font-mono block">
                          Code: {req.project.code}
                        </span>
                      )}
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-600 uppercase font-bold block">
                        Site Location / ቦታ:
                      </span>
                      <span className="font-semibold text-black">
                        {req.project?.location || "Head Office / Central Yard"}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-600 uppercase font-bold block">
                        Requesting Officer / ጠያቂ:
                      </span>
                      <span className="font-bold text-black">
                        {req.requestor.firstName} {req.requestor.lastName}
                      </span>
                      <span className="text-[10px] text-slate-500 block font-mono">
                        @{req.requestor.username}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-600 uppercase font-bold block">
                        Approving Resident Eng / አፅዳቂ:
                      </span>
                      <span className="font-semibold text-black">
                        {req.approver
                          ? `${req.approver.firstName} ${req.approver.lastName}`
                          : "Pending Authorization"}
                      </span>
                      {req.approver && (
                        <span className="text-[10px] text-emerald-800 font-medium block">
                          Authorized Sign-off
                        </span>
                      )}
                    </div>
                  </div>

                  {/* MR-EQ Machine / Vehicle Specification Box */}
                  {(isMrEq || req.plateNumber || req.modelNo || req.chassisNo) && (
                    <div className="border border-amber-900 bg-amber-50/60 p-3 text-xs space-y-2">
                      <div className="flex items-center gap-2 border-b border-amber-300 pb-1.5 font-bold text-amber-950">
                        <Truck className="w-4 h-4 text-amber-700" />
                        <span>Machine &amp; Heavy Vehicle Identity (የከባድ ማሽነሪና ተሽከርካሪ መለያ)</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                        <div>
                          <span className="text-[10px] text-amber-800 uppercase font-bold block">
                            Chassis / Frame No:
                          </span>
                          <span className="font-mono font-bold text-black">
                            {req.chassisNo || "N/A"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-amber-800 uppercase font-bold block">
                            Machine Model No:
                          </span>
                          <span className="font-semibold text-black">
                            {req.modelNo || "N/A"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-amber-800 uppercase font-bold block">
                            Plate / Asset Code:
                          </span>
                          <span className="font-mono font-bold text-amber-900">
                            {req.plateNumber || "N/A"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] text-amber-800 uppercase font-bold block">
                            Current SMU / Hour Meter:
                          </span>
                          <span className="font-mono font-bold text-black">
                            {req.currentSmu ? `${Number(req.currentSmu).toLocaleString()} hrs` : "N/A"}
                          </span>
                        </div>
                      </div>
                      {req.purposeDescription && (
                        <div className="pt-1 text-[11px] text-amber-950">
                          <span className="font-bold">Defect / Maintenance Narrative: </span>
                          <span>{req.purposeDescription}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Items Specification Table */}
                  <div className="border border-black overflow-x-auto">
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-100 text-black border-b border-black font-bold uppercase text-[10px]">
                          <th className="p-2 border-r border-black w-10 text-center">№</th>
                          <th className="p-2 border-r border-black">Material SKU &amp; Item Description</th>
                          <th className="p-2 border-r border-black">OEM Part № / Compatibility</th>
                          <th className="p-2 border-r border-black text-center w-16">UOM</th>
                          <th className="p-2 border-r border-black text-right w-24">Req. Qty</th>
                          <th className="p-2 border-r border-black text-right w-28">Est. Unit (ETB)</th>
                          <th className="p-2 border-r border-black text-right w-32">Total Value (ETB)</th>
                          <th className="p-2 text-center w-28">Stock Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/40">
                        {req.items.map((it, iIdx) => {
                          const unitPrice = Number(it.material.unitCost || 0);
                          const lineSum = Number(it.quantity || 0) * unitPrice;
                          const totalStock = it.material.inventory.reduce(
                            (sum, inv) => sum + Number(inv.quantityOnHand || 0),
                            0
                          );

                          return (
                            <tr key={it.id} className="hover:bg-slate-50/50">
                              <td className="p-2 border-r border-black text-center font-mono font-bold">
                                {iIdx + 1}
                              </td>
                              <td className="p-2 border-r border-black">
                                <div className="font-bold text-black">{it.material.name}</div>
                                <div className="text-[10px] text-slate-600 font-mono">
                                  SKU: {it.material.code} • Cat: {it.material.category}
                                </div>
                              </td>
                              <td className="p-2 border-r border-black">
                                {it.material.partNumber || it.material.compatibleModels ? (
                                  <div className="space-y-0.5 text-[10px]">
                                    {it.material.partNumber && (
                                      <div className="font-mono text-purple-900 font-semibold">
                                        P/N: {it.material.partNumber}
                                      </div>
                                    )}
                                    {it.material.compatibleModels && (
                                      <div className="text-slate-600">
                                        For: {it.material.compatibleModels}
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-400 italic text-[10px]">Standard Civil Supply</span>
                                )}
                              </td>
                              <td className="p-2 border-r border-black text-center font-medium">
                                {it.material.uom}
                              </td>
                              <td className="p-2 border-r border-black text-right font-mono font-bold text-blue-900">
                                {Number(it.quantity).toLocaleString()}
                              </td>
                              <td className="p-2 border-r border-black text-right font-mono">
                                {unitPrice > 0 ? unitPrice.toFixed(2) : "0.00"}
                              </td>
                              <td className="p-2 border-r border-black text-right font-mono font-bold text-black">
                                {lineSum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </td>
                              <td className="p-2 text-center">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                    totalStock >= Number(it.quantity)
                                      ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                                      : totalStock > 0
                                      ? "bg-amber-100 text-amber-900 border border-amber-300"
                                      : "bg-rose-100 text-rose-900 border border-rose-300"
                                  }`}
                                >
                                  {totalStock >= Number(it.quantity)
                                    ? `In Stock (${totalStock})`
                                    : totalStock > 0
                                    ? `Partial (${totalStock})`
                                    : "Out of Stock"}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr className="bg-slate-100 font-bold border-t-2 border-black">
                          <td colSpan={6} className="p-2 border-r border-black text-right uppercase text-[10px]">
                            Total Estimated Requisition Valuation / ጠቅላላ የተገመተ የወጪ ዋጋ:
                          </td>
                          <td className="p-2 border-r border-black text-right font-mono text-sm text-blue-950 font-black">
                            {formatETB(reqValuation)}
                          </td>
                          <td className="p-2 text-center text-[10px] text-slate-600 font-mono">
                            {req.items.length} Lines
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* 4-Tier ISO Sign-Off Matrix */}
                  <div className="border border-black grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-black text-[11px] bg-slate-50/50">
                    {/* 1. Requested By */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          1. Requested By / ጠያቂ
                        </span>
                        <div className="font-bold text-black mt-1">
                          {req.requestor.firstName} {req.requestor.lastName}
                        </div>
                        <div className="text-[10px] text-slate-600">Site Foreman / Maintenance Tech</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: {reqDate}</div>
                      </div>
                    </div>

                    {/* 2. Checked By */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          2. Checked By / አረጋጋጭ
                        </span>
                        <div className="font-bold text-black mt-1">Site Materials Engineer</div>
                        <div className="text-[10px] text-slate-600">Quality &amp; Inventory Verification</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: _______________</div>
                      </div>
                    </div>

                    {/* 3. Approved By */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          3. Approved By / አፅዳቂ
                        </span>
                        <div className="font-bold text-black mt-1">
                          {req.approver
                            ? `${req.approver.firstName} ${req.approver.lastName}`
                            : "Project Manager / Resident Eng"}
                        </div>
                        <div className="text-[10px] text-slate-600">Delegation of Authority (DoA)</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>Sign: ____________________</div>
                        <div className="mt-1 font-mono text-slate-600">Date: _______________</div>
                      </div>
                    </div>

                    {/* 4. Issued By */}
                    <div className="p-2.5 flex flex-col justify-between space-y-4">
                      <div>
                        <span className="text-[10px] text-slate-600 font-bold uppercase block">
                          4. Issued By / አስረካቢ
                        </span>
                        <div className="font-bold text-black mt-1">Storekeeper / Store Officer</div>
                        <div className="text-[10px] text-slate-600">Central Warehouse Depot</div>
                      </div>
                      <div className="pt-2 border-t border-black/40 text-[10px]">
                        <div>SIV Ref: __________________</div>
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
            Form Ref: OF/AGA/MAT/012 • ISO 9001:2015 Clause 8.4 • PPPA Property Directive
          </div>
        </div>
      </div>
    </div>
  );
}
