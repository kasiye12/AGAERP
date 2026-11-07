"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  Sparkles,
  Search,
  Layers,
  FileCheck2,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  X,
  HelpCircle,
  CheckCircle2,
} from "lucide-react";

interface TourStep {
  title: string;
  amharicTitle: string;
  icon: React.ReactNode;
  description: string;
  points: string[];
  sampleBadge?: string;
}

const TOUR_STEPS: TourStep[] = [
  {
    title: "Instant Sidebar & Module Search",
    amharicTitle: "ፈጣን የሞጁሎችና ፎርሞች ፍለጋ",
    icon: <Search className="w-6 h-6 text-blue-500" />,
    description: "Find any operational form, register, or dashboard in less than a second using standard codes or keywords.",
    points: [
      "Type official form codes like OF-028 (Site Diary), M-19 (SIV), SUB-01 (Subcontracts), or DAB-01 (Disputes).",
      "Search in English or Amharic (e.g. 'ነዳጅ', 'ደመወዝ', 'ግዢ', 'ስምሪት').",
      "Sidebar automatically expands and highlights the matching operational department.",
    ],
    sampleBadge: "Search: 'OF-028' → Site Daily Diary",
  },
  {
    title: "Enterprise Department Hubs",
    amharicTitle: "የስራ ክፍሎች ፈጣን መግቢያ",
    icon: <Layers className="w-6 h-6 text-purple-500" />,
    description: "All 10 corporate divisions are organized into clean, dedicated operational centers to eliminate menu clutter.",
    points: [
      "Projects & Operations: Site Daily Diary, Joint Measurements, Material Requisitions, Instructions.",
      "Contracts & Commercial: Interim IPCs, Variations, Claims (Cl. 20.1), Subcontract Agreements.",
      "Machinery, Fleet & Supply Chain: Heavy Plant master, Fuel bowsers, Store inventory, Condemnation.",
      "Finance, HR & HSE: General ledger, Petty cash, Proclamation 1156/2019 payroll, Safety logs.",
    ],
    sampleBadge: "10 Functional Corporate Divisions",
  },
  {
    title: "Official ISO 9001:2015 Printable Forms",
    amharicTitle: "ይፋዊ የህትመት ፎርሞችና ሰነዶች",
    icon: <FileCheck2 className="w-6 h-6 text-emerald-500" />,
    description: "Every single operational transaction generates a standardized, boardroom-grade printable ISO document.",
    points: [
      "Authentic 3-column bounded header with vector AGA Construction ERP logo emblem.",
      "Standard ISO document codes with cryptographic verification and circular seals.",
      "Multi-copy distribution protocols (Original, Duplicate, Triplicate, Quadruplicate).",
      "Multi-tier sign-off blocks with official circular seals.",
    ],
    sampleBadge: "Form Model SUB-01 • MD-01 • OF-060",
  },
  {
    title: "Universal Cryptographic Verification",
    amharicTitle: "ዓለም አቀፍ የሰነዶች ማረጋገጫ ስርዓት",
    icon: <ShieldCheck className="w-6 h-6 text-cyan-500" />,
    description: "Every official certificate carries a deterministic SHA-256 digital security seal and 2D QR matrix.",
    points: [
      "External auditors, banks, and road authorities can scan the printed QR code with any smartphone.",
      "Direct verification lookup via /verify or /api/verify/document?ref=...",
      "15 distinct document types supported including IPCs, Payment Vouchers, Subcontracts, and Disposal Certificates.",
      "Guarantees document authenticity and eliminates paper forgery in the field.",
    ],
    sampleBadge: "SHA-256 Seal • /verify?ref=...",
  },
  {
    title: "Role-Based Access & Offline Ready",
    amharicTitle: "የተጠቃሚ ሚናዎችና ከመስመር ውጭ ዝግጁነት",
    icon: <Sparkles className="w-6 h-6 text-amber-500" />,
    description: "Personalized operational views for your exact position, backed by PWA offline support.",
    points: [
      "15 canonical enterprise roles ensure site engineers, storekeepers, and accountants see only what they need.",
      "Progressive Web App (PWA) with Service Worker caching allows continuous work on intermittent site connections.",
      "Automated real-time Network Status indicator keeps site teams informed of connectivity status.",
    ],
    sampleBadge: "PWA Offline Mode • 15 RBAC Roles",
  },
];

export function SystemTourModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const step = TOUR_STEPS[currentStep];

  const handleNext = () => {
    if (currentStep < TOUR_STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      setIsOpen(false);
      setCurrentStep(0);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  return (
    <>
      {/* Tour Trigger Button */}
      <button
        onClick={() => {
          setCurrentStep(0);
          setIsOpen(true);
        }}
        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all border border-slate-200 dark:border-slate-800 shadow-2xs hover:border-blue-400 dark:hover:border-blue-600"
        title="Interactive System Orientation & User Guide (የስርዓቱ መመሪያ)"
      >
        <Sparkles className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
        <span className="hidden sm:inline">Tour &amp; Guide</span>
      </button>

      {/* Tour Dialog Modal */}
      {isOpen && mounted && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col my-auto animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-5 bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-purple-600/10 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-white dark:bg-slate-800 shadow-xs border border-slate-200/80 dark:border-slate-700/80">
                  {step.icon}
                </div>
                <div>
                  <span className="text-[10px] font-mono font-bold tracking-wider uppercase text-blue-600 dark:text-blue-400">
                    Step {currentStep + 1} of {TOUR_STEPS.length}
                  </span>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {step.title}
                  </h3>
                  <span className="text-xs text-slate-500 font-medium">
                    {step.amharicTitle}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Close Guide"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-300 font-medium leading-relaxed">
                {step.description}
              </p>

              {step.sampleBadge && (
                <div className="inline-block px-3 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-300 font-mono text-[11px] font-bold">
                  {step.sampleBadge}
                </div>
              )}

              <div className="space-y-2 pt-1">
                {step.points.map((pt, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>

              {/* Progress Indicator Dots */}
              <div className="flex items-center justify-center gap-2 pt-4">
                {TOUR_STEPS.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentStep(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === currentStep
                        ? "w-8 bg-blue-600"
                        : "w-2 bg-slate-300 dark:bg-slate-700 hover:bg-slate-400"
                    }`}
                    title={`Go to step ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Footer Controls */}
            <div className="p-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <button
                onClick={handlePrev}
                disabled={currentStep === 0}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </button>

              <button
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-all"
              >
                <span>{currentStep === TOUR_STEPS.length - 1 ? "Get Started" : "Next Step"}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
