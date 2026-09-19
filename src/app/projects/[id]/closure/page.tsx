import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ShieldCheck,
  Flag,
  Wrench,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileCheck,
  Building,
  DollarSign,
  Truck,
  FileText,
  ExternalLink,
  ChevronRight,
  HardHat,
  Calendar,
  Layers,
  Sparkles,
} from "lucide-react";
import {
  InitiateClosureModal,
  IssueSubstantialCompletionModal,
  AddSnagModal,
  SnagStatusActions,
  ReleaseRetentionButton,
  FinalAcceptanceModal,
  DemobilizationModal,
} from "./ClosureModals";

export default async function ClosurePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      contracts: {
        orderBy: { signingDate: "desc" },
      },
      qualityInspections: {
        orderBy: { date: "desc" },
      },
      phases: true,
      closure: {
        include: {
          snagItems: {
            orderBy: { itemNo: "asc" },
          },
        },
      },
    },
  });

  if (!project) {
    notFound();
  }

  const closure = project.closure;
  const snagItems = closure?.snagItems || [];
  const activeContract = project.contracts[0] || null;

  // Numerical & Statutory KPI Calculations
  const totalSnags = snagItems.length;
  const verifiedSnags = snagItems.filter((s) => s.status === "VERIFIED").length;
  const rectifiedSnags = snagItems.filter((s) => s.status === "RECTIFIED").length;
  const inProgressSnags = snagItems.filter((s) => s.status === "IN_PROGRESS").length;
  const openSnags = snagItems.filter((s) => s.status === "OPEN").length;
  const unresolvedSnags = openSnags + inProgressSnags;

  const snagClearanceRate =
    totalSnags > 0 ? Math.round((verifiedSnags / totalSnags) * 100) : 100;

  const projectBudget = project.budget ? Number(project.budget) : 0;
  const retentionTotal = closure?.retentionTotalAmount
    ? Number(closure.retentionTotalAmount)
    : Math.round(projectBudget * 0.05);

  const tranche1Amount = retentionTotal * 0.5;
  const tranche2Amount = retentionTotal * 0.5;
  const tranche1Released = closure?.retentionFirstHalf || false;
  const tranche2Released = closure?.retentionSecondHalf || false;

  const totalReleasedRetention =
    (tranche1Released ? tranche1Amount : 0) + (tranche2Released ? tranche2Amount : 0);
  const remainingRetentionHeld = retentionTotal - totalReleasedRetention;

  // Closure status badge config
  const closureStatus = closure?.closureStatus || "DRAFT";
  const isSubstantialIssued = !!closure?.takingOverCertNo;
  const isFinalAccepted = closure?.clientAcceptance || closureStatus === "CLOSED";

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header & Navigation */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-4">
        <div>
          <div className="flex items-center space-x-2 text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">
            <Link href="/projects" className="hover:text-blue-600 dark:hover:text-blue-400">
              Projects
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <Link href={`/projects/${project.id}`} className="hover:text-blue-600 dark:hover:text-blue-400">
              {project.name}
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-gray-800 dark:text-gray-200">Quality & Handover Closure</span>
          </div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-gray-900 dark:text-white tracking-tight">
              Project Handover, Snag List & Contract Closure
            </h1>
            <span
              className={`px-2.5 py-1 text-xs font-black uppercase rounded-full ${
                isFinalAccepted
                  ? "bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300 border border-purple-300 dark:border-purple-700"
                  : isSubstantialIssued
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                  : "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-300 dark:border-blue-700"
              }`}
            >
              {closureStatus.replace(/_/g, " ")}
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Project: <strong className="text-gray-700 dark:text-gray-300">{project.name}</strong> • Client:{" "}
            <span className="text-gray-700 dark:text-gray-300">{activeContract?.clientName || "Public Authority"}</span> • Value:{" "}
            <span className="font-mono text-gray-700 dark:text-gray-300">ETB {projectBudget.toLocaleString()}</span>
          </p>
        </div>

        {/* Global Handover Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <InitiateClosureModal
            projectId={project.id}
            projectBudget={projectBudget}
            existingClosure={
              closure
                ? {
                    retentionTotalAmount: Number(closure.retentionTotalAmount),
                    dlpDurationMonths: closure.dlpDurationMonths,
                    engineerSignOff: closure.engineerSignOff,
                    clientSignOff: closure.clientSignOff,
                    contractorSignOff: closure.contractorSignOff,
                    snagRemarks: closure.snagRemarks,
                    takingOverCertNo: closure.takingOverCertNo,
                    substantialDate: closure.substantialDate ? closure.substantialDate.toISOString() : null,
                    asBuiltDrawingUrl: closure.asBuiltDrawingUrl,
                    demobilizationStatus: closure.demobilizationStatus,
                    retentionFirstHalf: closure.retentionFirstHalf,
                    retentionSecondHalf: closure.retentionSecondHalf,
                    clientAcceptance: closure.clientAcceptance,
                    closureStatus: closure.closureStatus,
                  }
                : null
            }
          />

          <IssueSubstantialCompletionModal
            projectId={project.id}
            existingClosure={
              closure
                ? {
                    retentionTotalAmount: Number(closure.retentionTotalAmount),
                    dlpDurationMonths: closure.dlpDurationMonths,
                    engineerSignOff: closure.engineerSignOff,
                    clientSignOff: closure.clientSignOff,
                    contractorSignOff: closure.contractorSignOff,
                    snagRemarks: closure.snagRemarks,
                    takingOverCertNo: closure.takingOverCertNo,
                    substantialDate: closure.substantialDate ? closure.substantialDate.toISOString() : null,
                    asBuiltDrawingUrl: closure.asBuiltDrawingUrl,
                    demobilizationStatus: closure.demobilizationStatus,
                    retentionFirstHalf: closure.retentionFirstHalf,
                    retentionSecondHalf: closure.retentionSecondHalf,
                    clientAcceptance: closure.clientAcceptance,
                    closureStatus: closure.closureStatus,
                  }
                : null
            }
          />

          {closure && (
            <FinalAcceptanceModal
              closureId={closure.id}
              projectId={project.id}
              unresolvedSnagCount={unresolvedSnags}
              existingClosure={{
                retentionTotalAmount: Number(closure.retentionTotalAmount),
                dlpDurationMonths: closure.dlpDurationMonths,
                engineerSignOff: closure.engineerSignOff,
                clientSignOff: closure.clientSignOff,
                contractorSignOff: closure.contractorSignOff,
                snagRemarks: closure.snagRemarks,
                takingOverCertNo: closure.takingOverCertNo,
                substantialDate: closure.substantialDate ? closure.substantialDate.toISOString() : null,
                asBuiltDrawingUrl: closure.asBuiltDrawingUrl,
                demobilizationStatus: closure.demobilizationStatus,
                retentionFirstHalf: closure.retentionFirstHalf,
                retentionSecondHalf: closure.retentionSecondHalf,
                clientAcceptance: closure.clientAcceptance,
                closureStatus: closure.closureStatus,
              }}
            />
          )}
        </div>
      </div>

      {/* Handover Milestone Stepper Banner */}
      <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-xl p-4 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="flex items-center space-x-3 p-2 rounded-lg bg-gray-50 dark:bg-slate-800/40 border border-gray-200/60 dark:border-slate-800">
            <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shrink-0">
              ✓
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">1. Physical Execution</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">100% Substantial Works Complete</p>
            </div>
          </div>

          <div
            className={`flex items-center space-x-3 p-2 rounded-lg border ${
              isSubstantialIssued
                ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200/60 dark:border-slate-800"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                isSubstantialIssued ? "bg-emerald-600 text-white" : "bg-gray-300 dark:bg-slate-700 text-gray-600 dark:text-gray-300"
              }`}
            >
              2
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">2. Taking-Over (TOC)</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {isSubstantialIssued ? `Cert: ${closure?.takingOverCertNo}` : "FIDIC Clause 10.1 Handover"}
              </p>
            </div>
          </div>

          <div
            className={`flex items-center space-x-3 p-2 rounded-lg border ${
              isSubstantialIssued && !isFinalAccepted
                ? "bg-amber-50/50 dark:bg-amber-950/20 border-amber-300 dark:border-amber-800"
                : isFinalAccepted
                ? "bg-emerald-50/50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200/60 dark:border-slate-800"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                isFinalAccepted
                  ? "bg-emerald-600 text-white"
                  : isSubstantialIssued
                  ? "bg-amber-500 text-white"
                  : "bg-gray-300 dark:bg-slate-700 text-gray-600 dark:text-gray-300"
              }`}
            >
              3
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">3. DLP & Snag Rectification</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {closure?.dlpDurationMonths || 12} Mos Warranty Period ({snagClearanceRate}% Cleared)
              </p>
            </div>
          </div>

          <div
            className={`flex items-center space-x-3 p-2 rounded-lg border ${
              isFinalAccepted
                ? "bg-purple-50/50 dark:bg-purple-950/20 border-purple-300 dark:border-purple-800"
                : "bg-gray-50 dark:bg-slate-800/40 border-gray-200/60 dark:border-slate-800"
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                isFinalAccepted ? "bg-purple-600 text-white" : "bg-gray-300 dark:bg-slate-700 text-gray-600 dark:text-gray-300"
              }`}
            >
              4
            </div>
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">4. Final Acceptance (DLC)</p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                {isFinalAccepted ? "Contract Fully Closed" : "FIDIC Clause 11.9 / 100% Released"}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4 Top Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Lifecycle Stage */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Handover Milestone
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-lg">
              <Flag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl font-black text-gray-900 dark:text-white">
              {isFinalAccepted
                ? "Final Handover Complete"
                : isSubstantialIssued
                ? "Defects Liability (DLP)"
                : "Closure In Progress"}
            </p>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <span>Taking-Over Cert:</span>
              <span className="font-mono font-bold text-gray-900 dark:text-white">
                {closure?.takingOverCertNo || "Not Issued"}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Retention Guarantee Account */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Retention Guarantee (5%)
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl font-black text-gray-900 dark:text-white font-mono">
              ETB {retentionTotal.toLocaleString()}
            </p>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <span>Released / Held:</span>
              <span className="font-mono">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  ETB {totalReleasedRetention.toLocaleString()}
                </span>{" "}
                /{" "}
                <span className="text-gray-700 dark:text-gray-300">
                  ETB {remainingRetentionHeld.toLocaleString()}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Snag List Defect Clearance */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Snag List Clearance
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 rounded-lg">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline justify-between">
              <p className="text-xl font-black text-gray-900 dark:text-white">
                {snagClearanceRate}% Cleared
              </p>
              <span className="text-xs font-bold text-gray-500">
                {verifiedSnags}/{totalSnags} Items
              </span>
            </div>
            {/* Multi-tier progress bar */}
            <div className="w-full bg-gray-100 dark:bg-slate-800 h-2 rounded-full mt-2 overflow-hidden flex">
              <div
                className="bg-emerald-500 h-full transition-all duration-300"
                style={{ width: `${totalSnags > 0 ? (verifiedSnags / totalSnags) * 100 : 100}%` }}
                title="Verified"
              />
              <div
                className="bg-blue-500 h-full transition-all duration-300"
                style={{ width: `${totalSnags > 0 ? (rectifiedSnags / totalSnags) * 100 : 0}%` }}
                title="Rectified (Awaiting Engineer Verification)"
              />
              <div
                className="bg-amber-500 h-full transition-all duration-300"
                style={{ width: `${totalSnags > 0 ? (inProgressSnags / totalSnags) * 100 : 0}%` }}
                title="In Progress"
              />
              <div
                className="bg-rose-500 h-full transition-all duration-300"
                style={{ width: `${totalSnags > 0 ? (openSnags / totalSnags) * 100 : 0}%` }}
                title="Open"
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400 mt-2">
              <span className="text-rose-600 dark:text-rose-400 font-bold">{unresolvedSnags} Pending</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-bold">{verifiedSnags} Verified</span>
            </div>
          </div>
        </div>

        {/* Card 4: Site Demobilization & As-Built */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Site Clearance & As-Built
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-lg">
              <Truck className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <p className="text-xl font-black text-gray-900 dark:text-white">
              {closure?.demobilizationStatus || "PENDING"}
            </p>
            <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mt-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <span>As-Built Archive:</span>
              <span className="font-semibold text-gray-800 dark:text-gray-200 truncate max-w-[120px]">
                {closure?.asBuiltDrawingUrl ? "✅ Archived" : "❌ Pending"}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Section A: Taking-Over Certificate & Substantial Handover Card */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Substantial Completion & Taking-Over Milestone (FIDIC Clause 10.1)
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Formal issuance of the Taking-Over Certificate and handover of works to the Employer
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {closure && (
              <DemobilizationModal
                closureId={closure.id}
                projectId={project.id}
                currentStatus={closure.demobilizationStatus}
                asBuiltUrl={closure.asBuiltDrawingUrl}
              />
            )}
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border border-gray-100 dark:border-slate-800 rounded-xl p-4 bg-gray-50/30 dark:bg-slate-800/30 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                  Taking-Over Certificate
                </span>
                <span
                  className={`px-2 py-0.5 text-xs font-bold rounded ${
                    isSubstantialIssued
                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                      : "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                  }`}
                >
                  {isSubstantialIssued ? "ISSUED" : "AWAITING ISSUANCE"}
                </span>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Certificate Reference Number:</p>
                <p className="text-base font-black text-gray-900 dark:text-white font-mono mt-0.5">
                  {closure?.takingOverCertNo || "Not yet assigned"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Substantial Handover Date:</p>
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-0.5 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  {closure?.substantialDate
                    ? new Date(closure.substantialDate).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })
                    : "Pending Final Inspection"}
                </p>
              </div>
            </div>

            <div className="border border-gray-100 dark:border-slate-800 rounded-xl p-4 bg-gray-50/30 dark:bg-slate-800/30 space-y-3">
              <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                Statutory Signatories & Authority
              </span>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Supervising Engineer / Consultant:</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">
                  {closure?.engineerSignOff || "Pending Engineer Endorsement"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Employer / Client Representative:</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">
                  {closure?.clientSignOff || "Pending Client Acceptance"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Contractor Representative:</p>
                <p className="text-sm font-semibold text-gray-900 dark:text-white mt-0.5">
                  {closure?.contractorSignOff || "TNT Project Director"}
                </p>
              </div>
            </div>

            <div className="border border-gray-100 dark:border-slate-800 rounded-xl p-4 bg-gray-50/30 dark:bg-slate-800/30 space-y-3">
              <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">
                Technical Handover & As-Built Archive
              </span>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">As-Built Engineering Drawings:</p>
                {closure?.asBuiltDrawingUrl ? (
                  <div className="flex items-center gap-1.5 mt-1 text-blue-600 dark:text-blue-400 font-mono text-xs break-all">
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    <span>{closure.asBuiltDrawingUrl}</span>
                  </div>
                ) : (
                  <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                    ⚠️ Not yet archived. Required before Final Acceptance.
                  </p>
                )}
              </div>
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">Defects Liability Duration:</p>
                <p className="text-sm font-bold text-gray-900 dark:text-white mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-500" />
                  {closure?.dlpDurationMonths || 12} Months (365 Days)
                </p>
              </div>
              {closure?.snagRemarks && (
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Handover Remarks:</p>
                  <p className="text-xs italic text-gray-700 dark:text-gray-300 mt-0.5">
                    "{closure.snagRemarks}"
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section B: Retention Guarantee Double-Tranche Disbursement Schedule */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-emerald-600 dark:text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Retention Money Guarantee Tranches (FIDIC Clause 14.9)
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Statutory 5% Contract Retention Guarantee released in two equal 50% tranches
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs text-gray-500 dark:text-gray-400">Total Guarantee Held</p>
            <p className="text-sm font-black text-gray-900 dark:text-white font-mono">
              ETB {retentionTotal.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Tranche 1 */}
          <div
            className={`border rounded-xl p-5 ${
              tranche1Released
                ? "border-emerald-200 bg-emerald-50/30 dark:border-emerald-900 dark:bg-emerald-950/20"
                : "border-gray-200 bg-white dark:border-slate-800 dark:bg-slate-800/30"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-emerald-700 dark:text-emerald-400 tracking-wider">
                Tranche 1: Initial 50% Release
              </span>
              <span
                className={`px-2.5 py-1 text-xs font-black uppercase rounded-full ${
                  tranche1Released
                    ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300"
                    : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                }`}
              >
                {tranche1Released ? "✅ RELEASED TO CONTRACTOR" : "PENDING TAKING-OVER CERT"}
              </span>
            </div>
            <div className="mt-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">Disbursement Value:</p>
              <p className="text-2xl font-black text-gray-900 dark:text-white font-mono mt-1">
                ETB {tranche1Amount.toLocaleString()}
              </p>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-3 leading-relaxed">
              <strong>Trigger:</strong> Issuance of the Taking-Over Certificate (TOC) for the whole of the works.
              Employer must certify payment within 14 days of TOC issuance.
            </p>

            <div className="mt-4 pt-3 border-t border-gray-200/80 dark:border-slate-700 flex justify-end">
              {closure && !tranche1Released && (
                <ReleaseRetentionButton
                  closureId={closure.id}
                  half={1}
                  projectId={project.id}
                  amount={tranche1Amount}
                  disabled={!isSubstantialIssued}
                />
              )}
              {tranche1Released && (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Disbursed via Payment Certificate
                </span>
              )}
            </div>
          </div>

          {/* Tranche 2 */}
          <div
            className={`border rounded-xl p-5 ${
              tranche2Released
                ? "border-purple-200 bg-purple-50/30 dark:border-purple-900 dark:bg-purple-950/20"
                : "border-gray-200 bg-white dark:border-slate-800 dark:bg-slate-800/30"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-black uppercase text-purple-700 dark:text-purple-400 tracking-wider">
                Tranche 2: Final 50% Release
              </span>
              <span
                className={`px-2.5 py-1 text-xs font-black uppercase rounded-full ${
                  tranche2Released
                    ? "bg-purple-100 text-purple-800 dark:bg-purple-900/50 dark:text-purple-300"
                    : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                }`}
              >
                {tranche2Released ? "✅ FINAL RETENTION RELEASED" : "HELD DURING DLP WARRANTY"}
              </span>
            </div>
            <div className="mt-4">
              <p className="text-xs text-gray-500 dark:text-gray-400">Disbursement Value:</p>
              <p className="text-2xl font-black text-gray-900 dark:text-white font-mono mt-1">
                ETB {tranche2Amount.toLocaleString()}
              </p>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400 mt-3 leading-relaxed">
              <strong>Trigger:</strong> Expiration of the Defects Liability Period (DLP) and clearance of all snag items.
              Requires Defects Liability Certificate (DLC) / Final Acceptance.
            </p>

            <div className="mt-4 pt-3 border-t border-gray-200/80 dark:border-slate-700 flex justify-end">
              {closure && !tranche2Released && (
                <ReleaseRetentionButton
                  closureId={closure.id}
                  half={2}
                  projectId={project.id}
                  amount={tranche2Amount}
                  disabled={unresolvedSnags > 0 || !isSubstantialIssued}
                />
              )}
              {tranche2Released && (
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  Fully Reconciled & Disbursed
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Section C: Defects Liability Period (DLP) Punch List & Snag Items Register */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-amber-50 dark:bg-amber-900/30 rounded-lg text-amber-600 dark:text-amber-400">
              <Wrench className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Defects Liability Period (DLP) Punch List & Snag Register
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Track, rectify, and inspect construction defects prior to Final Acceptance Certificate
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {closure ? (
              <AddSnagModal closureId={closure.id} projectId={project.id} />
            ) : (
              <p className="text-xs text-amber-600 dark:text-amber-400 italic">
                Initiate closure above to log snag items
              </p>
            )}
          </div>
        </div>

        {snagItems.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">No Active Snag Items Recorded</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 max-w-sm mx-auto mt-1">
              All inspected structural and architectural elements meet specification, or the punch list has not yet been populated.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-left">
              <thead className="bg-gray-50 dark:bg-slate-950 text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">Item #</th>
                  <th className="px-4 py-3">Trade / Discipline</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Defect Description</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Responsible Subcontractor</th>
                  <th className="px-4 py-3">Target Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                {snagItems.map((snag) => (
                  <tr key={snag.id} className="hover:bg-gray-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3.5 font-mono font-bold text-gray-900 dark:text-white">
                      #{snag.itemNo}
                    </td>

                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-300">
                        {snag.tradeCategory}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 font-medium text-gray-800 dark:text-gray-200">
                      {snag.location}
                    </td>

                    <td className="px-4 py-3.5 max-w-xs">
                      <p className="font-semibold text-gray-900 dark:text-white">{snag.description}</p>
                      {snag.engineerNotes && (
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 italic mt-0.5">
                          Eng: {snag.engineerNotes}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-black uppercase rounded-full ${
                          snag.priority === "CRITICAL"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300 border border-rose-300"
                            : snag.priority === "HIGH"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300 border border-amber-300"
                            : snag.priority === "MEDIUM"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300"
                            : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300"
                        }`}
                      >
                        {snag.priority}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-gray-700 dark:text-gray-300 font-medium">
                      {snag.responsibleParty || "TNT Direct Works"}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-gray-600 dark:text-gray-400">
                      {snag.dueDate ? new Date(snag.dueDate).toLocaleDateString() : "—"}
                    </td>

                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2.5 py-1 text-[11px] font-black uppercase rounded-full inline-flex items-center gap-1 ${
                          snag.status === "VERIFIED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700"
                            : snag.status === "RECTIFIED"
                            ? "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-300 dark:border-blue-700"
                            : snag.status === "IN_PROGRESS"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            : "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
                        }`}
                      >
                        {snag.status === "VERIFIED" && <CheckCircle2 className="w-3 h-3" />}
                        {snag.status}
                      </span>
                    </td>

                    <td className="px-4 py-3.5 text-right">
                      <SnagStatusActions
                        snagId={snag.id}
                        currentStatus={snag.status}
                        projectId={project.id}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Section D: QA/QC Pre-Handover Inspections Ledger */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600 dark:text-blue-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">
                Quality Assurance & Pre-Handover Inspections (PA-QA)
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Material tests, concrete compressive strength, and structural integrity reports
              </p>
            </div>
          </div>
          <Link
            href={`/projects/${project.id}/progress`}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
          >
            <span>Log QA Inspection</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="p-6">
          {project.qualityInspections.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-gray-400 text-center py-4">
              No quality assurance inspections recorded. Log QA tests via Project Progress tracking.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {project.qualityInspections.map((qa) => (
                <div
                  key={qa.id}
                  className="border border-gray-200 dark:border-slate-800 rounded-lg p-4 bg-gray-50/30 dark:bg-slate-800/30"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-xs font-bold uppercase text-gray-900 dark:text-white">
                        {qa.inspectionType.replace(/_/g, " ")}
                      </span>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-0.5">
                        Inspector: <strong>{qa.inspector}</strong> • {new Date(qa.date).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-xs font-bold uppercase rounded ${
                        qa.result === "PASS"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                          : "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300"
                      }`}
                    >
                      {qa.result}
                    </span>
                  </div>
                  {qa.remarks && (
                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-2 bg-white dark:bg-slate-900 p-2 rounded border border-gray-100 dark:border-slate-800 italic">
                      "{qa.remarks}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Section E: FIDIC Red Book (Clauses 10, 11 & 14.9) & PPPA Project Handover Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-950 flex items-center space-x-3">
          <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg text-purple-600 dark:text-purple-400">
            <Building className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-gray-900 dark:text-white">
              FIDIC Red Book (Clauses 10, 11 & 14.9) & PPPA Project Handover Matrix
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Statutory protocols for Substantial Completion, Defect Rectification, and Retention Release
            </p>
          </div>
        </div>

        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-gray-600 dark:text-gray-400">
          <div className="space-y-2 border-l-2 border-emerald-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              FIDIC Red Book Clause 10: Employer's Taking Over
            </h4>
            <p>
              When the Works have been substantially completed and passed the Tests on Completion, the Engineer shall issue the Taking-Over Certificate (TOC) within 28 days of application.
            </p>
            <p className="text-gray-500">
              The Contractor remains entitled to receive 50% of the retention guarantee upon TOC issuance (Clause 14.9 Tranche 1).
            </p>
          </div>

          <div className="space-y-2 border-l-2 border-amber-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              FIDIC Clause 11: Defects Liability Period (DLP)
            </h4>
            <p>
              Standard 12-month (365 days) period from Taking-Over Date. Contractor is obligated to execute all punch list rectification works specified in the snag list.
            </p>
            <p className="text-gray-500">
              If the Contractor fails to remedy any defect within a reasonable time, the Employer may perform the work at the Contractor's cost deducted from retention.
            </p>
          </div>

          <div className="space-y-2 border-l-2 border-purple-500 pl-4">
            <h4 className="font-bold text-gray-900 dark:text-white uppercase text-[11px]">
              Clause 11.9 & PPPA Art. 165: Final Acceptance
            </h4>
            <p>
              Performance Certificate / Defects Liability Certificate (DLC) issued by Engineer within 28 days after DLP expiration and 100% snag clearance.
            </p>
            <p className="text-gray-500">
              Triggers release of the final 50% retention tranche, return of Performance Security CPO, and official closure of the construction contract.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
