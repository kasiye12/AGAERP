import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Building,
  Truck,
  Monitor,
  Settings,
  Factory,
  Layers,
  Activity,
  Calculator,
  ShieldCheck,
  TrendingDown,
  DollarSign,
  AlertTriangle,
  UserCheck,
  MapPin,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Armchair,
} from "lucide-react";
import {
  RegisterAssetModal,
  ManageLifecycleModal,
  DepreciationScheduleModal,
} from "./FixedAssetModals";

export const dynamic = "force-dynamic";

export default async function FixedAssetsPage() {
  const assets = await prisma.fixedAsset.findMany({
    orderBy: { purchaseDate: "desc" },
  });

  const getIcon = (category: string) => {
    switch (category) {
      case "IMMOVABLE":
        return <Building className="w-5 h-5 text-indigo-600" />;
      case "MOVABLE":
      case "VEHICLE":
        return <Truck className="w-5 h-5 text-blue-600" />;
      case "PLANT":
        return <Factory className="w-5 h-5 text-amber-600" />;
      case "IT Equipment":
        return <Cpu className="w-5 h-5 text-purple-600" />;
      case "QA Equipment":
        return <FlaskConical className="w-5 h-5 text-emerald-600" />;
      default:
        return <Armchair className="w-5 h-5 text-gray-600" />;
    }
  };

  // Compute live straight-line depreciation for each asset
  const processedAssets = assets.map((asset) => {
    const cost = Number(asset.purchaseValue);
    const salvage = Number(asset.salvageValue || 0);
    const rate = Number(asset.depreciationRate);
    const life = asset.usefulLifeYears || (rate > 0 ? Math.round(100 / rate) : 10);
    const startDate = asset.serviceStart || asset.purchaseDate;
    const elapsedMs = Math.max(Date.now() - new Date(startDate).getTime(), 0);
    const elapsedYears = elapsedMs / (1000 * 60 * 60 * 24 * 365.25);

    const depreciableBase = Math.max(cost - salvage, 0);
    const annualDepreciation = life > 0 ? depreciableBase / life : 0;
    const accumulatedDepreciation = Math.min(annualDepreciation * elapsedYears, depreciableBase);
    const netBookValue = Math.max(cost - accumulatedDepreciation, salvage);
    const depreciatedPercent =
      depreciableBase > 0 ? Math.min((accumulatedDepreciation / depreciableBase) * 100, 100) : 0;
    const remainingLife = Math.max(life - elapsedYears, 0);

    return {
      ...asset,
      cost,
      salvage,
      rate,
      life,
      annualDepreciation,
      accumulatedDepreciation,
      netBookValue,
      depreciatedPercent,
      remainingLife,
    };
  });

  const totalCost = processedAssets.reduce((acc, a) => acc + a.cost, 0);
  const totalAccumDepr = processedAssets.reduce((acc, a) => acc + a.accumulatedDepreciation, 0);
  const totalNBV = processedAssets.reduce((acc, a) => acc + a.netBookValue, 0);
  const activeCount = processedAssets.filter((a) => a.status === "IN_USE" || a.status === "ACTIVE").length;

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <Building className="w-6 h-6" />
            </span>
            Fixed Asset Capitalization & Depreciation Engine (FA-AA)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            TNT Construction & Trading • IFRS Capital Asset Register, Net Book Value (NBV) & Statutory Depreciation
          </p>
        </div>

        <div className="flex items-center gap-3">
          <RegisterAssetModal />
        </div>
      </div>

      {/* KPI Portfolio Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Capital Cost
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              {(totalCost / 1000000).toFixed(1)} <span className="text-sm font-bold text-gray-500">M ETB</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {totalCost.toLocaleString()} ETB historical base
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Accumulated Depreciation
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
              {(totalAccumDepr / 1000000).toFixed(1)} <span className="text-sm font-bold text-gray-500">M ETB</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {totalCost > 0 ? ((totalAccumDepr / totalCost) * 100).toFixed(1) : 0}% depreciated
            </p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <TrendingDown className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Current Net Book Value (NBV)
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {(totalNBV / 1000000).toFixed(1)} <span className="text-sm font-bold text-gray-500">M ETB</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Balance sheet carrying value
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Active Plant & Capital Assets
            </p>
            <h3 className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1">{activeCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {processedAssets.length} total capitalized assets
            </p>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-950/50 text-purple-600 rounded-xl">
            <Layers className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Asset Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Building className="w-5 h-5 text-blue-600" />
              Capital Asset Register & Valuation Matrix
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Straight-Line Amortization, Carrying Value & Custody Verification
            </p>
          </div>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            {processedAssets.length} Capitalized Units
          </span>
        </div>

        {processedAssets.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <Building className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">No fixed assets registered</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
              Click &quot;Register Fixed Asset&quot; to capitalize machinery, buildings, fleet vehicles, or QA instruments.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {processedAssets.map((asset) => {
              const inUse = asset.status === "IN_USE" || asset.status === "ACTIVE";

              return (
                <div
                  key={asset.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col justify-between overflow-hidden hover:border-blue-300 dark:hover:border-blue-800 transition-all"
                >
                  {/* Card Header */}
                  <div className="p-5 border-b border-gray-100 dark:border-slate-800/80 bg-gray-50/50 dark:bg-slate-950/40">
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                        {asset.assetCode}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          inUse
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : asset.status === "MAINTENANCE"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {asset.status}
                      </span>
                    </div>

                    <div className="flex items-start gap-3 mt-3">
                      <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 shadow-xs shrink-0">
                        {getIcon(asset.category)}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
                          {asset.name}
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {asset.category} • {asset.subCategory || "General"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-4 flex-1">
                    {/* Valuation Grid */}
                    <div className="grid grid-cols-2 gap-3 text-xs bg-gray-50/60 dark:bg-slate-950/40 p-3 rounded-xl border border-gray-100 dark:border-slate-800">
                      <div>
                        <span className="block text-[10px] text-gray-400 uppercase font-semibold">
                          Historical Cost
                        </span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {asset.cost.toLocaleString()} ETB
                        </span>
                      </div>

                      <div>
                        <span className="block text-[10px] text-emerald-600 dark:text-emerald-400 uppercase font-semibold">
                          Net Book Value (NBV)
                        </span>
                        <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                          {Math.round(asset.netBookValue).toLocaleString()} ETB
                        </span>
                      </div>

                      <div>
                        <span className="block text-[10px] text-gray-400 uppercase font-semibold">
                          Accumulated Depr.
                        </span>
                        <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                          {Math.round(asset.accumulatedDepreciation).toLocaleString()} ETB
                        </span>
                      </div>

                      <div>
                        <span className="block text-[10px] text-gray-400 uppercase font-semibold">
                          Statutory Rate
                        </span>
                        <span className="font-mono font-bold text-gray-900 dark:text-white">
                          {asset.rate}% / yr ({asset.life} yrs)
                        </span>
                      </div>
                    </div>

                    {/* Depreciation Progress Bar */}
                    <div>
                      <div className="flex justify-between text-[11px] font-semibold mb-1">
                        <span className="text-gray-500 dark:text-gray-400">Amortization Progress</span>
                        <span className="text-gray-900 dark:text-white font-mono">
                          {asset.depreciatedPercent.toFixed(1)}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-amber-500 rounded-full transition-all"
                          style={{ width: `${asset.depreciatedPercent}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                        <span>Pur: {asset.purchaseDate.toLocaleDateString()}</span>
                        <span>Rem: {asset.remainingLife.toFixed(1)} yrs</span>
                      </div>
                    </div>

                    {/* Location & Custodian */}
                    <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300 pt-1">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-red-500 shrink-0" />
                        <span className="truncate">{asset.location || "Central Depot"}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                        <span className="truncate">{asset.custodian || "Administration"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="p-4 bg-gray-50/80 dark:bg-slate-950/60 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 px-2 py-1 rounded border border-gray-200 dark:border-slate-800">
                      {asset.ownershipType} Ownership
                    </span>

                    <div className="flex items-center gap-3">
                      <DepreciationScheduleModal
                        assetCode={asset.assetCode}
                        name={asset.name}
                        purchaseValue={asset.cost}
                        salvageValue={asset.salvage}
                        depreciationRate={asset.rate}
                        usefulLifeYears={asset.life}
                        purchaseDate={asset.purchaseDate.toISOString()}
                        serviceStart={asset.serviceStart ? asset.serviceStart.toISOString() : asset.purchaseDate.toISOString()}
                      />
                      <span className="text-gray-300 dark:text-gray-700">|</span>
                      <ManageLifecycleModal
                        assetId={asset.id}
                        assetCode={asset.assetCode}
                        name={asset.name}
                        currentStatus={asset.status}
                        currentLocation={asset.location}
                        currentCustodian={asset.custodian}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Statutory & IFRS Depreciation Rate Reference Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Ethiopian Tax Proclamation No. 979/2016 & IFRS Depreciation Schedule
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Statutory Straight-Line Capital Asset Depreciation Rates & Useful Life Guidelines
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Asset Class</th>
                <th className="py-3 px-4">Description & Typical Assets</th>
                <th className="py-3 px-4 text-center">Statutory Rate</th>
                <th className="py-3 px-4 text-center">Standard Useful Life</th>
                <th className="py-3 px-6">Accounting & Tax Treatment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Land & Commercial Buildings</td>
                <td className="py-3 px-4">HQ Complex, Site offices, warehouses, precast yard structures</td>
                <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">5.0% / yr</td>
                <td className="py-3 px-4 text-center font-mono">20 – 50 Years</td>
                <td className="py-3 px-6">Land is non-depreciable. Buildings depreciated on straight-line basis.</td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Heavy Earthmoving Plant & Machinery</td>
                <td className="py-3 px-4">Excavators, Dozers, Motor Graders, Rollers, Concrete Mixers</td>
                <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">20.0% / yr</td>
                <td className="py-3 px-4 text-center font-mono">5 – 10 Years</td>
                <td className="py-3 px-6">Directly tied to JobCard overhaul maintenance capitalizing major refits.</td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Commercial Fleet Logistics</td>
                <td className="py-3 px-4">Heavy Tipper Dump Trucks (Sinotruk), Flatbeds, Fuel Tankers</td>
                <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">20.0% / yr</td>
                <td className="py-3 px-4 text-center font-mono">5 – 8 Years</td>
                <td className="py-3 px-6">Depreciation computed monthly based on in-service date.</td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">IT & Telecommunications Hardware</td>
                <td className="py-3 px-4">Data Center servers, ERP workstations, network switches, UPS</td>
                <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">25.0% / yr</td>
                <td className="py-3 px-4 text-center font-mono">4 Years</td>
                <td className="py-3 px-6">Full write-off over 48 months with zero or minimal salvage value.</td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">QA/QC Materials Laboratory Equipment</td>
                <td className="py-3 px-4">Compression testers, CBR load frames, asphalt extraction units</td>
                <td className="py-3 px-4 text-center font-mono font-bold text-blue-600">10.0% / yr</td>
                <td className="py-3 px-4 text-center font-mono">10 – 12 Years</td>
                <td className="py-3 px-6">Mandatory annual metrology re-certification required.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
