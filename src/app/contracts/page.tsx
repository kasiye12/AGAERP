import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  FileText,
  FileCheck,
  Building,
  Plus,
  TrendingUp,
  DollarSign,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  ExternalLink,
  ChevronRight,
  Briefcase,
  Layers,
  Sparkles,
  Info,
} from "lucide-react";
import {
  NewContractModal,
  RecordVariationOrderModal,
  EditContractModal,
  ContractStatusButton,
  DeleteVOButton,
} from "./ContractModals";

export const dynamic = "force-dynamic";

export default async function ContractsPage() {
  const [contracts, projects] = await Promise.all([
    prisma.contract.findMany({
      include: {
        project: true,
        variationOrders: {
          orderBy: { approvalDate: "desc" },
        },
      },
      orderBy: { signingDate: "desc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Executive Financial & Contractual KPI Aggregations
  const totalContracts = contracts.length;
  const activeContracts = contracts.filter((c) => c.status === "ACTIVE");
  const totalOriginalValue = contracts.reduce((acc, c) => acc + Number(c.contractValue), 0);
  const totalRevisedValue = contracts.reduce(
    (acc, c) => acc + Number(c.revisedValue || c.contractValue),
    0
  );

  const allVOs = contracts.flatMap((c) => c.variationOrders);
  const approvedVOs = allVOs.filter((v) => v.status === "APPROVED");
  const totalVODelta = approvedVOs.reduce((acc, v) => acc + Number(v.amount), 0);
  const totalEotDays = approvedVOs.reduce((acc, v) => acc + v.eotDays, 0);

  const totalAdvancePayment = contracts.reduce(
    (acc, c) => acc + Number(c.advancePayment || 0),
    0
  );

  const totalRetentionSecured = contracts.reduce((acc, c) => {
    const val = Number(c.revisedValue || c.contractValue);
    const pct = Number(c.retentionPercent || 5.0) / 100;
    return acc + val * pct;
  }, 0);

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/20">
              <FileText className="w-6 h-6" />
            </span>
            Contract Master Administration & Commercial Agreements (CA-CAM)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            TNT Construction & Trading • Prime Contracts, Variation Orders (VOs), Advance Payment Guarantees & FIDIC Administration
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/contracts/bids"
            className="inline-flex items-center justify-center rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2 text-sm font-semibold text-amber-800 dark:text-amber-200 hover:bg-amber-100 transition-colors"
          >
            <Briefcase className="w-4 h-4 mr-1.5" />
            Tender Bids & Bank Bonds
          </Link>
          <NewContractModal projects={projects} />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Active Portfolio Value */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Contract Portfolio
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 font-mono">
              ETB {(totalRevisedValue / 1000000).toFixed(1)}M
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              <span className="text-emerald-600 font-bold">{activeContracts.length} Active</span> of {totalContracts} Prime Contracts
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Variation Orders (VO Delta) */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Approved Variations (FIDIC)
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 font-mono">
              +{Number(totalVODelta).toLocaleString()} <span className="text-xs">ETB</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {approvedVOs.length} Approved VOs • <span className="font-bold text-gray-800 dark:text-gray-200">+{totalEotDays} Days EOT</span>
            </p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Advance Payment Guarantees */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Advance Payment Secured
            </p>
            <h3 className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1 font-mono">
              ETB {(totalAdvancePayment / 1000000).toFixed(1)}M
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Guaranteed via Bank CPO & Letters
            </p>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-950/50 text-purple-600 rounded-xl">
            <ShieldCheck className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Retention Guarantee Reserve */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Statutory Retention (5%)
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 font-mono">
              ETB {(totalRetentionSecured / 1000000).toFixed(2)}M
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Double-tranche DLP guarantee fund
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Contracts Master Registry */}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileCheck className="w-5 h-5 text-blue-600" />
              Master Contracts & Project Agreements Register
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Commercial execution contracts, variation logs & bank guarantee parameters
            </p>
          </div>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            {contracts.length} Agreements
          </span>
        </div>

        {contracts.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <FileText className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">No contracts on file</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
              Click &quot;New Commercial Contract&quot; to register prime contractor agreements, clients, and statutory financial ceilings.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {contracts.map((contract) => {
              const originalVal = Number(contract.contractValue);
              const revisedVal = Number(contract.revisedValue || contract.contractValue);
              const voDelta = revisedVal - originalVal;
              const voDeltaPct = originalVal > 0 ? (voDelta / originalVal) * 100 : 0;
              const voCount = contract.variationOrders.length;

              const projectData = projects.map((p) => ({ id: p.id, name: p.name }));

              return (
                <div
                  key={contract.id}
                  className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 transition-all"
                >
                  {/* Contract Header Block */}
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950/60 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div className="h-11 w-11 bg-blue-50 dark:bg-blue-950/80 rounded-xl flex items-center justify-center text-blue-600 shrink-0 mt-1 sm:mt-0">
                        <FileText className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-black text-gray-900 dark:text-white font-mono">
                            {contract.contractNo}
                          </h3>
                          <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
                            • {contract.title}
                          </span>
                          <span
                            className={`text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase ${
                              contract.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200"
                                : contract.status === "COMPLETED"
                                ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300 border border-purple-200"
                                : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                            }`}
                          >
                            {contract.status}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 uppercase">
                            {contract.contractType.replace("_", " ")}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                          <div className="flex items-center gap-1">
                            <Building className="w-3.5 h-3.5 text-gray-400" />
                            <strong className="text-gray-700 dark:text-gray-300">{contract.clientName}</strong>
                            {contract.clientTin && (
                              <span className="font-mono text-[11px]"> (TIN: {contract.clientTin})</span>
                            )}
                          </div>
                          {contract.consultantName && (
                            <>
                              <span>•</span>
                              <span>Consultant: {contract.consultantName}</span>
                            </>
                          )}
                          {contract.project && (
                            <>
                              <span>•</span>
                              <Link
                                href={`/projects/${contract.project.id}`}
                                className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-0.5"
                              >
                                <span>Project: {contract.project.name}</span>
                                <ExternalLink className="w-3 h-3" />
                              </Link>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Financial Summary & Actions */}
                    <div className="flex flex-wrap items-center gap-4 self-end lg:self-center">
                      <div className="text-right">
                        <div className="flex items-baseline justify-end gap-1.5">
                          <span className="text-lg font-black text-gray-900 dark:text-white font-mono">
                            ETB {revisedVal.toLocaleString()}
                          </span>
                          {voDelta !== 0 && (
                            <span
                              className={`text-[11px] font-bold ${
                                voDelta > 0 ? "text-amber-600 dark:text-amber-400" : "text-emerald-600"
                              }`}
                            >
                              ({voDelta > 0 ? "+" : ""}{voDeltaPct.toFixed(1)}%)
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-gray-400 uppercase font-semibold">
                          Original: ETB {originalVal.toLocaleString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <RecordVariationOrderModal
                          contractId={contract.id}
                          contractNo={contract.contractNo}
                          currentContractSum={revisedVal}
                        />

                        <EditContractModal
                          contract={{
                            id: contract.id,
                            contractNo: contract.contractNo,
                            title: contract.title,
                            clientName: contract.clientName,
                            contractType: contract.contractType,
                            contractValue: originalVal,
                            revisedValue: revisedVal,
                            status: contract.status,
                            projectId: contract.projectId,
                            signingDate: contract.signingDate ? contract.signingDate.toISOString() : null,
                            startDate: contract.startDate ? contract.startDate.toISOString() : null,
                            completionDate: contract.completionDate ? contract.completionDate.toISOString() : null,
                            revisedCompletionDate: contract.revisedCompletionDate ? contract.revisedCompletionDate.toISOString() : null,
                            clientTin: contract.clientTin,
                            clientContact: contract.clientContact,
                            consultantName: contract.consultantName,
                            advancePayment: contract.advancePayment ? Number(contract.advancePayment) : null,
                            advancePaymentCpo: contract.advancePaymentCpo,
                            retentionPercent: contract.retentionPercent ? Number(contract.retentionPercent) : null,
                            performanceBondNo: contract.performanceBondNo,
                            scopeDescription: contract.scopeDescription,
                          }}
                          projects={projectData}
                        />

                        <ContractStatusButton
                          contractId={contract.id}
                          currentStatus={contract.status}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Contract Particulars Bar */}
                  <div className="px-6 py-3 bg-gray-50/40 dark:bg-slate-800/20 border-b border-gray-100 dark:border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                    <div>
                      <span className="text-[11px] text-gray-400 uppercase font-semibold">Advance Payment</span>
                      <p className="font-mono font-bold text-gray-800 dark:text-gray-200 mt-0.5">
                        {contract.advancePayment
                          ? `ETB ${Number(contract.advancePayment).toLocaleString()}`
                          : "None"}
                        {contract.advancePaymentCpo && (
                          <span className="block text-[10px] text-gray-500 font-normal">
                            CPO: {contract.advancePaymentCpo}
                          </span>
                        )}
                      </p>
                    </div>

                    <div>
                      <span className="text-[11px] text-gray-400 uppercase font-semibold">Retention Guarantee</span>
                      <p className="font-mono font-bold text-gray-800 dark:text-gray-200 mt-0.5">
                        {contract.retentionPercent ? `${contract.retentionPercent}%` : "5.0%"} (ETB{" "}
                        {((revisedVal * Number(contract.retentionPercent || 5.0)) / 100).toLocaleString()})
                      </p>
                    </div>

                    <div>
                      <span className="text-[11px] text-gray-400 uppercase font-semibold">Performance Bond</span>
                      <p className="font-mono font-bold text-gray-800 dark:text-gray-200 mt-0.5">
                        {contract.performanceBondNo || "Not on file"}
                      </p>
                    </div>

                    <div>
                      <span className="text-[11px] text-gray-400 uppercase font-semibold">Scheduled Completion</span>
                      <p className="font-semibold text-gray-800 dark:text-gray-200 mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {contract.revisedCompletionDate ? (
                          <span>{new Date(contract.revisedCompletionDate).toLocaleDateString()}</span>
                        ) : contract.completionDate ? (
                          <span>{new Date(contract.completionDate).toLocaleDateString()}</span>
                        ) : (
                          "Open Ended"
                        )}
                        {contract.revisedCompletionDate && contract.completionDate && contract.revisedCompletionDate > contract.completionDate && (
                          <span className="text-[10px] text-amber-600 font-bold ml-1">(EOT Extended)</span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Variation Orders Section */}
                  <div className="p-5">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider flex items-center gap-2">
                        <TrendingUp className="w-4 h-4 text-amber-600" />
                        Contract Variation Orders (FIDIC Clause 13) &bull; {voCount} Logged
                      </h4>
                      {contract.project && (
                        <Link
                          href={`/projects/${contract.project.id}/closure`}
                          className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                        >
                          <span>Project Closure & Snags</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>

                    {contract.variationOrders.length === 0 ? (
                      <div className="p-4 bg-gray-50 dark:bg-slate-800/30 rounded-xl text-center text-xs text-gray-500 dark:text-gray-400">
                        No variation orders recorded against this contract. All works executing strictly within initial BOQ parameters.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                          <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                            <tr>
                              <th className="py-2.5 px-3">VO #</th>
                              <th className="py-2.5 px-3">Subject / Modification</th>
                              <th className="py-2.5 px-3 text-right">Adjustment (ETB)</th>
                              <th className="py-2.5 px-3 text-center">EOT Days</th>
                              <th className="py-2.5 px-3">Approved By & Date</th>
                              <th className="py-2.5 px-3">FIDIC Justification</th>
                              <th className="py-2.5 px-3 text-center">Status</th>
                              <th className="py-2.5 px-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                            {contract.variationOrders.map((vo) => {
                              const isPositive = Number(vo.amount) >= 0;
                              return (
                                <tr key={vo.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors">
                                  <td className="py-3 px-3 font-mono font-bold text-amber-700 dark:text-amber-400">
                                    {vo.voNumber}
                                  </td>
                                  <td className="py-3 px-3 max-w-xs">
                                    <p className="font-semibold text-gray-900 dark:text-white">{vo.title}</p>
                                    <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-1">
                                      {vo.description}
                                    </p>
                                  </td>
                                  <td className="py-3 px-3 text-right font-mono font-bold">
                                    <span className={isPositive ? "text-amber-700 dark:text-amber-400" : "text-emerald-600"}>
                                      {isPositive ? "+" : ""}{Number(vo.amount).toLocaleString()} ETB
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 text-center font-mono font-semibold">
                                    {vo.eotDays > 0 ? `+${vo.eotDays} d` : "0 d"}
                                  </td>
                                  <td className="py-3 px-3">
                                    <span className="font-semibold text-gray-800 dark:text-gray-200">{vo.approvedBy}</span>
                                    <span className="block text-[10px] text-gray-400">
                                      {new Date(vo.approvalDate).toLocaleDateString()}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 text-gray-500 italic max-w-xs truncate">
                                    {vo.justification || "Clause 13.1 Modification"}
                                  </td>
                                  <td className="py-3 px-3 text-center">
                                    <span
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                        vo.status === "APPROVED"
                                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                          : vo.status === "REJECTED"
                                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                          : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                                      }`}
                                    >
                                      {vo.status}
                                    </span>
                                  </td>
                                  <td className="py-3 px-3 text-right">
                                    <DeleteVOButton
                                      voId={vo.id}
                                      contractId={contract.id}
                                      voNumber={vo.voNumber}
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
            })}
          </div>
        )}
      </div>

      {/* Statutory FIDIC & PPPA Contract Administration Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              FIDIC Red Book (Clauses 8, 13 & 14) & Ethiopian PPPA Contract Administration Standard
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Statutory Guidelines for Variation Ceilings, Price Escalation, Daywork, and Extension of Time (EOT)
            </p>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-600 dark:text-gray-400">
          <div className="space-y-2 border-l-2 border-amber-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              FIDIC Clause 13.1 & 13.3: Variations & Pricing
            </h4>
            <p>
              The Engineer may initiate variations at any time prior to issuing the Taking-Over Certificate. Variations may include changes to quantities, quality, levels, positions, or omission of works.
            </p>
            <p className="text-gray-500">
              Contractor must submit detailed cost proposal and BOQ breakdown within 14 days of Engineer’s variation request.
            </p>
          </div>

          <div className="space-y-2 border-l-2 border-blue-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              FIDIC Clause 8.4: Extension of Time (EOT)
            </h4>
            <p>
              Contractor is entitled to Extension of Time if completion is delayed by variations, exceptionally adverse climatic conditions, unforeseeable physical obstructions, or Employer delays.
            </p>
            <p className="text-gray-500">
              Notice of claim must be submitted within 28 days of the Contractor becoming aware of the delay event.
            </p>
          </div>

          <div className="space-y-2 border-l-2 border-emerald-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              PPPA Directive No. 433/2021: Statutory Ceiling
            </h4>
            <p>
              Under Ethiopian Public Procurement and Property Authority rules, cumulative variation orders must not exceed <strong>20% of the original contract sum</strong> without mandatory regulatory re-authorization or re-tendering.
            </p>
            <p className="text-gray-500">
              All financial variations are subject to 2% withholding tax and 15% VAT per MoREV Proclamation No. 979/2016.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
