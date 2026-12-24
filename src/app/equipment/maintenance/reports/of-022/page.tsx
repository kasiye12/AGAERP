import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, ExternalLink, ShieldCheck, FileText, CheckCircle2 } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { resolveValidEthiopianDate } from "@/lib/cannibalizationUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialOF022ReportPage() {
  const company = await getCompanySettings();
  const orders = await prisma.externalRepairOrder.findMany({
    orderBy: { orderDate: "desc" },
    include: {
      equipment: true,
    },
  });

  const totalOrders = orders.length;
  const totalEstimatedCost = orders.reduce((sum, ord) => sum + (Number(ord.estimatedCost) || 0), 0);
  const completedOrders = orders.filter((o) => o.status === "COMPLETED" || o.status === "PAID").length;
  const activeOrders = orders.filter((o) => o.status === "ISSUED" || o.status === "IN_GARAGE").length;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Nav */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/equipment/maintenance"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Equipment Maintenance
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton label="Print OF/AGA/EAMD/022 Orders" className="bg-purple-600 hover:bg-purple-700" />
        </div>
      </div>

      {/* Main Document Canvas */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        
        {/* ISO 3-Column Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              EAMD Division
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
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-purple-950 mt-1 border-t border-b border-black/30 py-0.5">
              የውጪ ጥገና ማዘዣ ፎርም • External Repair Order
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Outsourced Specialized Mechanical &amp; Electrical Maintenance
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/EAMD/022</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of {orders.length || 1}</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Classification:</span>
              <span className="font-bold text-xs text-purple-900 uppercase">Specialist Outsource</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total External Orders</span>
            <span className="text-lg font-black text-black">{totalOrders} Orders</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Active in Garages</span>
            <span className="text-lg font-black text-purple-900">{activeOrders} Units</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Completed &amp; Returned</span>
            <span className="text-lg font-black text-emerald-900">{completedOrders} Units</span>
          </div>
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Total Estimated Spend</span>
            <span className="text-lg font-black font-mono text-black">
              ETB {totalEstimatedCost.toLocaleString("en-US", { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Individual Printable External Repair Orders */}
        {orders.map((ord) => (
          <div
            key={ord.id}
            className="border-2 border-black p-5 rounded bg-white text-xs space-y-4 break-inside-avoid shadow-xs print:shadow-none"
          >
            {/* Header Ribbon */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-2 border-b-2 border-black gap-2">
              <div>
                <span className="font-mono font-black text-base text-purple-950 uppercase">
                  EXTERNAL REPAIR ORDER №: {ord.orderNo}
                </span>
                <span className="ml-3 px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 border border-black/40">
                  Status: {ord.status}
                </span>
              </div>
              <div className="text-right text-[11px] font-mono">
                <div>Date: {formatDeterministicDate(ord.orderDate)} (G.C.)</div>
                {resolveValidEthiopianDate(ord.orderDateEth, ord.orderDate) && (
                  <div className="text-slate-700 font-semibold">
                    ቀን: {resolveValidEthiopianDate(ord.orderDateEth, ord.orderDate)}
                  </div>
                )}
              </div>
            </div>

            {/* Outsource Partner & Destination Garage */}
            <div className="border border-black p-3 bg-purple-50/40">
              <span className="text-[10px] font-bold text-slate-700 block uppercase">
                ለተላከበት የውጪ ጋራዥ / To Specialist Outsource Garage:
              </span>
              <div className="text-base font-black text-purple-950 uppercase mt-0.5">
                {ord.outsourceGarageName || ord.recipient || "Specialist Outsource Engineering Garage"}
              </div>
            </div>

            {/* Machinery Specifications */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border border-black p-3 bg-slate-50/50">
              <div>
                <span className="text-[10px] font-bold text-slate-600 block uppercase">Make &amp; Model:</span>
                <span className="font-bold text-black uppercase">{ord.makeAndModel}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-600 block uppercase">Plate / Serial No:</span>
                <span className="font-mono font-bold text-black uppercase">{ord.plateNo}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-600 block uppercase">Engine Serial No:</span>
                <span className="font-mono text-black">{ord.engineNo || "On-Engine Data Plate"}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-600 block uppercase">Chassis Serial No:</span>
                <span className="font-mono text-black">{ord.chassisNo || "VIN Verified"}</span>
              </div>
            </div>

            {/* Scope of Work */}
            <div className="border border-black p-3 bg-white">
              <span className="text-[10px] font-bold text-slate-700 block uppercase tracking-wider mb-1">
                የሚከናወነው የጥገና ዓይነት / Type of Maintenance to be Carried Out:
              </span>
              <p className="text-xs text-black font-medium leading-relaxed whitespace-pre-wrap">
                {ord.maintenanceScope}
              </p>
            </div>

            {/* Financial Valuation */}
            <div className="grid grid-cols-2 gap-3 border border-black p-3 bg-slate-50">
              <div>
                <span className="text-[10px] font-bold text-slate-700 block uppercase">የተገመተው ወጪ / Estimated Cost:</span>
                <div className="text-base font-black font-mono text-purple-900">
                  ETB {Number(ord.estimatedCost || 0).toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div>
                <span className="text-[10px] font-bold text-slate-700 block uppercase">ትክክለኛው የወጣ ወጪ / Actual Cost:</span>
                <div className="text-base font-black font-mono text-emerald-900">
                  {ord.actualCost && Number(ord.actualCost) > 0
                    ? `ETB ${Number(ord.actualCost).toLocaleString("en-US", { minimumFractionDigits: 2 })}`
                    : "Pending Final Invoice"}
                </div>
              </div>
            </div>

            {/* Official 4-Tier Approval Signature Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border-2 border-black divide-x-2 divide-black text-[11px] mt-2">
              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">
                  1. Req. by Equip Main. Div
                </span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  {ord.requestedBy || "Lead Workshop Tech"}
                </div>
                <div className="flex justify-between text-[8px] text-slate-600">
                  <span>Sign: _______</span>
                  <span>Date: _______</span>
                </div>
              </div>

              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">
                  2. Insp. by Main. Planner
                </span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  {ord.inspectedBy || "Monitoring Officer"}
                </div>
                <div className="flex justify-between text-[8px] text-slate-600">
                  <span>Sign: _______</span>
                  <span>Date: _______</span>
                </div>
              </div>

              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">
                  3. Appr. by Equip. Admi. Dept
                </span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  {ord.approvedBy || "EAMD Dept Head"}
                </div>
                <div className="flex justify-between text-[8px] text-slate-600">
                  <span>Sign: _______</span>
                  <span>Date: _______</span>
                </div>
              </div>

              <div className="p-3 flex flex-col justify-between h-24">
                <span className="font-bold uppercase text-[9px] text-slate-600">
                  4. Authorized By
                </span>
                <div className="font-bold text-black border-b border-dotted border-black pb-1">
                  {ord.authorizedBy || "Project Director"}
                </div>
                <div className="flex justify-between text-[8px] text-slate-600">
                  <span>Sign: _______</span>
                  <span>Date: _______</span>
                </div>
              </div>
            </div>
          </div>
        ))}

        {/* Footer Audit Notice */}
        <div className="border-t border-black/40 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
          <div className="flex items-center gap-2">
            <CompanyLogo size={16} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div>Form Ref: OF/AGA/EAMD/022 • Issue № 1 • Official Outsource Repair Authorization Voucher</div>
        </div>

      </div>
    </div>
  );
}
