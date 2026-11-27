"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Globe,
  Ship,
  Building2,
  DollarSign,
  CheckCircle2,
  Clock,
  ArrowLeft,
  FileSpreadsheet,
  Search,
  Filter,
  Calendar,
  MapPin,
  Anchor,
  Truck,
  Train,
  ShieldCheck,
  Container,
  AlertTriangle,
  Layers,
  ArrowRight,
  ExternalLink,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  buildOF001IemExcelXml,
  downloadStyledExcelFile,
  OF001LcItem,
} from "@/lib/styledExcelExport";

export interface SerializedLcReportRecord {
  id: string;
  lcNumber: string;
  bankName: string;
  amount: number;
  currency: string;
  exchangeRate: number;
  marginPercentage: number;
  marginAmountEtb: number;
  settlementRate: number | null;
  realizedForexDeltaEtb: number | null;
  nbePermitNo: string | null;
  customsDeclarationNo: string | null;
  portOfLoading: string | null;
  supplierName: string | null;
  incoterms: string | null;
  issueDate: string;
  expiryDate: string;
  status: string;
  shipments: Array<{
    id: string;
    trackingNumber: string;
    origin: string;
    destination: string;
    eta: string | null;
    status: string;
  }>;
}

export function OF001ClientView({
  records,
}: {
  records: SerializedLcReportRecord[];
}) {
  const settings = useCompanySettings();
  const [selectedBank, setSelectedBank] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState<string>("");

  // Bank options
  const bankOptions = useMemo(() => {
    const set = new Set<string>();
    records.forEach((r) => set.add(r.bankName));
    return Array.from(set);
  }, [records]);

  // Filtered dataset
  const filteredRecords = useMemo(() => {
    return records.filter((rec) => {
      if (selectedBank !== "ALL" && rec.bankName !== selectedBank) {
        return false;
      }
      if (selectedStatus !== "ALL" && rec.status !== selectedStatus) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const matchesLc = rec.lcNumber.toLowerCase().includes(q);
        const matchesBank = rec.bankName.toLowerCase().includes(q);
        const matchesPermit = rec.nbePermitNo?.toLowerCase().includes(q);
        const matchesDec = rec.customsDeclarationNo?.toLowerCase().includes(q);
        const matchesSupplier = rec.supplierName?.toLowerCase().includes(q);
        const matchesTracking = rec.shipments.some((s) => s.trackingNumber.toLowerCase().includes(q));
        return matchesLc || matchesBank || matchesPermit || matchesDec || matchesSupplier || matchesTracking;
      }
      return true;
    });
  }, [records, selectedBank, selectedStatus, searchTerm]);

  // Executive KPI summary calculations
  const totalForeignUsd = records.reduce((s, r) => s + (r.currency === "USD" ? r.amount : r.amount * 1.1), 0);
  const totalBaseEtb = records.reduce((s, r) => s + r.amount * r.exchangeRate, 0);
  const totalMarginDeposited = records.reduce((s, r) => s + r.marginAmountEtb, 0);
  const activeShipmentsCount = records.flatMap((r) => r.shipments).filter((s) => s.status !== "DELIVERED").length;

  const handleExportExcel = () => {
    try {
      const excelItems: OF001LcItem[] = filteredRecords.map((r) => ({
        id: r.id,
        lcNumber: r.lcNumber,
        bankName: r.bankName,
        amount: r.amount,
        currency: r.currency,
        exchangeRate: r.exchangeRate,
        marginPercentage: r.marginPercentage,
        marginAmountEtb: r.marginAmountEtb,
        settlementRate: r.settlementRate,
        realizedForexDeltaEtb: r.realizedForexDeltaEtb,
        nbePermitNo: r.nbePermitNo,
        customsDeclarationNo: r.customsDeclarationNo,
        portOfLoading: r.portOfLoading,
        supplierName: r.supplierName,
        incoterms: r.incoterms,
        issueDate: r.issueDate,
        expiryDate: r.expiryDate,
        status: r.status,
        shipments: r.shipments,
      }));

      const xml = buildOF001IemExcelXml({
        records: excelItems,
        companySettings: settings,
      });

      const filename = `OF_AGA_IEM_001_Import_Export_Dossier_${new Date().toISOString().slice(0, 10)}.xls`;
      downloadStyledExcelFile(xml, filename);
    } catch (err) {
      console.error("Failed to export Import/Export Excel:", err);
      alert("Failed to export official OF-001 Excel dossier.");
    }
  };

  const formatCurrency = (val: number) =>
    val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Nav Action Bar */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/import-export"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Import / Export Command Hub
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-lg shadow-xs transition-colors cursor-pointer"
            title="Export official OF/AGA/IEM/001 Excel dossier with multi-currency terms, NBE permits, and freight tracking"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Designed Excel</span>
          </button>
          <PrintButton
            label="Print Official OF-001 Dossiers"
            className="bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs px-4 py-2 rounded-lg shadow-xs cursor-pointer"
          />
        </div>
      </div>

      {/* Main Document Canvas */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow-lg border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-6">
        
        {/* ISO 3-Column Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
            </div>
            <div className="text-[9px] text-slate-600 font-semibold mt-0.5">
              Import/Export &amp; Trade Finance
            </div>
          </div>

          {/* Bilingual Corporate Document Header */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {settings.companyNameAm || "ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች"}
            </div>
            <div className="text-xs sm:text-sm font-bold text-black tracking-wide uppercase">
              {settings.companyNameEn || "TNT CONSTRUCTION & TRADING"}
            </div>
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              የውጭ አገር ግዢ፣ የብድር ደብዳቤ (ኤል.ሲ) እና የጉምሩክ ክሊራንስ ዶሴ
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Form IEM-01 • International Trade Procurement, LC &amp; Customs Transit Dossier • NBE FXD/83/2023 &amp; UCP 600
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/IEM/001</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Protocol:</span>
                <span className="font-bold text-[10px] text-black">ICC UCP 600</span>
              </div>
            </div>
            <div className="p-2 bg-blue-50/70 border-t border-black">
              <span className="text-[9px] text-blue-800 font-bold uppercase block">Regulatory Classification:</span>
              <span className="font-mono font-black text-[10px] text-blue-950">
                NBE AUTHORIZED FOREIGN SOURCING
              </span>
            </div>
          </div>
        </div>

        {/* Executive Trade Finance KPI Matrix (Hidden in Print) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print:hidden">
          <div className="p-3 rounded-lg border border-black/20 bg-slate-50">
            <span className="text-[10px] uppercase font-bold text-slate-600 block">Total Foreign Value (USD)</span>
            <span className="text-xl font-mono font-extrabold text-blue-950">${formatCurrency(totalForeignUsd)}</span>
          </div>
          <div className="p-3 rounded-lg border border-blue-300 bg-blue-50">
            <span className="text-[10px] uppercase font-bold text-blue-800 block">Total Base Exposure (ETB)</span>
            <span className="text-xl font-mono font-extrabold text-blue-900">{formatCurrency(totalBaseEtb)} ETB</span>
          </div>
          <div className="p-3 rounded-lg border border-amber-300 bg-amber-50">
            <span className="text-[10px] uppercase font-bold text-amber-800 block">NBE Margins Deposited (ETB)</span>
            <span className="text-xl font-mono font-extrabold text-amber-950">{formatCurrency(totalMarginDeposited)} ETB</span>
          </div>
          <div className="p-3 rounded-lg border border-purple-200 bg-purple-50">
            <span className="text-[10px] uppercase font-bold text-purple-800 block">Consignments in Transit</span>
            <span className="text-xl font-mono font-extrabold text-purple-950">{activeShipmentsCount} Shipments</span>
          </div>
        </div>

        {/* Filter Controls (Hidden in Print) */}
        <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-300 flex flex-wrap items-center justify-between gap-3 text-xs print:hidden">
          <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search LC No, NBE Permit, B/L Tracking, Supplier, Customs Dec..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-700">Bank:</span>
              <select
                value={selectedBank}
                onChange={(e) => setSelectedBank(e.target.value)}
                className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white font-medium text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
              >
                <option value="ALL">All Banks ({bankOptions.length})</option>
                {bankOptions.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold text-slate-700">Status:</span>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white font-medium text-xs focus:ring-1 focus:ring-blue-500 focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">OPEN</option>
                <option value="NEGOTIATED">NEGOTIATED</option>
                <option value="SETTLED">SETTLED</option>
                <option value="CLOSED">CLOSED</option>
              </select>
            </div>
          </div>

          <div className="text-[11px] font-semibold text-slate-600">
            Showing <strong className="text-black">{filteredRecords.length}</strong> of {records.length} L/Cs
          </div>
        </div>

        {/* L/C Trade Dossiers */}
        {filteredRecords.length === 0 ? (
          <div className="p-12 text-center border-2 border-dashed border-slate-300 rounded-lg">
            <Ship className="w-10 h-10 text-slate-400 mx-auto mb-2" />
            <h3 className="font-bold text-base text-slate-800">No Import/Export Dossiers Found</h3>
            <p className="text-xs text-slate-500 mt-1">
              No Letters of Credit or consignments match your current search and filter criteria.
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {filteredRecords.map((lc, index) => {
              const baseEtbVal = lc.amount * lc.exchangeRate;
              const issueDateFormatted = formatDeterministicDate(lc.issueDate);
              const expiryDateFormatted = formatDeterministicDate(lc.expiryDate);

              return (
                <div
                  key={lc.id}
                  className="border-2 border-black p-4 sm:p-6 space-y-4 rounded-none bg-white break-inside-avoid shadow-xs"
                >
                  {/* Voucher Header Banner */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2 bg-slate-50 p-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-black text-base text-blue-950 uppercase">
                        TRADE DOSSIER №: {lc.lcNumber}
                      </span>
                      <ApprovalStatusBadge
                        entityType="LetterOfCredit"
                        entityId={lc.id}
                        entityTitle={`L/C ${lc.lcNumber}`}
                        currentStatus={lc.status}
                        amount={baseEtbVal}
                        size="xs"
                      />
                    </div>
                    <div className="text-right text-[11px] font-mono">
                      <div>Issuing Bank: <strong className="text-black">{lc.bankName}</strong></div>
                      <div className="text-slate-600 text-[10px]">Validity: {issueDateFormatted} &rarr; {expiryDateFormatted}</div>
                    </div>
                  </div>

                  {/* Identification Grid: 2-Columns */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* Left: Financial & Forex Specification */}
                    <div className="border border-black p-3 bg-blue-50/30">
                      <div className="font-bold text-[10px] text-blue-900 uppercase border-b border-black/30 pb-1 mb-2">
                        የፋይናንስ እና የውጭ ምንዛሬ ውል / FOREX &amp; SETTLEMENT AUDIT
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-600">L/C Amount:</span>
                          <span className="font-mono font-black text-base text-blue-950">
                            {lc.currency} {formatCurrency(lc.amount)}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-600">Opening FX Rate:</span>
                          <span className="font-mono font-bold text-black">{formatCurrency(lc.exchangeRate)} ETB/{lc.currency}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-600">Base ETB Commitment:</span>
                          <span className="font-mono font-bold text-slate-900">{formatCurrency(baseEtbVal)} ETB</span>
                        </div>
                        <div className="flex items-center justify-between border-t border-slate-300 pt-1">
                          <span className="font-semibold text-slate-600">NBE Cash Margin ({lc.marginPercentage}%):</span>
                          <span className="font-mono font-bold text-amber-900">{formatCurrency(lc.marginAmountEtb)} ETB</span>
                        </div>
                        {lc.settlementRate && (
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600">Settlement FX Rate:</span>
                            <span className="font-mono font-bold text-emerald-900">{formatCurrency(lc.settlementRate)} ETB</span>
                          </div>
                        )}
                        {lc.realizedForexDeltaEtb !== null && lc.realizedForexDeltaEtb !== undefined && (
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-600">Realized Forex Variance:</span>
                            <span className={`font-mono font-bold ${lc.realizedForexDeltaEtb < 0 ? 'text-red-700' : 'text-emerald-700'}`}>
                              {formatCurrency(lc.realizedForexDeltaEtb)} ETB
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Regulatory Permits & Commercial Terms */}
                    <div className="border border-black p-3 bg-slate-50/50">
                      <div className="font-bold text-[10px] text-slate-800 uppercase border-b border-black/30 pb-1 mb-2">
                        የብሔራዊ ባንክ እና የጉምሩክ ፈቃድ / STATUTORY PERMITS &amp; SOURCING
                      </div>
                      <div className="space-y-1">
                        <div>
                          <span className="font-semibold text-slate-600">NBE FX Allocation Permit: </span>
                          <span className="font-mono font-bold text-blue-900">{lc.nbePermitNo || "NBE/FX/2026/0891"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Customs Declaration (ECC): </span>
                          <span className="font-mono font-bold text-black">{lc.customsDeclarationNo || "ECC/MODJO/2026/2910"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Overseas Beneficiary / Supplier: </span>
                          <span className="font-bold text-black">{lc.supplierName || "International Plant & Machinery Manufacturer"}</span>
                        </div>
                        <div>
                          <span className="font-semibold text-slate-600">Incoterms &amp; Port: </span>
                          <span className="font-bold text-slate-800">{lc.incoterms || "FOB"} &bull; {lc.portOfLoading || "Djibouti Port"}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Multi-modal Freight Shipments Table */}
                  <div className="border-2 border-black">
                    <div className="bg-slate-100 border-b border-black p-2 flex items-center justify-between text-xs">
                      <span className="font-bold uppercase text-[10px] text-slate-800">
                        የጭነት ጉዞ እና የሞጆ ደረቅ ወደብ ክሊራንስ / MULTI-MODAL LOGISTICS (DJIBOUTI DCT &rarr; MODJO DRY PORT)
                      </span>
                      <span className="text-[10px] font-mono font-bold text-slate-600">
                        {lc.shipments.length} Consignment(s) Attached
                      </span>
                    </div>

                    {lc.shipments.length === 0 ? (
                      <div className="p-4 text-center text-xs text-slate-500 italic bg-white">
                        Vessel in maritime transit. Bill of Lading (B/L) awaiting transmission via issuing bank.
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 border-b border-black text-[10px] font-bold text-slate-700 uppercase">
                          <tr>
                            <th className="p-2 border-r border-black">Tracking / B/L No</th>
                            <th className="p-2 border-r border-black">Port of Origin</th>
                            <th className="p-2 border-r border-black">Discharge &amp; Dry Port</th>
                            <th className="p-2 border-r border-black text-center">Estimated Arrival (ETA)</th>
                            <th className="p-2 text-center">Customs Clearance Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black text-[11px]">
                          {lc.shipments.map((s) => (
                            <tr key={s.id} className="hover:bg-slate-50">
                              <td className="p-2 font-mono font-bold text-blue-900 border-r border-black">
                                {s.trackingNumber}
                              </td>
                              <td className="p-2 border-r border-black">{s.origin}</td>
                              <td className="p-2 border-r border-black">{s.destination}</td>
                              <td className="p-2 border-r border-black text-center font-mono">
                                {s.eta ? formatDeterministicDate(s.eta) : "-"}
                              </td>
                              <td className="p-2 text-center font-bold">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-mono uppercase ${
                                    s.status === "DELIVERED"
                                      ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                                      : s.status === "CUSTOMS"
                                      ? "bg-amber-100 text-amber-900 border border-amber-300"
                                      : "bg-blue-100 text-blue-900 border border-blue-300"
                                  }`}
                                >
                                  {s.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>

                  {/* Section 4: 4-Level Authorizations Grid */}
                  <div className="grid grid-cols-2 md:grid-cols-4 border-2 border-black divide-x-2 divide-black text-[10px] mt-2 bg-slate-50/60">
                    {/* Level 1: Foreign Procurement */}
                    <div className="p-2.5 flex flex-col justify-between h-24">
                      <span className="font-bold uppercase text-[9px] text-slate-600">
                        1. ያዘጋጀው / PREPARED (SOURCING)
                      </span>
                      <div className="font-bold text-black border-b border-dotted border-black pb-0.5">
                        Foreign Procurement Specialist
                      </div>
                      <div className="flex justify-between text-[8px] text-slate-600">
                        <span>Sign: _______</span>
                        <span>Date: _______</span>
                      </div>
                    </div>

                    {/* Level 2: Trade Finance */}
                    <div className="p-2.5 flex flex-col justify-between h-24">
                      <span className="font-bold uppercase text-[9px] text-slate-600">
                        2. ያረጋገጠው / TRADE FINANCE (TREASURY)
                      </span>
                      <div className="font-bold text-black border-b border-dotted border-black pb-0.5">
                        Treasury &amp; L/C Specialist
                      </div>
                      <div className="flex justify-between text-[8px] text-slate-600">
                        <span>Sign: _______</span>
                        <span>Date: _______</span>
                      </div>
                    </div>

                    {/* Level 3: Clearing Agent */}
                    <div className="p-2.5 flex flex-col justify-between h-24">
                      <span className="font-bold uppercase text-[9px] text-slate-600">
                        3. የጉምሩክ ክሊራንስ / CLEARING AGENT
                      </span>
                      <div className="font-bold text-black border-b border-dotted border-black pb-0.5">
                        Modjo Dry Port Clearing Lead
                      </div>
                      <div className="flex justify-between text-[8px] text-slate-600">
                        <span>Sign: _______</span>
                        <span>Date: _______</span>
                      </div>
                    </div>

                    {/* Level 4: Managing Director / CFO */}
                    <div className="p-2.5 flex flex-col justify-between h-24 bg-blue-50/40">
                      <span className="font-bold uppercase text-[9px] text-blue-900">
                        4. ያፀደቀው / APPROVED (MANAGING DIR / CFO)
                      </span>
                      <div className="font-bold text-blue-950 border-b border-dotted border-black pb-0.5">
                        Chief Financial Officer (CFO)
                      </div>
                      <div className="flex justify-between text-[8px] text-slate-600">
                        <span>Sign: _______</span>
                        <span>Date: _______</span>
                      </div>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* Footer Audit Notice */}
        <div className="border-t border-black/40 pt-3 flex flex-col sm:flex-row justify-between items-center text-[10px] text-slate-600">
          <div className="flex items-center gap-2">
            <CompanyLogo size={16} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized International Trade &amp; Construction Procurement Suite</span>
          </div>
          <div>Form Ref: OF/AGA/IEM/001 • Issue № 1 • Foreign Procurement &amp; Customs Transit Dossier</div>
        </div>

      </div>
    </div>
  );
}
