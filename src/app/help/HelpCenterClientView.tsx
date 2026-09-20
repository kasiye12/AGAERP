"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  Search,
  HelpCircle,
  FileText,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Shield,
  Layers,
  Building2,
  ShoppingCart,
  Users,
  Truck,
  CheckCircle2,
  ArrowRight,
  HardHat,
  Cpu,
  Mail,
  Phone,
  Compass,
  Sparkles,
} from "lucide-react";
import { SOP_ARTICLES, FREQUENT_QUESTIONS, SopArticle } from "./sopData";

export function HelpCenterClientView() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDomain, setSelectedDomain] = useState<string>("ALL");
  const [expandedSopId, setExpandedSopId] = useState<string | null>("sop-civil-001");
  const [openFaqId, setOpenFaqId] = useState<string | null>("faq-1");
  const [activeTab, setActiveTab] = useState<"sops" | "faqs" | "statutory">("sops");

  // Filtered SOPs
  const filteredSops = useMemo(() => {
    return SOP_ARTICLES.filter((sop) => {
      if (selectedDomain !== "ALL" && sop.domain !== selectedDomain) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = sop.title.toLowerCase().includes(q);
        const matchSummary = sop.summary.toLowerCase().includes(q);
        const matchCode = sop.code.toLowerCase().includes(q);
        const matchProc = sop.proclamation.toLowerCase().includes(q);
        const matchSteps = sop.steps.some((s) =>
          s.title.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
        );

        if (!matchTitle && !matchSummary && !matchCode && !matchProc && !matchSteps) {
          return false;
        }
      }
      return true;
    });
  }, [selectedDomain, searchQuery]);

  const toggleSop = (id: string) => {
    setExpandedSopId((prev) => (prev === id ? null : id));
  };

  const toggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  const getDomainBadge = (domain: string) => {
    switch (domain) {
      case "PROJECTS":
        return "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-900";
      case "PROCUREMENT":
        return "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-900";
      case "SUBCONTRACTS":
        return "bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-200 dark:border-purple-900";
      case "HR_PAYROLL":
        return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900";
      case "EQUIPMENT":
        return "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-200 dark:border-indigo-900";
      default:
        return "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700";
    }
  };

  return (
    <div className="space-y-8">
      {/* Hero Header */}
      <div className="bg-gradient-to-br from-blue-900 via-slate-900 to-slate-950 text-white rounded-2xl p-8 shadow-lg border border-slate-800 relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-blue-500/10 via-transparent to-transparent pointer-events-none" />
        
        <div className="max-w-2xl relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-400/30 mb-3">
            <Compass className="w-3.5 h-3.5 text-blue-400" />
            Enterprise Knowledge Base & Standard Operating Procedures
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-white">
            TNT Construction & Trading Help Center
          </h1>
          <p className="mt-2 text-sm text-slate-300 leading-relaxed">
            Operational SOPs, statutory construction compliance guides, and context-sensitive user documentation across all 17 ERP functional modules.
          </p>
        </div>

        {/* Global Search Input */}
        <div className="mt-6 relative max-w-xl z-10">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search SOPs, procedures (e.g. 'POEPA Pension', 'Cube Test', 'IPC-009', 'SRV')..."
            className="w-full pl-10 pr-4 py-3 bg-white/10 hover:bg-white/15 focus:bg-white/20 text-white placeholder-slate-400 rounded-xl border border-white/20 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm transition-all shadow-inner backdrop-blur-sm"
          />
        </div>
      </div>

      {/* 4 Executive Knowledge Base KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Documented SOPs
            </span>
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              {SOP_ARTICLES.length}
            </span>
            <span className="text-xs font-medium text-blue-600 bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 rounded-full border border-blue-200 dark:border-blue-900">
              Step-by-Step
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Workflows with in-app deep link actions
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Functional Modules
            </span>
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              17
            </span>
            <span className="text-xs font-medium text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-900">
              Full Coverage
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Civil engineering, supply chain & finance
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Statutory Directives
            </span>
            <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600">
              <Shield className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              6
            </span>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-900">
              Proclamations
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Labour, Tax, Pension, PPPA, ESA & E-Sign
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-xs transition-all hover:border-slate-300 dark:hover:border-slate-700">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Support Desk
            </span>
            <div className="p-2 rounded-lg bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600">
              <HelpCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="text-3xl font-bold text-slate-900 dark:text-white">
              24/7
            </span>
            <span className="text-xs font-medium text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40 px-2 py-0.5 rounded-full border border-cyan-200 dark:border-cyan-900">
              Active SLA
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            HQ IT Directorate & Site Engineering Support
          </p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab("sops")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "sops"
                ? "border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Standard Operating Procedures (SOPs)
            <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
              {filteredSops.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("faqs")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "faqs"
                ? "border-emerald-600 text-emerald-600 dark:border-emerald-400 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <HelpCircle className="w-4 h-4" />
            Frequently Asked Questions (FAQs)
            <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300">
              {FREQUENT_QUESTIONS.length}
            </span>
          </button>

          <button
            onClick={() => setActiveTab("statutory")}
            className={`pb-4 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
              activeTab === "statutory"
                ? "border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-300"
            }`}
          >
            <Shield className="w-4 h-4" />
            Ethiopian Statutory Construction Framework
          </button>
        </nav>
      </div>

      {/* Tab 1: SOPs Article Directory */}
      {activeTab === "sops" && (
        <div className="space-y-6">
          {/* Domain Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="text-xs font-semibold text-slate-400 shrink-0 mr-1">
              Domain:
            </span>
            {[
              { id: "ALL", label: "All Operational SOPs" },
              { id: "PROJECTS", label: "Projects & CPM" },
              { id: "PROCUREMENT", label: "Procurement & Materials" },
              { id: "SUBCONTRACTS", label: "Subcontractors & IPC" },
              { id: "HR_PAYROLL", label: "HR & Payroll" },
              { id: "EQUIPMENT", label: "Equipment & Fleet" },
              { id: "AUDIT_SECURITY", label: "Audit & Security" },
            ].map((d) => (
              <button
                key={d.id}
                onClick={() => setSelectedDomain(d.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                  selectedDomain === d.id
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>

          {/* SOPs List */}
          <div className="space-y-4">
            {filteredSops.length === 0 ? (
              <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800">
                <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  No matching SOPs found
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Try adjusting your search query or selecting a different domain filter.
                </p>
              </div>
            ) : (
              filteredSops.map((sop) => {
                const isExpanded = expandedSopId === sop.id;
                return (
                  <div
                    key={sop.id}
                    className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all"
                  >
                    {/* SOP Summary Header */}
                    <div
                      onClick={() => toggleSop(sop.id)}
                      className="p-6 cursor-pointer hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                            {sop.code}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${getDomainBadge(
                              sop.domain
                            )}`}
                          >
                            {sop.domain.replace("_", " ")}
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            • {sop.proclamation}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-900 dark:text-white">
                          {sop.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {sop.summary}
                        </p>
                      </div>

                      <div className="shrink-0 p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500">
                        {isExpanded ? (
                          <ChevronUp className="w-5 h-5" />
                        ) : (
                          <ChevronDown className="w-5 h-5" />
                        )}
                      </div>
                    </div>

                    {/* SOP Expanded Details */}
                    {isExpanded && (
                      <div className="px-6 pb-6 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-5 bg-slate-50/40 dark:bg-slate-800/20 animate-in fade-in">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
                            Step-by-Step Execution Procedure:
                          </h4>
                          <div className="space-y-3">
                            {sop.steps.map((step) => (
                              <div
                                key={step.stepNumber}
                                className="flex items-start gap-3.5 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800"
                              >
                                <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                                  {step.stepNumber}
                                </div>
                                <div className="flex-1">
                                  <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                                    {step.title}
                                  </h5>
                                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                                    {step.description}
                                  </p>
                                </div>
                                {step.actionLink && (
                                  <Link
                                    href={step.actionLink}
                                    className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:hover:bg-blue-900/60 transition-colors"
                                  >
                                    {step.actionLabel || "Go to Module"}
                                    <ArrowRight className="w-3.5 h-3.5" />
                                  </Link>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Statutory Compliance Callout */}
                        {sop.regulatoryNotes && sop.regulatoryNotes.length > 0 && (
                          <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-900/40 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
                            <div className="font-bold flex items-center gap-1.5">
                              <Shield className="w-4 h-4 text-amber-600 shrink-0" />
                              Mandatory Statutory Audit Notes:
                            </div>
                            <ul className="list-disc pl-5 space-y-1 text-amber-800 dark:text-amber-300 text-[11px]">
                              {sop.regulatoryNotes.map((note, idx) => (
                                <li key={idx}>{note}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Tab 2: Frequently Asked Questions */}
      {activeTab === "faqs" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Operational Frequently Asked Questions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Common questions on ERP system workflows, payroll taxes, material receipts, and legal citations.
            </p>
          </div>

          <div className="space-y-3">
            {FREQUENT_QUESTIONS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all"
                >
                  <button
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                      <div>
                        <span className="text-xs font-mono text-blue-600 dark:text-blue-400 block mb-0.5">
                          {faq.domain}
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                          {faq.question}
                        </h4>
                      </div>
                    </div>
                    <div className="shrink-0 text-slate-400">
                      {isOpen ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </div>
                  </button>

                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20">
                      <p className="mb-3">{faq.answer}</p>
                      {faq.reference && (
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-mono text-[11px] border border-blue-200 dark:border-blue-900">
                          <Shield className="w-3 h-3 text-blue-500" />
                          <span>Statutory Citation: {faq.reference}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Statutory Framework */}
      {activeTab === "statutory" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600">
                <Shield className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  FDRE Statutory Construction & Commercial Regulatory Architecture
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Comprehensive grounding in Ethiopian laws governing construction engineering, taxation, labour, and IT non-repudiation.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1.5 flex items-center gap-2">
                  <Users className="w-4 h-4 text-blue-600" />
                  Labour Proclamation No. 1156/2019
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Regulates employment contracts, maximum 60-day probation limits (Art. 11), statutory annual leave entitlement starting at 16 base days (Art. 77), and mandatory workplace safety committees.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1.5 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  Tax Proclamation No. 979/2016 & POEPA 1268/2022
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Governs 7-bracket graduated employment income tax (0% to 35%), 2% MoREV withholding tax on commercial contractor invoices, and 18% total POEPA pension contributions (7% employee + 11% employer).
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1.5 flex items-center gap-2">
                  <HardHat className="w-4 h-4 text-amber-600" />
                  ESA & ERA Technical Standards
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Enforces Ethiopian Standards Agency specifications for Portland cement (ES EN 197-1), deformed steel reinforcement (ES 28), aggregates (ES C.D3.201), and ERA road geometry and pavement layer standards.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20">
                <h4 className="font-bold text-sm text-slate-900 dark:text-white mb-1.5 flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-600" />
                  E-Signature Proclamation No. 1072/2018 & Commercial Code Art. 72
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Guarantees judicial admissibility of cryptographic digital signatures, tamper-evident audit logs, and mandates an immutable 10-year retention schedule for all electronic business vouchers.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* IT Support Helpdesk Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 shrink-0 mt-1">
            <HelpCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Need Direct Technical Assistance?
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
              For system bugs, permission elevation, or active directory account unlocks, contact the TNT IT Directorate Helpdesk at Kirkos Sub-City Head Office.
            </p>
            <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-slate-600 dark:text-slate-300 font-mono">
              <span className="flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-blue-600" />
                support@tntconstruction.et
              </span>
              <span>•</span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                +251 11 550 4433 (Ext 402)
              </span>
            </div>
          </div>
        </div>

        <div className="shrink-0 flex items-center gap-3">
          <Link
            href="/settings"
            className="inline-flex items-center px-4 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-lg text-xs font-semibold shadow-xs transition-colors"
          >
            System Diagnostics
            <ChevronDown className="w-3.5 h-3.5 ml-1.5 -rotate-90" />
          </Link>
        </div>
      </div>
    </div>
  );
}
