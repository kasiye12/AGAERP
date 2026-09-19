import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Globe,
  Ship,
  CheckCircle2,
  Clock,
  MapPin,
  Anchor,
  FileCheck,
  DollarSign,
  Activity,
  AlertTriangle,
  Building,
  ArrowRight,
  ShieldCheck,
  Container,
} from "lucide-react";
import {
  OpenLCModal,
  NewShipmentModal,
  UpdateShipmentModal,
  UpdateLCModal,
} from "./ImportExportModals";

export const dynamic = "force-dynamic";

export default async function ImportExportPage() {
  const [lcs, standaloneShipments] = await Promise.all([
    prisma.letterOfCredit.findMany({
      include: {
        shipments: {
          orderBy: { eta: "asc" },
        },
      },
      orderBy: { issueDate: "desc" },
    }),
    prisma.shipment.findMany({
      where: { lcId: null },
      orderBy: { eta: "asc" },
    }),
  ]);

  const lcOptions = lcs.map((lc) => ({
    id: lc.id,
    lcNumber: lc.lcNumber,
    bankName: lc.bankName,
    currency: lc.currency,
    amount: Number(lc.amount),
  }));

  const allShipments = [...lcs.flatMap((l) => l.shipments), ...standaloneShipments];
  const inTransitCount = allShipments.filter((s) => s.status === "IN_TRANSIT").length;
  const customsCount = allShipments.filter((s) => s.status === "CUSTOMS").length;
  const deliveredCount = allShipments.filter((s) => s.status === "DELIVERED").length;

  const totalUSD = lcs
    .filter((l) => l.currency === "USD")
    .reduce((acc, l) => acc + Number(l.amount), 0);
  const totalEUR = lcs
    .filter((l) => l.currency === "EUR")
    .reduce((acc, l) => acc + Number(l.amount), 0);

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Globe className="w-6 h-6" />
            </span>
            Import/Export Operations & Sea Freight Engine (IE-IO)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            TNT Construction & Trading • Letters of Credit (LC), Djibouti Transit & Dry Port Customs Clearance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <NewShipmentModal lcs={lcOptions} />
          <OpenLCModal />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Active Letters of Credit
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{lcs.length}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">CBE & Private Commercial Banks</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Globe className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
              Committed FX Exposure
            </p>
            <h3 className="text-2xl font-black text-indigo-600 dark:text-indigo-400 mt-1">
              ${(totalUSD / 1000000).toFixed(2)}M <span className="text-sm font-bold text-gray-400">USD</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              + €{(totalEUR / 1000000).toFixed(2)}M EUR allocated
            </p>
          </div>
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              High-Seas In Transit
            </p>
            <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{inTransitCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Ocean freight on vessel routes</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Ship className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Customs Clearance (Port)
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{customsCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Djibouti & Mojo dry ports</p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <Container className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Letters of Credit Schedule & Shipments */}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-blue-600" />
              Active Commercial Letters of Credit & Multi-Modal Shipments
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Procurement financing, Bill of Lading consignments & port logistics
            </p>
          </div>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            {lcs.length} Letters of Credit
          </span>
        </div>

        {lcs.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <Globe className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">No import operations active</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
              Click &quot;Open Letter of Credit&quot; to authorize foreign exchange for plant, machinery, and raw material imports.
            </p>
          </div>
        ) : (
          lcs.map((lc) => {
            const isOpen = lc.status === "OPEN";
            const isNegotiated = lc.status === "NEGOTIATED";

            return (
              <div
                key={lc.id}
                className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 transition-all"
              >
                {/* LC Master Card Header */}
                <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="h-10 w-10 bg-blue-50 dark:bg-blue-950/80 rounded-xl flex items-center justify-center text-blue-600 shrink-0">
                      <Globe className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-bold text-gray-900 dark:text-white font-mono">
                          {lc.lcNumber}
                        </h3>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            isOpen
                              ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : isNegotiated
                              ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                              : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                          }`}
                        >
                          {lc.status}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-2">
                        <Building className="w-3.5 h-3.5 text-gray-400" />
                        <span>{lc.bankName}</span>
                        <span>•</span>
                        <span>Expires: {lc.expiryDate.toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center">
                    <div className="text-right">
                      <div className="text-lg font-black text-gray-900 dark:text-white font-mono">
                        {Number(lc.amount).toLocaleString()} {lc.currency}
                      </div>
                      <div className="text-[10px] text-gray-400 uppercase font-semibold">
                        Committed Credit Limit
                      </div>
                    </div>
                    <UpdateLCModal lcId={lc.id} lcNumber={lc.lcNumber} currentStatus={lc.status} />
                  </div>
                </div>

                {/* Shipments Table */}
                <div className="p-5">
                  <div className="flex justify-between items-center mb-3">
                    <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider flex items-center gap-2">
                      <Ship className="w-4 h-4 text-blue-600" />
                      Associated Sea/Air Consignments ({lc.shipments.length})
                    </h4>
                  </div>

                  {lc.shipments.length === 0 ? (
                    <p className="text-xs text-gray-400 italic py-2">
                      No shipments registered under this LC yet. Click &quot;New Consignment Shipment&quot; above to link a Bill of Lading.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="min-w-full text-xs text-left">
                        <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold border-b border-gray-100 dark:border-slate-800">
                          <tr>
                            <th className="py-2.5 px-3">Bill of Lading / Tracking #</th>
                            <th className="py-2.5 px-3">Transit Route (Origin &rarr; Discharge)</th>
                            <th className="py-2.5 px-3">Estimated Arrival (ETA)</th>
                            <th className="py-2.5 px-3 text-center">Milestone Status</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                          {lc.shipments.map((shipment) => {
                            const isDelivered = shipment.status === "DELIVERED";
                            const isCustoms = shipment.status === "CUSTOMS";
                            const isInTransit = shipment.status === "IN_TRANSIT";

                            return (
                              <tr key={shipment.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors">
                                <td className="py-3 px-3">
                                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                                    {shipment.trackingNumber}
                                  </span>
                                </td>

                                <td className="py-3 px-3">
                                  <div className="flex items-center text-gray-800 dark:text-gray-200 font-medium">
                                    <MapPin className="w-3.5 h-3.5 text-red-500 mr-1 shrink-0" />
                                    <span>{shipment.origin}</span>
                                    <ArrowRight className="w-3 h-3 mx-1.5 text-gray-400 shrink-0" />
                                    <span>{shipment.destination}</span>
                                  </div>
                                </td>

                                <td className="py-3 px-3">
                                  {shipment.eta ? (
                                    <div className="flex items-center gap-1 font-semibold text-gray-800 dark:text-gray-200">
                                      <Clock className="w-3.5 h-3.5 text-gray-400" />
                                      <span>{shipment.eta.toLocaleDateString()}</span>
                                    </div>
                                  ) : (
                                    <span className="text-gray-400">Pending Carrier Schedule</span>
                                  )}
                                </td>

                                <td className="py-3 px-3 text-center">
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                      isDelivered
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                        : isCustoms
                                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 animate-pulse"
                                        : isInTransit
                                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                                        : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                                    }`}
                                  >
                                    {isDelivered ? (
                                      <CheckCircle2 className="w-3 h-3 mr-1" />
                                    ) : (
                                      <Anchor className="w-3 h-3 mr-1" />
                                    )}
                                    {shipment.status}
                                  </span>
                                </td>

                                <td className="py-3 px-3 text-right">
                                  <UpdateShipmentModal
                                    shipmentId={shipment.id}
                                    trackingNumber={shipment.trackingNumber}
                                    currentStatus={shipment.status}
                                    currentEta={shipment.eta ? shipment.eta.toISOString() : null}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Ethiopian Customs Commission & NBE Import Clearance SOP Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Ethiopian Customs Commission (ECC) & National Bank of Ethiopia (NBE) Import Clearance Protocol
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Standard Operating Procedures for Heavy Equipment, Tower Cranes & Raw Material Multi-Modal Ingestion
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Stage</th>
                <th className="py-3 px-4">Required Documents</th>
                <th className="py-3 px-4 text-center">Governing Agency</th>
                <th className="py-3 px-6">Operational Workflow & Demurrage Mitigation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">1. Foreign Exchange Allocation</td>
                <td className="py-3 px-4 font-mono">Proforma Invoice, NBE Approval, LC Application</td>
                <td className="py-3 px-4 text-center font-semibold text-blue-600">NBE / Commercial Bank</td>
                <td className="py-3 px-6">
                  National Bank FX queue prioritization for capital goods, heavy earthmoving machinery, and infrastructure components.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">2. Pre-Shipment & High Seas</td>
                <td className="py-3 px-4 font-mono">Clean B/L, Commercial Invoice, Packing List, PSI (SGS)</td>
                <td className="py-3 px-4 text-center font-semibold text-indigo-600">Shipping Line / Inspection</td>
                <td className="py-3 px-6">
                  Original shipping documents verified against Letter of Credit terms before vessel docking at Port of Djibouti.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">3. Djibouti Port Transit Corridor</td>
                <td className="py-3 px-4 font-mono">Transit Manifest, Electronic Single Window (ESW)</td>
                <td className="py-3 px-4 text-center font-semibold text-amber-600">Djibouti Customs / ESLSE</td>
                <td className="py-3 px-6">
                  Discharge to Ethiopian Shipping & Logistics Services Enterprise (ESLSE) multimodal railway / dry-port trucking convoy.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">4. Mojo Dry Port Clearance</td>
                <td className="py-3 px-4 font-mono">Customs Declaration, Duty Assessment, Release Voucher</td>
                <td className="py-3 px-4 text-center font-semibold text-emerald-600 dark:text-emerald-400">Ethiopian Customs (ECC)</td>
                <td className="py-3 px-6">
                  Final physical inspection, customs duty exemption verification for Grade 1 contractor equipment, and final gate pass to TNT yard.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
