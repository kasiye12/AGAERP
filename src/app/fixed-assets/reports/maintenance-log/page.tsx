import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  Wrench,
  Building,
  CheckCircle2,
  Calendar,
  Layers,
  ShieldCheck,
  FileText,
  Printer,
  DollarSign,
  Clock,
  Sparkles,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface MaintenanceReportPageProps {
  searchParams: Promise<{ id?: string; q?: string }>;
}

export default async function MaintenanceReportPage({
  searchParams,
}: MaintenanceReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const maintenanceId = params.id;
  const query = params.q?.trim().toLowerCase();

  const whereClause: any = maintenanceId ? { id: maintenanceId } : {};

  if (!maintenanceId && query) {
    whereClause.OR = [
      { maintenanceNo: { contains: query, mode: "insensitive" } },
      { provider: { contains: query, mode: "insensitive" } },
      { performedBy: { contains: query, mode: "insensitive" } },
      { workOrderRef: { contains: query, mode: "insensitive" } },
      { fixedAsset: { assetCode: { contains: query, mode: "insensitive" } } },
      { fixedAsset: { name: { contains: query, mode: "insensitive" } } },
    ];
  }

  const maintenances = await prisma.fixedAssetMaintenance.findMany({
    where: whereClause,
    orderBy: { serviceDate: "desc" },
    include: {
      fixedAsset: {
        include: {
          equipment: true,
        },
      },
    },
    take: maintenanceId ? 1 : 30,
  });

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Action Bar */}
      <div className="max-w-5xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/fixed-assets"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Fixed Assets
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton
            label="Print Work Order (Model MD-01)"
            className="bg-emerald-700 hover:bg-emerald-800"
          />
        </div>
      </div>

      {/* Main Printable Document Container */}
      <div className="max-w-5xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Col 1: Logo & Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              Maintenance &amp; Workshop Directorate
            </div>
          </div>

          {/* Col 2: Bilingual Corporate Name & Form Title */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-emerald-950 mt-1 border-t border-b border-black/30 py-0.5">
              FIXED ASSET SERVICE &amp; MAINTENANCE WORK ORDER / የቋሚ ንብረት ጥገና እና አገልግሎት ማዘዣ ቅጽ
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              Ethiopian Standards Compliance &bull; Model MD-01 &bull; Technical Workshop Verification
            </div>
          </div>

          {/* Col 3: Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Form Model №:
              </span>
              <span className="font-mono font-extrabold text-sm text-black">
                OF/AGA/FA/MD-001
              </span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">
                  Issue №:
                </span>
                <span className="font-mono font-bold text-xs text-black">1.0</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">
                  Page №:
                </span>
                <span className="font-mono font-bold text-xs text-black">
                  Page 1 of 1
                </span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Standard:
              </span>
              <span className="font-bold text-xs text-emerald-900 uppercase">
                ISO 9001:2015 &bull; Clause 7.1.3
              </span>
            </div>
          </div>
        </div>

        {/* Maintenance Work Orders Loop */}
        {maintenances.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-lg">
            <Wrench className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Asset Maintenance Records Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no maintenance work orders matching the selected parameters.
            </p>
          </div>
        ) : (
          maintenances.map((m, index) => {
            const asset = m.fixedAsset;

            return (
              <div
                key={m.id}
                className={`space-y-6 ${
                  index > 0
                    ? "break-before-page pt-8 border-t-2 border-dashed border-slate-300 print:pt-0 print:border-none"
                    : ""
                }`}
              >
                {/* Identification Bar */}
                <div className="bg-emerald-950 text-white p-3 rounded-t-lg flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black tracking-wider text-emerald-300">
                      WORK ORDER №: {m.maintenanceNo}
                    </span>
                    <span className="text-[10px] bg-emerald-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                      STATUS: {m.status}
                    </span>
                    {m.workOrderRef && (
                      <span className="text-[10px] bg-teal-800 px-2 py-0.5 rounded font-mono font-semibold">
                        REF: {m.workOrderRef}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-emerald-200 flex items-center gap-4">
                    <span>
                      Service Date:{" "}
                      <strong className="text-white font-mono">
                        {formatDeterministicDate(m.serviceDate)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Section A: Asset Identification */}
                <div className="border border-black rounded-b-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>Section A: Fixed Asset Particulars (የሚጠገነው ቋሚ ንብረት መረጃ)</span>
                    <span className="font-mono text-[9px] text-slate-700 font-bold">
                      TAG ID: {asset.assetCode}
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 pr-0 sm:pr-4 sm:border-r border-slate-200">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Asset Code / Tag:</span>
                        <strong className="font-mono text-emerald-800 font-black text-sm">{asset.assetCode}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Asset Name:</span>
                        <strong className="text-slate-900">{asset.name}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Category:</span>
                        <span className="font-semibold text-slate-800">{asset.category}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Serial / Plate No:</span>
                        <span className="font-mono text-slate-900">{asset.serialNumber || "N/A"}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pl-0 sm:pl-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Operating Location:</span>
                        <span className="text-slate-900">{asset.location || "Corporate Site"}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Current Custodian:</span>
                        <strong className="text-slate-900">{asset.custodian || "Unassigned"}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Meter / Odometer Reading:</span>
                        <span className="font-mono font-bold text-slate-900">{m.meterReading || "N/A"}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Next Service Due:</span>
                        <span className="font-mono text-blue-700 font-bold">
                          {m.nextServiceDue ? formatDeterministicDate(m.nextServiceDue) : "As per routine schedule"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section B: Service Scope, Parts & Financial Settlement */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>Section B: Service Scope, Replacement Parts &amp; Cost (የጥገና ዝርዝር እና ወጪ)</span>
                    <span className="font-mono text-[9px] text-emerald-800 font-bold">
                      SERVICE TYPE: {m.serviceType.replace("_", " ")}
                    </span>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">Service Provider</span>
                        <strong className="text-slate-900 text-xs block">{m.provider}</strong>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">Performed By Technician</span>
                        <span className="text-slate-900 font-semibold text-xs block">{m.performedBy || "Workshop Team"}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase block">Total Maintenance Cost</span>
                        <strong className="font-mono font-black text-sm text-emerald-800 block">
                          {Number(m.cost).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                        </strong>
                      </div>
                    </div>

                    <div className="border-t border-slate-200 pt-2">
                      <span className="font-bold text-slate-900 uppercase text-[10px] block mb-1">
                        Description of Work Performed / የተከናወነው ጥገና ዝርዝር:
                      </span>
                      <p className="text-slate-800 bg-slate-50 p-2.5 rounded border border-slate-200 leading-relaxed font-medium">
                        {m.description}
                      </p>
                    </div>

                    {m.partsReplaced && (
                      <div className="border-t border-slate-200 pt-2">
                        <span className="font-bold text-slate-900 uppercase text-[10px] block mb-1">
                          Parts Replaced &amp; Consumables Used / የተለወጡ መለዋወጫዎች:
                        </span>
                        <p className="text-slate-800 bg-slate-50 p-2.5 rounded border border-slate-200 font-mono text-[11px]">
                          {m.partsReplaced}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section C: Official Technical Signatures */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black">
                    Section C: Technical Verification &amp; Authorization Signatures (የቴክኒክ እና የፋይናንስ ማረጋገጫ ፊርማ)
                  </div>

                  <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-[10px] divide-x divide-slate-200">
                    <div className="space-y-1">
                      <span className="text-slate-500 uppercase font-bold block">1. Service Technician</span>
                      <strong className="text-slate-900 block text-xs">{m.performedBy || "Lead Mechanic"}</strong>
                      <span className="text-slate-400 block">Executed Work</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">2. Workshop Foreman</span>
                      <strong className="text-slate-900 block text-xs">Technical Inspector</strong>
                      <span className="text-slate-400 block">Quality Inspection</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">3. Project Manager</span>
                      <strong className="text-slate-900 block text-xs">Operating Head</strong>
                      <span className="text-slate-400 block">Work Order Acceptance</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">4. Finance Controller</span>
                      <strong className="text-slate-900 block text-xs">Cost Accountant</strong>
                      <span className="text-slate-400 block">Ledger Cost Posting</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Stamp</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
