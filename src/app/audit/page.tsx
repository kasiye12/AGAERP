import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  ShieldAlert,
  ShieldCheck,
  FileText,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Building,
  Layers,
  Sparkles,
  ExternalLink,
  ChevronRight,
  DollarSign,
  Activity,
} from "lucide-react";
import {
  NewAuditPlanModal,
  LogFindingModal,
  FindingStatusActions,
  PlanStatusButton,
  ViewAuditPlanModal,
  EditAuditPlanModal,
  DeleteAuditPlanButton,
} from "./AuditModals";
import { formatDeterministicDate } from "@/lib/dateUtils";

export const dynamic = "force-dynamic";

export default async function AuditPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId ? await getUserAccessibleProjectIds(userId) : null;

  const [plans, paymentCerts] = await Promise.all([
    prisma.auditPlan.findMany({
      include: {
        findings: {
          include: {
            paymentCert: {
              include: { subContractor: true },
            },
          },
          orderBy: { findingCode: "asc" },
        },
      },
      orderBy: { startDate: "desc" },
    }),
    prisma.paymentCertificate.findMany({
      where:
        accessibleProjectIds !== null
          ? { subContractor: { projectId: { in: accessibleProjectIds } } }
          : undefined,
      include: {
        subContractor: true,
      },
      orderBy: { certificateNo: "asc" },
    }),
  ]);

  // Executive KPI Calculations
  const allFindings = plans.flatMap((p) => p.findings);
  const totalFindings = allFindings.length;
  const resolvedFindings = allFindings.filter((f) => f.isResolved).length;
  const openFindings = totalFindings - resolvedFindings;

  const criticalCount = allFindings.filter(
    (f) => f.severity === "CRITICAL" && !f.isResolved
  ).length;
  const highCount = allFindings.filter(
    (f) => f.severity === "HIGH" && !f.isResolved
  ).length;

  const resolutionRate =
    totalFindings > 0 ? Math.round((resolvedFindings / totalFindings) * 100) : 100;

  const activePlans = plans.filter(
    (p) => p.status === "IN_PROGRESS" || p.status === "PLANNED"
  ).length;

  const auditedSubcontractValue = allFindings
    .filter((f) => f.paymentCert)
    .reduce((acc, f) => acc + Number(f.paymentCert?.amount || 0), 0);

  const planOptions = plans.map((p) => ({
    id: p.id,
    title: p.title,
    targetDepartment: p.targetDepartment,
  }));

  const paymentCertOptions = paymentCerts.map((pc) => ({
    id: pc.id,
    certificateNo: pc.certificateNo,
    subContractorName: pc.subContractor.name,
    amount: Number(pc.amount),
  }));

  return (
    <div className="space-y-8 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-gray-200 dark:border-slate-800 pb-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-red-600 text-white shadow-md shadow-red-500/20">
              <ShieldAlert className="w-6 h-6" />
            </span>
            Technical Audit, Subcontract Verification & Internal Control (AS-AS)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Enterprise Internal Supervision Missions, Subcontract Payment Audits & OFAG Compliance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/audit/ncr/reports/of-014"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-xs transition-colors"
            title="Open official OF/AGA/QAD/014 Non-Conformance & CAPA Audit Dossier"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>NCR Register (OF-014)</span>
          </Link>
          <LogFindingModal
            auditPlans={planOptions}
            paymentCerts={paymentCertOptions}
          />
          <NewAuditPlanModal />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* KPI 1: Active Engagements */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Active Audit Missions
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
              {activePlans} <span className="text-sm font-normal text-gray-400">Engagements</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {plans.length} Total Registered Plans
            </p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 2: Critical Risk Exceptions */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
              Critical & High Risks
            </p>
            <h3 className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 font-mono">
              {criticalCount} Critical <span className="text-sm font-normal text-gray-400">/ {highCount} High</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {openFindings} Total Open Findings
            </p>
          </div>
          <div className="p-3 bg-rose-50 dark:bg-rose-950/50 text-rose-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 3: Audit Resolution Rate */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Corrective Clearance
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1 font-mono">
              {resolutionRate}% <span className="text-xs text-emerald-600 font-bold">Resolved</span>
            </h3>
            {/* Visual progress */}
            <div className="w-32 bg-gray-100 dark:bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{ width: `${resolutionRate}%` }}
              />
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
              {resolvedFindings} of {totalFindings} findings cleared
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        {/* KPI 4: Audited Subcontract Value */}
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">
              Audited Subcontract Sum
            </p>
            <h3 className="text-2xl font-black text-purple-600 dark:text-purple-400 mt-1 font-mono">
              ETB {(auditedSubcontractValue / 1000000).toFixed(2)}M
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Verified against IPC certificates
            </p>
          </div>
          <div className="p-3 bg-purple-50 dark:bg-purple-950/50 text-purple-600 rounded-xl">
            <DollarSign className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Section: Audit Missions & Supervision Register */}
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-red-600" />
              Active Audit Plans & Supervisory Engagements
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Departmental compliance reviews, physical spot-checks & subcontract verifications
            </p>
          </div>
          <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
            {plans.length} Audit Missions
          </span>
        </div>

        {plans.length === 0 ? (
          <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs">
            <ShieldAlert className="w-12 h-12 text-gray-300 dark:text-gray-600 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">No audit plans scheduled</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 max-w-sm mx-auto">
              Click &quot;New Audit Engagement&quot; to initialize technical, financial, or material verification reviews across sites.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {plans.map((plan) => {
              const totalPlanFindings = plan.findings.length;
              const openPlanFindings = plan.findings.filter((f) => !f.isResolved).length;
              const criticalInPlan = plan.findings.filter(
                (f) => f.severity === "CRITICAL" && !f.isResolved
              ).length;

              return (
                <div
                  key={plan.id}
                  className="bg-white dark:bg-slate-900 shadow-xs rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 transition-all"
                >
                  {/* Plan Card Header */}
                  <div className="px-6 py-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-950/60 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="flex items-start sm:items-center gap-3.5">
                      <div
                        className={`h-11 w-11 rounded-xl flex items-center justify-center shrink-0 mt-1 sm:mt-0 ${
                          criticalInPlan > 0
                            ? "bg-rose-50 text-rose-600 dark:bg-rose-950/80"
                            : "bg-blue-50 text-blue-600 dark:bg-blue-950/80"
                        }`}
                      >
                        <ShieldAlert className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-gray-900 dark:text-white">
                            {plan.title}
                          </h3>
                          <PlanStatusButton planId={plan.id} currentStatus={plan.status} />
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 uppercase">
                            Target: {plan.targetDepartment}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span>
                              {formatDeterministicDate(plan.startDate)} &ndash;{" "}
                              {formatDeterministicDate(plan.endDate)}
                            </span>
                          </div>
                          <span>&bull;</span>
                          <span className="font-semibold text-gray-700 dark:text-gray-300">
                            {totalPlanFindings} Findings ({openPlanFindings} Open)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-center">
                      <ViewAuditPlanModal
                        plan={{
                          id: plan.id,
                          title: plan.title,
                          targetDepartment: plan.targetDepartment,
                          purpose: plan.purpose,
                          scope: plan.scope,
                          startDate: plan.startDate.toISOString(),
                          endDate: plan.endDate.toISOString(),
                          status: plan.status,
                          findingsCount: totalPlanFindings,
                          resolvedCount: totalPlanFindings - openPlanFindings,
                        }}
                      />
                      <EditAuditPlanModal
                        plan={{
                          id: plan.id,
                          title: plan.title,
                          targetDepartment: plan.targetDepartment,
                          purpose: plan.purpose,
                          scope: plan.scope,
                          startDate: plan.startDate.toISOString(),
                          endDate: plan.endDate.toISOString(),
                          status: plan.status,
                        }}
                      />
                      <DeleteAuditPlanButton
                        planId={plan.id}
                        title={plan.title}
                      />
                      <LogFindingModal
                        auditPlans={planOptions}
                        paymentCerts={paymentCertOptions}
                        selectedPlanId={plan.id}
                      />
                    </div>
                  </div>

                  {/* Plan Scope & Purpose Summary */}
                  <div className="px-6 py-3 bg-gray-50/40 dark:bg-slate-800/20 border-b border-gray-100 dark:border-slate-800 text-xs text-gray-600 dark:text-gray-400 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <strong className="text-gray-700 dark:text-gray-300">Objective:</strong> {plan.purpose}
                    </div>
                    <div>
                      <strong className="text-gray-700 dark:text-gray-300">Audit Scope:</strong> {plan.scope}
                    </div>
                  </div>

                  {/* Findings Table */}
                  <div className="p-5">
                    <div className="flex justify-between items-center mb-3">
                      <h4 className="text-xs font-bold text-gray-700 dark:text-gray-300 uppercase tracking-wider flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-amber-500" />
                        Exceptions & Subcontract Verifications ({totalPlanFindings})
                      </h4>
                    </div>

                    {plan.findings.length === 0 ? (
                      <div className="p-4 bg-emerald-50/30 dark:bg-emerald-950/10 border border-emerald-100 dark:border-emerald-900/30 rounded-xl text-center text-xs text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>No non-compliance findings reported under this engagement. Operations conform to standards.</span>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-xs text-left divide-y divide-gray-100 dark:divide-slate-800">
                          <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                            <tr>
                              <th className="py-2.5 px-3">Finding Code</th>
                              <th className="py-2.5 px-3">Description & Exception</th>
                              <th className="py-2.5 px-3 text-center">Severity</th>
                              <th className="py-2.5 px-3">Subcontract Payment Link</th>
                              <th className="py-2.5 px-3">Mandatory Corrective Action</th>
                              <th className="py-2.5 px-3 text-center">Status</th>
                              <th className="py-2.5 px-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
                            {plan.findings.map((finding) => (
                              <tr
                                key={finding.id}
                                className={`transition-colors ${
                                  finding.isResolved
                                    ? "bg-emerald-50/20 dark:bg-emerald-950/10"
                                    : "hover:bg-gray-50/80 dark:hover:bg-slate-800/50"
                                }`}
                              >
                                <td className="py-3 px-3 font-mono font-bold text-gray-900 dark:text-white">
                                  {finding.findingCode}
                                </td>

                                <td className="py-3 px-3 max-w-xs">
                                  <p className="font-semibold text-gray-900 dark:text-white">
                                    {finding.description}
                                  </p>
                                </td>

                                <td className="py-3 px-3 text-center">
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                      finding.severity === "CRITICAL"
                                        ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-300"
                                        : finding.severity === "HIGH"
                                        ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300"
                                        : finding.severity === "MEDIUM"
                                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                                        : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                                    }`}
                                  >
                                    {finding.severity}
                                  </span>
                                </td>

                                <td className="py-3 px-3">
                                  {finding.paymentCert ? (
                                    <div className="text-xs">
                                      <Link
                                        href={`/contracts/certificates/${finding.paymentCert.id}`}
                                        className="font-mono font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
                                      >
                                        <span>{finding.paymentCert.certificateNo}</span>
                                        <ExternalLink className="w-3 h-3" />
                                      </Link>
                                      <p className="text-[11px] text-gray-500">
                                        {finding.paymentCert.subContractor.name} &bull; ETB{" "}
                                        {Number(finding.paymentCert.amount).toLocaleString()}
                                      </p>
                                    </div>
                                  ) : (
                                    <span className="text-gray-400 italic">General Operational</span>
                                  )}
                                </td>

                                <td className="py-3 px-3 max-w-xs text-xs text-gray-600 dark:text-gray-400">
                                  {finding.correctiveAction ? (
                                    <p className="italic bg-gray-50 dark:bg-slate-800/50 p-1.5 rounded border border-gray-100 dark:border-slate-800">
                                      &ldquo;{finding.correctiveAction}&rdquo;
                                    </p>
                                  ) : (
                                    <span className="text-amber-600 italic">Awaiting Action Plan</span>
                                  )}
                                </td>

                                <td className="py-3 px-3 text-center">
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                      finding.isResolved
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                        : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300"
                                    }`}
                                  >
                                    {finding.isResolved ? (
                                      <>
                                        <CheckCircle2 className="w-3 h-3 mr-1" />
                                        RESOLVED
                                      </>
                                    ) : (
                                      <>
                                        <Clock className="w-3 h-3 mr-1" />
                                        OPEN
                                      </>
                                    )}
                                  </span>
                                </td>

                                <td className="py-3 px-3 text-right">
                                  <FindingStatusActions
                                    findingId={finding.id}
                                    isResolved={finding.isResolved}
                                    findingCode={finding.findingCode}
                                  />
                                </td>
                              </tr>
                            ))}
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

      {/* Statutory Federal Auditor General (OFAG) & Internal Control Oversight Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 bg-red-50 dark:bg-red-950/50 text-red-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Federal Auditor General (OFAG) & Corporate Internal Control Standards Matrix
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Regulatory compliance framework under Proclamation No. 982/2016 and FIDIC Subcontract Oversight
            </p>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-600 dark:text-gray-400">
          <div className="space-y-2 border-l-2 border-red-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              OFAG Technical & Financial Audits
            </h4>
            <p>
              Proclamation No. 982/2016 empowers internal and external supervisory auditors to verify that public enterprise expenditures, construction measurements, and contract variations conform strictly to engineering specifications and approved budgets.
            </p>
            <p className="text-gray-500">
              Any payment certified without valid site measurement sheets (weighbridge tickets, cube tests) constitutes an auditable irregularity.
            </p>
          </div>

          <div className="space-y-2 border-l-2 border-amber-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              Subcontract Three-Way Verification
            </h4>
            <p>
              Under PPPA guidelines and enterprise internal policy, subcontract payment certificates (IPC-009 standard) require tri-party reconciliation:
            </p>
            <ul className="list-disc pl-4 space-y-1 text-gray-500">
              <li>Site Resident Engineer physical progress confirmation</li>
              <li>Storekeeper verified material deductions (SIV/MDV)</li>
              <li>Finance verified 3% withholding tax & 5% retention deductions</li>
            </ul>
          </div>

          <div className="space-y-2 border-l-2 border-emerald-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              Corrective Action Plan (CAP) Protocol
            </h4>
            <p>
              Critical and High severity audit findings must have formal Corrective Action Plans executed within <strong>14 calendar days</strong> of reporting.
            </p>
            <p className="text-gray-500">
              Unresolved findings are automatically surfaced to the Executive Approvals Inbox and the Board Audit Committee prior to subsequent interim payment disbursements.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
