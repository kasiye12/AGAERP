import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  Truck,
  Building,
  User,
  CheckCircle2,
  Calendar,
  Layers,
  ShieldCheck,
  FileText,
  Printer,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface AssetTransferReportPageProps {
  searchParams: Promise<{ id?: string; q?: string }>;
}

export default async function AssetTransferReportPage({
  searchParams,
}: AssetTransferReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const transferId = params.id;
  const query = params.q?.trim().toLowerCase();

  const whereClause: any = transferId ? { id: transferId } : {};

  if (!transferId && query) {
    whereClause.OR = [
      { transferNo: { contains: query, mode: "insensitive" } },
      { fromCustodian: { contains: query, mode: "insensitive" } },
      { toCustodian: { contains: query, mode: "insensitive" } },
      { toProject: { contains: query, mode: "insensitive" } },
      { fixedAsset: { assetCode: { contains: query, mode: "insensitive" } } },
      { fixedAsset: { name: { contains: query, mode: "insensitive" } } },
    ];
  }

  const transfers = await prisma.fixedAssetTransfer.findMany({
    where: whereClause,
    orderBy: { transferDate: "desc" },
    include: {
      fixedAsset: {
        include: {
          equipment: true,
        },
      },
    },
    take: transferId ? 1 : 30,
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
            label="Print Transfer Form (Model FAT-01)"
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
              Property &amp; Asset Management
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
              FIXED ASSET TRANSFER &amp; CUSTODY HANDOVER FORM / የቋሚ ንብረት ዝውውር እና ርክክብ ቅጽ
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              Compliant with Ethiopian Public &amp; Private Property Administration Directives (Model FAT-01)
            </div>
          </div>

          {/* Col 3: Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Form Model №:
              </span>
              <span className="font-mono font-extrabold text-sm text-black">
                OF/AGA/FA/FAT-001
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

        {/* Transfers Loop */}
        {transfers.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-lg">
            <Truck className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Asset Transfers Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no asset transfer records matching the selected parameters.
            </p>
          </div>
        ) : (
          transfers.map((t, index) => {
            const asset = t.fixedAsset;

            return (
              <div
                key={t.id}
                className={`space-y-6 ${
                  index > 0
                    ? "break-before-page pt-8 border-t-2 border-dashed border-slate-300 print:pt-0 print:border-none"
                    : ""
                }`}
              >
                {/* Transfer Identification Bar */}
                <div className="bg-emerald-950 text-white p-3 rounded-t-lg flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-black tracking-wider text-emerald-300">
                      TRANSFER VOUCHER №: {t.transferNo}
                    </span>
                    <span className="text-[10px] bg-emerald-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                      STATUS: {t.status}
                    </span>
                  </div>
                  <div className="text-xs text-emerald-200 flex items-center gap-4">
                    <span>
                      Effective Transfer Date:{" "}
                      <strong className="text-white font-mono">
                        {formatDeterministicDate(t.transferDate)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Section A: Asset Particulars */}
                <div className="border border-black rounded-b-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>Section A: Fixed Asset Identification &amp; Technical Description (የንብረቱ ዝርዝር መረጃ)</span>
                    <span className="font-mono text-[9px] text-slate-700 font-bold">
                      TAG ID: {asset.assetCode}
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 pr-0 sm:pr-4 sm:border-r border-slate-200">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Unique Asset Code:</span>
                        <strong className="font-mono text-emerald-800 font-black text-sm">{asset.assetCode}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Asset Nomenclature / Name:</span>
                        <strong className="text-slate-900">{asset.name}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Asset Category:</span>
                        <span className="font-semibold text-slate-800">{asset.category} {asset.subCategory ? `• ${asset.subCategory}` : ""}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Serial Number / Chassis:</span>
                        <span className="font-mono text-slate-900">{asset.serialNumber || "N/A"}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pl-0 sm:pl-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Model / Spec:</span>
                        <span className="font-mono text-slate-900">{asset.modelNumber || "Standard Specification"}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Historical Acquisition Cost:</span>
                        <span className="font-mono font-bold text-slate-900">{Number(asset.purchaseValue).toLocaleString()} ETB</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Current Operational Status:</span>
                        <span className="font-bold text-emerald-700 uppercase">{asset.status}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Ownership Type:</span>
                        <span className="font-bold text-slate-900">{asset.ownershipType}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section B: Custody Handover Particulars */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black">
                    Section B: Custody, Department &amp; Location Movement (የይዞታ እና የቦታ ለውጥ)
                  </div>

                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Origin / Dispatch */}
                    <div className="p-3 bg-rose-50/60 rounded-lg border border-rose-200 space-y-2">
                      <div className="font-bold text-rose-950 uppercase text-[11px] flex items-center justify-between border-b border-rose-300 pb-1">
                        <span>Originating Site / Custodian (አስረካቢ)</span>
                        <span className="text-[9px] bg-rose-200 text-rose-800 px-1.5 py-0.5 rounded font-mono">FROM</span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-slate-700">
                          <span>Origin Project:</span>
                          <strong className="text-slate-900">{t.fromProject || "Corporate Yard / Central Store"}</strong>
                        </div>
                        <div className="flex justify-between text-slate-700">
                          <span>Origin Department:</span>
                          <span className="text-slate-900">{t.fromDepartment || "General Logistics"}</span>
                        </div>
                        <div className="flex justify-between text-slate-700">
                          <span>Specific Location:</span>
                          <span className="text-slate-900">{t.fromLocation || "Site Compound"}</span>
                        </div>
                        <div className="flex justify-between text-slate-700 border-t border-rose-200 pt-1">
                          <span className="font-bold">Dispatching Custodian:</span>
                          <strong className="text-rose-900 font-black">{t.fromCustodian || "Unassigned"}</strong>
                        </div>
                      </div>
                    </div>

                    {/* Destination / Receiving */}
                    <div className="p-3 bg-emerald-50/60 rounded-lg border border-emerald-200 space-y-2">
                      <div className="font-bold text-emerald-950 uppercase text-[11px] flex items-center justify-between border-b border-emerald-300 pb-1">
                        <span>Receiving Site / Custodian (ተረካቢ)</span>
                        <span className="text-[9px] bg-emerald-200 text-emerald-800 px-1.5 py-0.5 rounded font-mono">TO</span>
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-slate-700">
                          <span>Destination Project:</span>
                          <strong className="text-slate-900">{t.toProject || "HQ Office"}</strong>
                        </div>
                        <div className="flex justify-between text-slate-700">
                          <span>Destination Department:</span>
                          <span className="text-slate-900">{t.toDepartment || "Operations"}</span>
                        </div>
                        <div className="flex justify-between text-slate-700">
                          <span>Specific Location:</span>
                          <span className="text-slate-900">{t.toLocation || "Site Office"}</span>
                        </div>
                        <div className="flex justify-between text-slate-700 border-t border-emerald-200 pt-1">
                          <span className="font-bold">New Custodian:</span>
                          <strong className="text-emerald-900 font-black">{t.toCustodian}</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Transfer Justification & Notes */}
                  <div className="p-3 bg-slate-50 border-t border-slate-300 space-y-1">
                    <div className="text-slate-800">
                      <span className="font-bold text-slate-900 mr-2 uppercase text-[10px]">
                        Reason for Transfer / የዝውውሩ ምክንያት:
                      </span>
                      <span className="font-medium">{t.transferReason || "Operational redeployment as per project requirement"}</span>
                    </div>
                    {t.handoverNotes && (
                      <div className="text-slate-800 pt-1">
                        <span className="font-bold text-slate-900 mr-2 uppercase text-[10px]">
                          Inspection &amp; Handover Notes:
                        </span>
                        <span className="italic text-slate-700">{t.handoverNotes}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section C: Official 4-Way Signatures */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black">
                    Section C: Handover &amp; Custody Acknowledgement Signatures (የርክክብ እና የኃላፊነት ፊርማ)
                  </div>

                  <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-center text-[10px] divide-x divide-slate-200">
                    {/* Dispatched By */}
                    <div className="space-y-1">
                      <span className="text-slate-500 uppercase font-bold block">1. Handed Over By (አስረካቢ)</span>
                      <strong className="text-slate-900 block text-xs">{t.fromCustodian || "Origin Officer"}</strong>
                      <span className="text-slate-400 block">Dispatching Custodian</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    {/* Transported By */}
                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">2. Transported By (አጓጓዥ)</span>
                      <strong className="text-slate-900 block text-xs">Logistics / Fleet Driver</strong>
                      <span className="text-slate-400 block">Waybill Carrier</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    {/* Received By */}
                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">3. Received By (ተረካቢ)</span>
                      <strong className="text-slate-900 block text-xs">{t.toCustodian}</strong>
                      <span className="text-slate-400 block">New Asset Custodian</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    {/* Authorized By */}
                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">4. Authorized By (አጽዳቂ)</span>
                      <strong className="text-slate-900 block text-xs">{t.authorizedBy}</strong>
                      <span className="text-slate-400 block">Property Administration</span>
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
