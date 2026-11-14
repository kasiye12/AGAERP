import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  ArrowLeft,
  Building,
  User,
  CheckCircle2,
  Calendar,
  Layers,
  ShieldCheck,
  FileText,
  Printer,
  DollarSign,
  TrendingDown,
  Clock,
  Wrench,
  Truck,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

interface AssetCardReportPageProps {
  searchParams: Promise<{ id?: string; code?: string; q?: string }>;
}

export default async function AssetCardReportPage({
  searchParams,
}: AssetCardReportPageProps) {
  const company = await getCompanySettings();
  const params = await searchParams;
  const assetId = params.id;
  const assetCode = params.code;
  const query = params.q?.trim().toLowerCase();

  const whereClause: any = {};
  if (assetId) {
    whereClause.id = assetId;
  } else if (assetCode) {
    whereClause.assetCode = assetCode;
  } else if (query) {
    whereClause.OR = [
      { assetCode: { contains: query, mode: "insensitive" } },
      { name: { contains: query, mode: "insensitive" } },
      { serialNumber: { contains: query, mode: "insensitive" } },
      { custodian: { contains: query, mode: "insensitive" } },
    ];
  }

  const assets = await prisma.fixedAsset.findMany({
    where: whereClause,
    orderBy: { assetCode: "asc" },
    include: {
      equipment: true,
      transfers: {
        orderBy: { transferDate: "desc" },
        take: 5,
      },
      maintenances: {
        orderBy: { serviceDate: "desc" },
        take: 5,
      },
    },
    take: assetId || assetCode ? 1 : 20,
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
            label="Print Asset Card (Model FAC-01)"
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
              Fixed Asset &amp; Property Directorate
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
              FIXED ASSET MASTER CARD &amp; TAX DEPRECIATION SCHEDULE / የቋሚ ንብረት መመዝገቢያ ካርድ
            </div>
            <div className="text-[10px] font-semibold text-slate-700 mt-0.5">
              FDRE Income Tax Proclamation No. 979/2016 Art. 25 &bull; IFRS IAS 16 &bull; Model FAC-01
            </div>
          </div>

          {/* Col 3: Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">
                Form Model №:
              </span>
              <span className="font-mono font-extrabold text-sm text-black">
                OF/AGA/FA/FAC-001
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
                Tax Standard:
              </span>
              <span className="font-bold text-xs text-emerald-900 uppercase">
                MoREV Proc. 979/2016
              </span>
            </div>
          </div>
        </div>

        {/* Asset Cards Loop */}
        {assets.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-300 rounded-lg">
            <Building className="w-12 h-12 mx-auto text-slate-400 mb-2" />
            <h3 className="text-sm font-bold text-slate-700">No Fixed Assets Found</h3>
            <p className="text-xs text-slate-500">
              There are currently no asset records matching the query criteria.
            </p>
          </div>
        ) : (
          assets.map((asset, index) => {
            const purchaseValue = Number(asset.purchaseValue || 0);
            const rate = Number(asset.depreciationRate || 20);
            const salvage = Number(asset.salvageValue || 0);
            const yearsSince = Math.max(
              0,
              (Date.now() - new Date(asset.purchaseDate).getTime()) / (365.25 * 24 * 3600 * 1000)
            );
            const annualDep = ((purchaseValue - salvage) * rate) / 100;
            const accumulatedDep = Math.min(purchaseValue - salvage, annualDep * yearsSince);
            const netBookValue = Math.max(salvage, purchaseValue - accumulatedDep);

            return (
              <div
                key={asset.id}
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
                      ASSET CODE: {asset.assetCode}
                    </span>
                    <span className="text-[10px] bg-emerald-800 px-2 py-0.5 rounded font-bold uppercase tracking-wider">
                      STATUS: {asset.status}
                    </span>
                    <span className="text-[10px] bg-teal-800 px-2 py-0.5 rounded font-mono font-semibold">
                      OWNERSHIP: {asset.ownershipType}
                    </span>
                  </div>
                  <div className="text-xs text-emerald-200 flex items-center gap-4">
                    <span>
                      Acquisition Date:{" "}
                      <strong className="text-white font-mono">
                        {formatDeterministicDate(asset.purchaseDate)}
                      </strong>
                    </span>
                  </div>
                </div>

                {/* Section A: Asset Specifications & Custody Location */}
                <div className="border border-black rounded-b-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>Section A: Master Asset Specifications &amp; Custody Details (የንብረቱ ዝርዝር መረጃ)</span>
                    <span className="font-mono text-[9px] text-slate-700 font-bold">
                      CATEGORY: {asset.category}
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 pr-0 sm:pr-4 sm:border-r border-slate-200">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Asset Name / Description:</span>
                        <strong className="text-slate-900 font-bold">{asset.name}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Category &amp; Classification:</span>
                        <span className="font-semibold text-slate-800">{asset.category} {asset.subCategory ? `(${asset.subCategory})` : ""}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Serial Number:</span>
                        <span className="font-mono text-slate-900">{asset.serialNumber || "N/A"}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Model Number:</span>
                        <span className="font-mono text-slate-900">{asset.modelNumber || "N/A"}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5 pl-0 sm:pl-4">
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Current Custodian:</span>
                        <strong className="text-slate-900">{asset.custodian || "Unassigned"}</strong>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Department / Operating Unit:</span>
                        <span className="text-slate-900">{asset.department || "Operations"}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Current Station / Location:</span>
                        <span className="text-slate-900">{asset.location || "Central Yard"}</span>
                      </div>
                      <div className="flex justify-between border-b border-dotted border-slate-300 pb-1">
                        <span className="text-slate-600">Service Commission Date:</span>
                        <span className="font-mono text-slate-900">
                          {asset.serviceStart ? formatDeterministicDate(asset.serviceStart) : formatDeterministicDate(asset.purchaseDate)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section B: Financial Valuation & Tax Depreciation Schedule */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex justify-between items-center">
                    <span>Section B: Valuation &amp; Ethiopian Tax Depreciation Schedule (የእርጅና ቅናሽ ስሌት)</span>
                    <span className="font-mono text-[9px] text-emerald-800 font-bold">
                      RATE: {rate}% P.A.
                    </span>
                  </div>

                  <div className="p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50/70">
                    <div className="p-2.5 bg-white rounded border border-slate-300">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">1. Acquisition Cost</span>
                      <strong className="font-mono font-black text-sm text-slate-900 block">
                        {purchaseValue.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </strong>
                    </div>

                    <div className="p-2.5 bg-white rounded border border-slate-300">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">2. Annual Depreciation</span>
                      <strong className="font-mono font-bold text-sm text-blue-800 block">
                        {annualDep.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </strong>
                    </div>

                    <div className="p-2.5 bg-white rounded border border-slate-300">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">3. Accumulated Depr.</span>
                      <strong className="font-mono font-bold text-sm text-amber-800 block">
                        {accumulatedDep.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </strong>
                    </div>

                    <div className="p-2.5 bg-white rounded border border-slate-300">
                      <span className="text-[10px] text-emerald-700 font-bold uppercase block">4. Net Book Value (NBV)</span>
                      <strong className="font-mono font-black text-sm text-emerald-800 block">
                        {netBookValue.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                      </strong>
                    </div>
                  </div>

                  <div className="p-3 bg-white border-t border-slate-300 text-[10px] text-slate-600">
                    ℹ Depreciation Rule: Calculated in compliance with FDRE Income Tax Proclamation 979/2016 (Article 25) depreciation pooling rules. Salvage Value: {salvage.toLocaleString()} ETB &bull; Useful Life: {asset.usefulLifeYears || Math.round(100 / rate)} Years.
                  </div>
                </div>

                {/* Section C: Transfer & Maintenance History Summary */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Recent Transfers */}
                  <div className="border border-black rounded-lg overflow-hidden text-xs">
                    <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-blue-700" />
                      <span>Recent Custody Transfers ({asset.transfers.length})</span>
                    </div>
                    {asset.transfers.length === 0 ? (
                      <div className="p-3 text-slate-400 italic text-[11px]">No transfer history recorded.</div>
                    ) : (
                      <table className="w-full text-left text-[10px] border-collapse">
                        <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                          <tr>
                            <th className="py-1 px-2">Voucher</th>
                            <th className="py-1 px-2">Date</th>
                            <th className="py-1 px-2">To Custodian</th>
                            <th className="py-1 px-2">Destination</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {asset.transfers.map((t) => (
                            <tr key={t.id}>
                              <td className="py-1 px-2 font-bold">{t.transferNo}</td>
                              <td className="py-1 px-2">{formatDeterministicDate(t.transferDate)}</td>
                              <td className="py-1 px-2 font-sans font-semibold">{t.toCustodian}</td>
                              <td className="py-1 px-2 font-sans">{t.toProject || "HQ"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Recent Maintenance */}
                  <div className="border border-black rounded-lg overflow-hidden text-xs">
                    <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-amber-700" />
                      <span>Recent Maintenance History ({asset.maintenances.length})</span>
                    </div>
                    {asset.maintenances.length === 0 ? (
                      <div className="p-3 text-slate-400 italic text-[11px]">No maintenance history recorded.</div>
                    ) : (
                      <table className="w-full text-left text-[10px] border-collapse">
                        <thead className="bg-slate-50 font-bold text-slate-700 border-b border-slate-200">
                          <tr>
                            <th className="py-1 px-2">Order No</th>
                            <th className="py-1 px-2">Date</th>
                            <th className="py-1 px-2">Type</th>
                            <th className="py-1 px-2 text-right">Cost (ETB)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono">
                          {asset.maintenances.map((m) => (
                            <tr key={m.id}>
                              <td className="py-1 px-2 font-bold">{m.maintenanceNo}</td>
                              <td className="py-1 px-2">{formatDeterministicDate(m.serviceDate)}</td>
                              <td className="py-1 px-2 font-sans">{m.serviceType}</td>
                              <td className="py-1 px-2 text-right font-bold text-emerald-800">
                                {Number(m.cost).toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>

                {/* Section D: Verification Signatures */}
                <div className="border border-black rounded-lg overflow-hidden text-xs">
                  <div className="bg-slate-100 font-bold px-3 py-1.5 uppercase text-[10px] tracking-wider border-b border-black">
                    Section D: Annual Property Verification &amp; Audit (የንብረት ቆጠራ እና ኦዲት ማረጋገጫ)
                  </div>

                  <div className="p-4 grid grid-cols-3 gap-4 text-center text-[10px] divide-x divide-slate-200">
                    <div className="space-y-1">
                      <span className="text-slate-500 uppercase font-bold block">1. Property Officer</span>
                      <strong className="text-slate-900 block text-xs">Fixed Asset Controller</strong>
                      <span className="text-slate-400 block">Physical Asset Registry</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">2. Internal Auditor</span>
                      <strong className="text-slate-900 block text-xs">Property Audit Inspector</strong>
                      <span className="text-slate-400 block">Annual Stocktaking &amp; Tag Audit</span>
                      <div className="h-10 border-b border-dashed border-slate-400 mt-2"></div>
                      <span className="text-slate-400 block pt-1">Signature &amp; Date</span>
                    </div>

                    <div className="space-y-1 pl-2">
                      <span className="text-slate-500 uppercase font-bold block">3. Finance Director</span>
                      <strong className="text-slate-900 block text-xs">Chief Financial Officer</strong>
                      <span className="text-slate-400 block">General Ledger Asset Reconciliation</span>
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
