import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  FileSignature,
  ShieldCheck,
  Trophy,
  XCircle,
  Clock,
  Send,
  Building,
  DollarSign,
  Briefcase,
  CheckCircle2,
  Calendar,
  AlertTriangle,
  FileSpreadsheet,
  ArrowLeft,
  BadgeCheck,
} from "lucide-react";
import {
  DraftBidModal,
  EditBidModal,
  QuickStatusButton,
  MilestoneToggle,
} from "./BidModals";

export default async function BidsPage() {
  const bids = await prisma.bidProposal.findMany({
    orderBy: { submissionDate: "asc" },
  });

  // KPI Calculations
  const totalBids = bids.length;
  const inPrep = bids.filter((b) => b.status === "PREPARATION").length;
  const submitted = bids.filter((b) => b.status === "SUBMITTED").length;
  const won = bids.filter((b) => b.status === "WON").length;
  const lost = bids.filter((b) => b.status === "LOST").length;

  const totalBOQ = bids.reduce((sum, b) => sum + (b.boqAmount ? Number(b.boqAmount) : 0), 0);
  const securedGuarantees = bids.filter((b) => b.bankGuarantee).length;
  const winRate = totalBids > 0 ? ((won / (won + lost || 1)) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <Link
            href="/contracts"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Contracts Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              CA-BP • Tender & Bid Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Bid Preparation, Tenders & Securities
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Commercial tender estimation, two-envelope technical qualification, CPO bid bonds, and contract awards.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <DraftBidModal />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Tenders Pipeline</span>
            <Briefcase className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {totalBids} <span className="text-xs font-normal text-gray-500">Tenders</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Prep: <strong className="text-amber-600">{inPrep}</strong></span>
            <span>Submitted: <strong className="text-blue-600">{submitted}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Total BOQ Value</span>
            <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {(totalBOQ / 1_000_000).toFixed(2)}M <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Cumulative BOQ: <strong>{totalBOQ.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Win Rate & Awards</span>
            <Trophy className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-500">
            {won} Won <span className="text-xs font-normal text-gray-500">({winRate.toFixed(0)}% Win)</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Lost: <strong className="text-rose-600">{lost}</strong></span>
            <span>Decided: <strong>{won + lost}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Secured Bid Bonds (CPO)</span>
            <ShieldCheck className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {securedGuarantees} / {totalBids}
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Compliance: <strong>{totalBids > 0 ? Math.round((securedGuarantees / totalBids) * 100) : 0}%</strong></span>
            <span>Unconditional Bank Guarantees</span>
          </div>
        </div>
      </div>

      {/* Main Tenders Register */}
      <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Active Tenders & Procurement Proposals Schedule
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Click on compliance icons to toggle Bank Guarantee, Technical Pass, or Site Visit status
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Bank Guarantee
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <FileSignature className="w-3.5 h-3.5 text-emerald-600" /> Technical Pass (≥70%)
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Site Visit
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Tender Project & Code</th>
                <th className="py-3 px-4">Client / Employer</th>
                <th className="py-3 px-4">Submission Date</th>
                <th className="py-3 px-4 text-right">BOQ Financial Offer</th>
                <th className="py-3 px-4 text-center">Milestones</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Workflow Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {bids.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                    No active tenders on record. Click &ldquo;Draft New Bid&rdquo; to begin a procurement proposal.
                  </td>
                </tr>
              ) : (
                bids.map((bid) => {
                  const deadline = new Date(bid.submissionDate);
                  const isUpcoming = deadline > new Date();
                  const daysDiff = Math.ceil((deadline.getTime() - Date.now()) / (1000 * 3600 * 24));

                  return (
                    <tr key={bid.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-gray-900 dark:text-white text-sm max-w-sm">
                          {bid.projectName}
                        </div>
                        <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400 mt-0.5 font-medium">
                          {bid.bidCode}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 font-medium text-gray-900 dark:text-white">
                          <Building className="w-3.5 h-3.5 text-gray-400" />
                          <span>{bid.clientName}</span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900 dark:text-white flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-gray-400" />
                          <span>{deadline.toLocaleDateString()}</span>
                        </div>
                        <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                          {bid.status === "WON" || bid.status === "LOST" ? (
                            "Tender Closed"
                          ) : isUpcoming ? (
                            <span className="text-amber-600 dark:text-amber-400 font-semibold">
                              {daysDiff} days remaining
                            </span>
                          ) : (
                            <span className="text-rose-600 dark:text-rose-400 font-semibold">
                              Deadline elapsed
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {bid.boqAmount ? (
                          <div>
                            <span className="font-bold font-mono text-gray-900 dark:text-white text-sm">
                              {Number(bid.boqAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </span>
                            <span className="text-[10px] text-gray-500 ml-1">ETB</span>
                          </div>
                        ) : (
                          <span className="text-gray-400 italic">BOQ Under Prep</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-2">
                          <MilestoneToggle
                            bidId={bid.id}
                            field="bankGuarantee"
                            value={bid.bankGuarantee}
                            label="Bank Guarantee (CPO)"
                          />
                          <MilestoneToggle
                            bidId={bid.id}
                            field="technicalPass"
                            value={bid.technicalPass}
                            label="Technical Pass (≥70%)"
                          />
                          <MilestoneToggle
                            bidId={bid.id}
                            field="siteVisitDone"
                            value={bid.siteVisitDone}
                            label="Mandatory Site Visit"
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        {bid.status === "WON" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 tracking-wider">
                            <Trophy className="w-3 h-3" /> WON
                          </span>
                        )}
                        {bid.status === "LOST" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800 tracking-wider">
                            <XCircle className="w-3 h-3" /> LOST
                          </span>
                        )}
                        {bid.status === "SUBMITTED" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800 tracking-wider">
                            <Send className="w-3 h-3" /> SUBMITTED
                          </span>
                        )}
                        {bid.status === "PREPARATION" && (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800 tracking-wider">
                            <Clock className="w-3 h-3" /> PREPARATION
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-2">
                          <QuickStatusButton bidId={bid.id} currentStatus={bid.status} />
                          <EditBidModal bid={bid} />
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Statutory Guidelines & PPPA / FIDIC Reference Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Public Procurement and Property Authority (PPPA) & FIDIC Tender Standards
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-600" /> Bid Security & CPO Guarantees
            </div>
            <p className="text-[11px] leading-relaxed">
              Pursuant to PPPA Directive No. 433/2021, Bid Security must be submitted as an unconditional bank guarantee or CPO issued by an Ethiopian licensed commercial bank, valued between 0.5% - 2% of the estimated contract sum, valid for 90-120 days.
            </p>
            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              Regulatory Ref: PPPA-DIR-SEC-019
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <FileSignature className="w-4 h-4 text-blue-600" /> Two-Envelope Technical Threshold
            </div>
            <p className="text-[11px] leading-relaxed">
              Technical envelopes are evaluated independently before financial offers are unsealed. Bidders must score at least 70% in contractor experience, heavy machinery availability, key personnel CVs, and ISO quality plans to qualify for BOQ opening.
            </p>
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              Evaluation Rule: PPPA-QUAL-MIN-70
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Trophy className="w-4 h-4 text-emerald-600" /> Contract Award & Performance Bond
            </div>
            <p className="text-[11px] leading-relaxed">
              Upon issuance of the Letter of Acceptance, the successful contractor is required to furnish an unconditional Performance Bond equal to 10% of the total accepted contract amount within 15 calendar days prior to contract signing.
            </p>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Contract Standard: FIDIC Red Book Clause 4.2
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
