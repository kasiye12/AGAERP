"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import {
  FileText,
  Printer,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  Building2,
  Users,
  Eye,
  Save,
  Trash2,
  Edit,
  Share2,
  Sparkles,
  Award,
  ShieldCheck,
  ChevronRight,
  ArrowLeft,
  Settings,
} from "lucide-react";
import { CompanyLetterhead, LetterheadSettings } from "@/components/common/CompanyLetterhead";
import { createOfficialLetter, deleteOfficialLetter } from "./actions";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  TNT_LETTER_TEMPLATES,
  getDefaultEthiopianDate,
  type LetterTemplate,
} from "@/lib/hrLetterTemplates";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { SearchableSelect } from "@/components/common/SearchableSelect";

export interface SerializedEmployee {
  id: string;
  employeeCode: string;
  firstName: string;
  lastName: string;
  nameAmharic: string | null;
  department: string;
  departmentAmharic: string | null;
  position: string;
  positionAmharic: string | null;
  basicSalary: number;
  hireDate: string;
  status: string;
  projectName?: string | null;
  location?: string | null;
  employmentType?: string | null;
  isPensionExempt?: boolean;
  pensionExemptReason?: string | null;
  hasOtherCompanyPension?: boolean;
  previousExitDate?: string | null;
  previousExitDateEth?: string | null;
  previousPosition?: string | null;
  previousServiceYears?: number | null;
}

export interface SerializedOfficialLetter {
  id: string;
  referenceNo: string;
  date: string;
  dateEt: string | null;
  employeeId: string | null;
  employeeName: string;
  employeeCode: string | null;
  recipientName: string;
  recipientAddress: string | null;
  letterType: string;
  subject: string;
  bodyText: string;
  signatoryName: string;
  signatoryTitle: string;
  ccRecipients: string[];
  status: string;
  createdAt: string;
}

export interface OfficialLettersClientViewProps {
  initialLetters: SerializedOfficialLetter[];
  employees: SerializedEmployee[];
  settings: LetterheadSettings;
  departments?: string[];
  positions?: string[];
  preselectedEmployeeId?: string | null;
  preselectedTemplateId?: string | null;
  prefilledRecipientName?: string | null;
  prefilledPosition?: string | null;
  prefilledDepartment?: string | null;
}

const TEMPLATES: LetterTemplate[] = TNT_LETTER_TEMPLATES;

export function OfficialLettersClientView({
  initialLetters,
  employees,
  settings,
  departments = [],
  positions = [],
  preselectedEmployeeId,
  preselectedTemplateId,
  prefilledRecipientName,
  prefilledPosition,
  prefilledDepartment,
}: OfficialLettersClientViewProps) {
  const [letters, setLetters] = useState<SerializedOfficialLetter[]>(initialLetters);
  const shouldOpenCreate = Boolean(preselectedEmployeeId || preselectedTemplateId || prefilledRecipientName);
  const [viewMode, setViewMode] = useState<"register" | "create" | "preview">(
    shouldOpenCreate ? "create" : "register"
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");

  // Selected letter for preview
  const [selectedLetter, setSelectedLetter] = useState<SerializedOfficialLetter | null>(
    initialLetters[0] || null
  );

  // Form State for Letter Generator
  const defaultEmp =
    employees.find((e) => e.id === preselectedEmployeeId) || employees[0];
  const [selectedEmpId, setSelectedEmpId] = useState<string>(
    preselectedEmployeeId || (prefilledRecipientName ? "" : defaultEmp?.id || "")
  );

  const initialTmplId = preselectedTemplateId || "REHIRE";
  const initialTmpl = TEMPLATES.find((t) => t.id === initialTmplId) || TEMPLATES[0];

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTmplId);
  const [customRefNo, setCustomRefNo] = useState<string>(
    `OF/TNT/HR/2018/${Math.floor(1000 + Math.random() * 9000)}`
  );
  const [dateEt, setDateEt] = useState<string>(() => getDefaultEthiopianDate());

  // Compensation & TNT Parameter Helper State
  const [selectedPosition, setSelectedPosition] = useState<string>(
    prefilledPosition || defaultEmp?.position || ""
  );
  const [selectedDepartment, setSelectedDepartment] = useState<string>(
    prefilledDepartment || defaultEmp?.department || ""
  );
  const [prevExitDateIso, setPrevExitDateIso] = useState<string>(
    defaultEmp?.previousExitDate || ""
  );
  const [transportAllowance, setTransportAllowance] = useState<string>("1376");
  const [perDiemDailyRate, setPerDiemDailyRate] = useState<string>("0");
  const [perDiemDays, setPerDiemDays] = useState<string>("0");
  const [incrementAmount, setIncrementAmount] = useState<string>("3500");
  const [unusedLeaveDays, setUnusedLeaveDays] = useState<string>("0");
  const [actingRoleInput, setActingRoleInput] = useState<string>("");
  const [isVoluntaryResignation, setIsVoluntaryResignation] = useState<boolean>(false);

  const departmentOptions = useMemo(
    () =>
      Array.from(
        new Set([...departments, ...employees.map((e) => e.department).filter(Boolean)])
      ).sort((a, b) => a.localeCompare(b)),
    [departments, employees]
  );

  const positionOptions = useMemo(
    () =>
      Array.from(
        new Set([...positions, ...employees.map((e) => e.position).filter(Boolean)])
      ).sort((a, b) => a.localeCompare(b)),
    [positions, employees]
  );

  const initialRecipient =
    prefilledRecipientName ||
    (defaultEmp
      ? defaultEmp.nameAmharic || `${defaultEmp.firstName} ${defaultEmp.lastName}`
      : "");
  const [recipientName, setRecipientName] = useState<string>(initialRecipient);
  const [recipientAddress, setRecipientAddress] = useState<string>("አዲስ አበባ");
  const [subject, setSubject] = useState<string>(initialTmpl.subject);

  const getInitialBody = () => {
    if (prefilledRecipientName && !selectedEmpId) {
      const syntheticEmp: SerializedEmployee = {
        id: "",
        employeeCode: "",
        firstName: prefilledRecipientName,
        lastName: "",
        nameAmharic: prefilledRecipientName,
        department: prefilledDepartment || "የስራ መምሪያ",
        departmentAmharic: prefilledDepartment || null,
        position: prefilledPosition || "የስራ መደብ",
        positionAmharic: prefilledPosition || null,
        basicSalary: 0,
        hireDate: new Date().toISOString(),
        status: "ACTIVE",
      };
      return initialTmpl.generateBody(syntheticEmp, {
        dateEt,
        departmentName: prefilledDepartment || undefined,
      });
    }
    return defaultEmp
      ? initialTmpl.generateBody(defaultEmp, {
          dateEt,
          departmentName: defaultEmp.department,
          previousPosition: defaultEmp.previousPosition || defaultEmp.positionAmharic || defaultEmp.position,
          previousTerminationDateEt: defaultEmp.previousExitDateEth
            ? `ከ${defaultEmp.previousExitDateEth}`
            : undefined,
        })
      : "";
  };

  const [bodyText, setBodyText] = useState<string>(getInitialBody());
  const [signatoryName, setSignatoryName] = useState<string>(
    settings.hrSignatoryName || "አቶ አበበ ከበደ"
  );
  const [signatoryTitle, setSignatoryTitle] = useState<string>(
    settings.hrSignatoryTitle || "የሰው ኃይል አስተዳደርና ልማት መምሪያ ኃላፊ"
  );
  const [ccs, setCcs] = useState<string[]>(initialTmpl.defaultCcs);
  const [newCcInput, setNewCcInput] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Helper for generating body with fallback for non-employee recipient
  const getTemplateOptions = (overrides?: {
    position?: string;
    department?: string;
    prevExitIso?: string;
  }) => {
    const exitIso = overrides?.prevExitIso !== undefined ? overrides.prevExitIso : prevExitDateIso;
    let prevTermEt: string | undefined;
    if (exitIso) {
      try {
        prevTermEt = `ከ${formatEthiopianDate(new Date(exitIso))}`;
      } catch {
        prevTermEt = exitIso;
      }
    }
    const targetDept = overrides?.department !== undefined ? overrides.department : selectedDepartment;
    return {
      dateEt,
      departmentName: targetDept || undefined,
      previousTerminationDateEt: prevTermEt,
      transportAllowance: Number(transportAllowance) || 0,
      perDiemDailyRate: Number(perDiemDailyRate) || 0,
      perDiemDays: Number(perDiemDays) || 0,
      incrementAmount: Number(incrementAmount) || 0,
      unusedLeaveDays: Number(unusedLeaveDays) || 0,
      actingRole: actingRoleInput || undefined,
      isVoluntaryResignation,
    };
  };

  const buildEmployeeContext = (
    emp: SerializedEmployee,
    overrides?: { position?: string; department?: string; prevExitIso?: string }
  ): SerializedEmployee => {
    const targetPos = overrides?.position !== undefined ? overrides.position : selectedPosition;
    const targetDept = overrides?.department !== undefined ? overrides.department : selectedDepartment;
    return {
      ...emp,
      position: targetPos || emp.position,
      positionAmharic: targetPos && targetPos !== emp.position ? null : emp.positionAmharic,
      department: targetDept || emp.department,
      departmentAmharic: targetDept && targetDept !== emp.department ? null : emp.departmentAmharic,
      previousPosition: emp.previousPosition || emp.positionAmharic || emp.position,
    };
  };

  const generateBodyWithFallback = (
    tmpl: LetterTemplate,
    empId: string,
    customName: string,
    overrides?: { position?: string; department?: string; prevExitIso?: string }
  ) => {
    const emp = employees.find((e) => e.id === empId);
    const opts = getTemplateOptions(overrides);
    if (emp) {
      return tmpl.generateBody(buildEmployeeContext(emp, overrides), opts);
    }
    const syntheticEmp: SerializedEmployee = {
      id: "",
      employeeCode: "",
      firstName: customName || "ሠራተኛ",
      lastName: "",
      nameAmharic: customName || "ሠራተኛ",
      department: (overrides?.department ?? selectedDepartment) || prefilledDepartment || "የስራ መምሪያ",
      departmentAmharic: null,
      position: (overrides?.position ?? selectedPosition) || prefilledPosition || "የስራ መደብ",
      positionAmharic: null,
      basicSalary: 0,
      hireDate: new Date().toISOString(),
      status: "ACTIVE",
    };
    return tmpl.generateBody(syntheticEmp, opts);
  };

  // Handle Employee Change
  const handleEmployeeChange = (empId: string) => {
    setSelectedEmpId(empId);
    const tmpl = TEMPLATES.find((t) => t.id === selectedTemplateId) || TEMPLATES[0];

    if (!empId) {
      if (prefilledRecipientName) {
        setRecipientName(prefilledRecipientName);
        setBodyText(generateBodyWithFallback(tmpl, "", prefilledRecipientName));
      }
      return;
    }

    const emp = employees.find((e) => e.id === empId);
    if (!emp) return;

    const amharicName = emp.nameAmharic || `${emp.firstName} ${emp.lastName}`;
    setRecipientName(amharicName);
    setSelectedPosition(emp.position);
    setSelectedDepartment(emp.department);
    const autoExit = emp.previousExitDate || "";
    setPrevExitDateIso(autoExit);
    setBodyText(
      generateBodyWithFallback(tmpl, emp.id, amharicName, {
        position: emp.position,
        department: emp.department,
        prevExitIso: autoExit,
      })
    );
  };

  // Handle Template Change
  const handleTemplateChange = (tmplId: string) => {
    setSelectedTemplateId(tmplId);
    const tmpl = TEMPLATES.find((t) => t.id === tmplId) || TEMPLATES[0];
    setSubject(tmpl.subject);
    setCcs(tmpl.defaultCcs);
    setBodyText(generateBodyWithFallback(tmpl, selectedEmpId, recipientName));
  };

  const handleRegenerateWithCalc = (overrides?: {
    position?: string;
    department?: string;
    prevExitIso?: string;
  }) => {
    const tmpl = TEMPLATES.find((t) => t.id === selectedTemplateId) || TEMPLATES[0];
    setBodyText(generateBodyWithFallback(tmpl, selectedEmpId, recipientName, overrides));
  };

  // Add CC
  const handleAddCc = () => {
    if (newCcInput.trim() && !ccs.includes(newCcInput.trim())) {
      setCcs([...ccs, newCcInput.trim()]);
      setNewCcInput("");
    }
  };

  // Remove CC
  const handleRemoveCc = (index: number) => {
    setCcs(ccs.filter((_, i) => i !== index));
  };

  // Save Official Letter
  const handleSaveLetter = async () => {
    setIsSubmitting(true);
    try {
      const res = await createOfficialLetter({
        referenceNo: customRefNo,
        employeeId: selectedEmpId || null,
        recipientName,
        recipientAddress,
        letterType: selectedTemplateId,
        subject,
        bodyText,
        signatoryName,
        signatoryTitle,
        ccRecipients: ccs,
        dateEt,
        status: "ISSUED",
      });

      if (res.success && res.letterId) {
        const emp = employees.find((e) => e.id === selectedEmpId);
        const newLetterRecord: SerializedOfficialLetter = {
          id: res.letterId,
          referenceNo: customRefNo,
          date: new Date().toISOString(),
          dateEt,
          employeeId: selectedEmpId || null,
          employeeName: recipientName,
          employeeCode: emp?.employeeCode || null,
          recipientName,
          recipientAddress,
          letterType: selectedTemplateId,
          subject,
          bodyText,
          signatoryName,
          signatoryTitle,
          ccRecipients: ccs,
          status: "ISSUED",
          createdAt: new Date().toISOString(),
        };

        setLetters([newLetterRecord, ...letters]);
        setSelectedLetter(newLetterRecord);
        setViewMode("preview");
      } else {
        alert(res.error || "Failed to save letter.");
      }
    } catch (err: any) {
      alert(err?.message || "Error saving letter.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Delete Letter
  const handleDeleteLetter = async (id: string) => {
    if (!confirm("Are you sure you want to delete this official letter record?"))
      return;
    const res = await deleteOfficialLetter(id);
    if (res.success) {
      setLetters(letters.filter((l) => l.id !== id));
      if (selectedLetter?.id === id) {
        setSelectedLetter(letters.find((l) => l.id !== id) || null);
      }
    }
  };

  // Filtered Letters for Register
  const filteredLetters = useMemo(() => {
    return letters.filter((l) => {
      if (typeFilter !== "ALL" && l.letterType !== typeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchRef = l.referenceNo.toLowerCase().includes(q);
        const matchRecip = l.recipientName.toLowerCase().includes(q);
        const matchSub = l.subject.toLowerCase().includes(q);
        return matchRef || matchRecip || matchSub;
      }
      return true;
    });
  }, [letters, typeFilter, searchQuery]);

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header Banner - Hidden in Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 dark:border-slate-800 pb-5 print:hidden">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider mb-1">
            <Building2 className="w-3.5 h-3.5" />
            Human Capital & Legal Documentation Division
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white flex items-center gap-2.5">
            Official HR Letters & Amharic Communication Hub
            <span className="text-xs font-medium bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 px-2.5 py-0.5 rounded-full border border-blue-300 dark:border-blue-800">
              የስራ ደብዳቤዎች
            </span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-gray-500 dark:text-gray-400">
            Official company letterhead correspondence, contract extensions, work experience certifications, and statutory labor notices.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {viewMode !== "register" && (
            <button
              onClick={() => setViewMode("register")}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg hover:bg-gray-50 dark:hover:bg-slate-800 transition"
            >
              <ArrowLeft className="w-4 h-4" />
              Letters Register
            </button>
          )}

          {viewMode === "preview" && (
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition"
            >
              <Printer className="w-4 h-4" />
              Print Official Letter
            </button>
          )}

          {viewMode === "register" && (
            <button
              onClick={() => setViewMode("create")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition"
            >
              <Plus className="w-4 h-4" />
              Generate Official Letter (አዲስ ደብዳቤ)
            </button>
          )}
        </div>
      </div>

      {/* Mode 1: Register of Issued Official Letters */}
      {viewMode === "register" && (
        <div className="space-y-6 print:hidden">
          {/* Executive Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400">Total Letters Issued</span>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {letters.length}
                </p>
                <span className="text-[11px] text-emerald-600 font-medium">100% Archival Intact</span>
              </div>
              <div className="p-3 bg-blue-50 dark:bg-blue-950 text-blue-600 rounded-xl">
                <FileText className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400">Contract Extensions</span>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {letters.filter((l) => l.letterType === "CONTRACT_EXTENSION").length}
                </p>
                <span className="text-[11px] text-blue-600 font-medium">የኮንትራት ማራዘሚያ</span>
              </div>
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950 text-emerald-600 rounded-xl">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400">Experience Certificates</span>
                <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">
                  {letters.filter((l) => l.letterType === "EXPERIENCE").length}
                </p>
                <span className="text-[11px] text-purple-600 font-medium">የስራ ልምድ ማስረጃ</span>
              </div>
              <div className="p-3 bg-purple-50 dark:bg-purple-950 text-purple-600 rounded-xl">
                <Award className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 dark:text-gray-400">Company Letterhead</span>
                <p className="text-sm font-bold text-gray-900 dark:text-white mt-1 truncate">
                  {settings.companyNameEn || "General Contractor Enterprise"}
                </p>
                <span className="text-[11px] text-amber-600 font-medium">ISO 9001:2015 / IQNet</span>
              </div>
              <div className="p-3 bg-amber-50 dark:bg-amber-950 text-amber-600 rounded-xl">
                <ShieldCheck className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by Ref No, recipient, or subject..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-72">
              <SearchableSelect
                size="sm"
                allowCustom={false}
                clearable={false}
                value={typeFilter}
                onChange={(val) => setTypeFilter(val || "ALL")}
                placeholder={`All TNT Letter Types (${TEMPLATES.length})`}
                searchPlaceholder="Search letter template..."
                options={[
                  { value: "ALL", label: `All TNT Letter Types (${TEMPLATES.length})` },
                  ...TEMPLATES.map((t) => ({
                    value: t.id,
                    label: t.nameAm,
                    subLabel: t.nameEn,
                    badge: t.category,
                    badgeColor: "blue" as const,
                  })),
                ]}
              />
            </div>
          </div>

          {/* Letters Master Table */}
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-sm border border-gray-200 dark:border-slate-800 overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
              <thead className="bg-gray-50 dark:bg-slate-950 font-semibold text-gray-700 dark:text-gray-300">
                <tr>
                  <th className="py-3 px-4 text-left">Ref Number (ቁጥር)</th>
                  <th className="py-3 px-4 text-left">Recipient (ለተቀባዩ)</th>
                  <th className="py-3 px-4 text-left">Subject (ጉዳዩ)</th>
                  <th className="py-3 px-3 text-left">Date (ቀን)</th>
                  <th className="py-3 px-3 text-left">Signatory (ፈራሚ)</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredLetters.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-400">
                      No official company letters found. Click &apos;Generate Official Letter&apos; to create one.
                    </td>
                  </tr>
                ) : (
                  filteredLetters.map((l) => (
                    <tr
                      key={l.id}
                      className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition cursor-pointer"
                      onClick={() => {
                        setSelectedLetter(l);
                        setViewMode("preview");
                      }}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                        {l.referenceNo}
                      </td>
                      <td className="py-3 px-4 font-medium text-gray-900 dark:text-white">
                        {l.recipientName}
                        {l.employeeCode && (
                          <span className="text-[10px] text-gray-400 ml-1">
                            ({l.employeeCode})
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 max-w-xs truncate text-gray-700 dark:text-gray-300">
                        {l.subject}
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500 dark:text-gray-400">
                        {l.dateEt || formatDeterministicDate(l.date)}
                      </td>
                      <td className="py-3 px-3 text-gray-600 dark:text-gray-400">
                        {l.signatoryName}
                      </td>
                      <td
                        className="py-3 px-4 text-right space-x-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => {
                            setSelectedLetter(l);
                            setViewMode("preview");
                          }}
                          className="px-2.5 py-1 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded hover:bg-blue-100 font-semibold"
                        >
                          View / Print
                        </button>
                        <button
                          onClick={() => handleDeleteLetter(l.id)}
                          className="p-1 text-red-500 hover:text-red-700 rounded hover:bg-red-50 dark:hover:bg-red-950/40"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mode 2: Interactive Letter Generator & Live Letterhead Preview */}
      {viewMode === "create" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 print:hidden">
          {/* Left Column: Form & Configuration (5 cols) */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-slate-800">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                Letter Composition Parameters
              </h3>
              <span className="text-[11px] font-semibold text-blue-600">
                Amharic &amp; English
              </span>
            </div>

            {/* Template Selector */}
            <div>
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                Letter Template (የደብዳቤው ዓይነት)
              </label>
              <SearchableSelect
                size="sm"
                allowCustom={false}
                clearable={false}
                value={selectedTemplateId}
                onChange={(val) => handleTemplateChange(val)}
                placeholder="Select letter template..."
                searchPlaceholder="Search template (Rehire, Warning, Experience...)..."
                options={TEMPLATES.map((t) => ({
                  value: t.id,
                  label: t.nameAm,
                  subLabel: t.nameEn,
                  badge: t.category,
                  badgeColor: "blue" as const,
                }))}
              />
            </div>

            {/* Employee Selector */}
            <div>
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                Select Employee (ሠራተኛውን ይምረጡ)
              </label>
              <SearchableSelect
                size="sm"
                allowCustom={false}
                value={selectedEmpId}
                onChange={(val) => handleEmployeeChange(val)}
                placeholder="-- Non-Employee / Candidate / Manual Recipient --"
                searchPlaceholder="Search employee code, Amharic/English name, role..."
                options={employees.map((emp) => ({
                  value: emp.id,
                  label: `${emp.employeeCode} - ${emp.nameAmharic || `${emp.firstName} ${emp.lastName}`}`,
                  subLabel: `${emp.position} • ${emp.department}`,
                  badge: emp.status,
                  badgeColor: emp.status === "ACTIVE" ? ("emerald" as const) : ("amber" as const),
                }))}
              />
            </div>

            {/* Reference Number & Ethiopian Date */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Ref. No. (ቁጥር)
                </label>
                <input
                  type="text"
                  value={customRefNo}
                  onChange={(e) => setCustomRefNo(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Ethiopian Date (ቀን)
                </label>
                <input
                  type="text"
                  value={dateEt}
                  onChange={(e) => setDateEt(e.target.value)}
                  placeholder="e.g. ነሐሴ 1 ቀን 2018 ዓ.ም"
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {/* Addressee & Address */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Addressee (ለተቀባዩ)
                </label>
                <input
                  type="text"
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-bold"
                />
              </div>
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Location (ቦታ / ከተማ)
                </label>
                <input
                  type="text"
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {/* Subject */}
            <div>
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                Subject Line (ጉዳዩ)
              </label>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white font-semibold"
              />
            </div>

            {/* Selectable Target Position, Department & Auto Previous Exit Date */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Position (የስራ መደብ)
                </label>
                <SearchableSelect
                  size="sm"
                  allowCustom={true}
                  value={selectedPosition}
                  onChange={(val) => {
                    setSelectedPosition(val);
                    handleRegenerateWithCalc({ position: val });
                  }}
                  placeholder="-- Select Position --"
                  searchPlaceholder="Search position..."
                  options={positionOptions.map((pos) => ({ value: pos, label: pos }))}
                />
              </div>
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Department (መምሪያ)
                </label>
                <SearchableSelect
                  size="sm"
                  allowCustom={true}
                  value={selectedDepartment}
                  onChange={(val) => {
                    setSelectedDepartment(val);
                    handleRegenerateWithCalc({ department: val });
                  }}
                  placeholder="-- Select Department --"
                  searchPlaceholder="Search department..."
                  options={departmentOptions.map((dept) => ({ value: dept, label: dept }))}
                />
              </div>
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Prev. Exit Date (Auto)
                </label>
                <input
                  type="date"
                  value={prevExitDateIso}
                  onChange={(e) => {
                    setPrevExitDateIso(e.target.value);
                    handleRegenerateWithCalc({ prevExitIso: e.target.value });
                  }}
                  className="w-full px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-indigo-50/40 dark:bg-slate-800 text-gray-900 dark:text-white text-[11px]"
                />
              </div>
            </div>

            {/* TNT Compensation & Parameter Helper */}
            {["REHIRE", "PROBATION_EMPLOYMENT", "SALARY_ADJUSTMENT", "PROMOTION", "TRANSFER", "TERMINATION", "DELEGATION", "TO_WHOM_ENGLISH"].includes(selectedTemplateId) && (
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[11px] text-slate-700 dark:text-slate-200">
                    TNT Payroll / Letter Parameter Helper
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRegenerateWithCalc()}
                    className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold"
                  >
                    Recalculate Body
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[10px] text-slate-500">Transport (ETB)</label>
                    <input
                      type="number"
                      value={transportAllowance}
                      onChange={(e) => setTransportAllowance(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500">Per Diem / Day</label>
                    <input
                      type="number"
                      value={perDiemDailyRate}
                      onChange={(e) => setPerDiemDailyRate(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-500">Per Diem Days</label>
                    <input
                      type="number"
                      value={perDiemDays}
                      onChange={(e) => setPerDiemDays(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                </div>
                {selectedTemplateId === "SALARY_ADJUSTMENT" && (
                  <div>
                    <label className="block text-[10px] text-slate-500">Net Increment Amount (ETB)</label>
                    <input
                      type="number"
                      value={incrementAmount}
                      onChange={(e) => setIncrementAmount(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                )}
                {selectedTemplateId === "TERMINATION" && (
                  <div>
                    <label className="block text-[10px] text-slate-500">Unused Annual Leave Days</label>
                    <input
                      type="number"
                      value={unusedLeaveDays}
                      onChange={(e) => setUnusedLeaveDays(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-[11px]"
                    />
                  </div>
                )}
                {selectedTemplateId === "DELEGATION" && (
                  <div>
                    <label className="block text-[10px] text-slate-500">Acting Role Title</label>
                    <input
                      type="text"
                      placeholder="e.g. የፕሮጀክት አስተዳደር ኃላፊ"
                      value={actingRoleInput}
                      onChange={(e) => setActingRoleInput(e.target.value)}
                      className="w-full px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
                    />
                  </div>
                )}
                {selectedTemplateId === "TO_WHOM_ENGLISH" && (
                  <label className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isVoluntaryResignation}
                      onChange={(e) => setIsVoluntaryResignation(e.target.checked)}
                    />
                    Voluntary resignation closing (instead of &quot;cannot be considered a release letter&quot;)
                  </label>
                )}
              </div>
            )}

            {/* Body Text */}
            <div>
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                Letter Body Text (የደብዳቤው ይዘት / አንቀጾች)
              </label>
              <textarea
                rows={6}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white leading-relaxed font-sans text-xs"
              />
            </div>

            {/* Signatory Details */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Signatory Name (ፈራሚ ስም)
                </label>
                <input
                  type="text"
                  value={signatoryName}
                  onChange={(e) => setSignatoryName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                  Signatory Title (የስራ መደብ)
                </label>
                <input
                  type="text"
                  value={signatoryTitle}
                  onChange={(e) => setSignatoryTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
              </div>
            </div>

            {/* CCs (ግልባጭ) */}
            <div>
              <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1">
                Carbon Copy (ግልባጭ / እንዲያውቁት)
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  placeholder="e.g. ለዋናው ሥራ አስኪያጅ"
                  value={newCcInput}
                  onChange={(e) => setNewCcInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAddCc}
                  className="px-3 py-1.5 bg-gray-100 dark:bg-slate-800 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-lg font-semibold"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ccs.map((cc, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-[11px]"
                  >
                    {cc}
                    <button
                      type="button"
                      onClick={() => handleRemoveCc(idx)}
                      className="hover:text-red-500 ml-1"
                    >
                      &times;
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setViewMode("register")}
                className="px-4 py-2 border border-gray-300 dark:border-slate-700 rounded-lg font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleSaveLetter}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold shadow-md flex items-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {isSubmitting ? "Saving..." : "Save & Preview Letter"}
              </button>
            </div>
          </div>

          {/* Right Column: Live Letterhead Preview (7 cols) */}
          <div className="lg:col-span-7 flex flex-col items-center">
            <div className="print:hidden w-full flex flex-wrap justify-between items-center gap-2 mb-2 px-2 text-xs text-gray-500">
              <span className="font-semibold text-gray-700 dark:text-gray-300">
                Live Letterhead Preview (ትክክለኛ የደብዳቤው ገጽታ)
              </span>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                {selectedPosition && (
                  <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-800 border border-indigo-200 font-semibold">
                    Position: {selectedPosition}
                  </span>
                )}
                {selectedDepartment && (
                  <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-semibold">
                    Dept: {selectedDepartment}
                  </span>
                )}
                {prevExitDateIso && (
                  <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-mono font-semibold">
                    Prev. Exit: {prevExitDateIso}
                  </span>
                )}
              </div>
            </div>

            <CompanyLetterhead
              referenceNo={customRefNo}
              dateEt={dateEt}
              settings={settings}
              singlePagePrint
              className="transform origin-top scale-90 sm:scale-100 transition-transform print:scale-100"
            >
              {/* Recipient Details */}
              <div className="mb-6 print:mb-2 space-y-1 print:space-y-0.5 print:text-xs">
                <p className="font-bold text-base print:text-sm text-gray-900 border-b-2 border-blue-900 inline-block pb-0.5">
                  {recipientName}
                </p>
                {recipientAddress && (
                  <p className="font-bold text-gray-800 underline print:text-xs">
                    {recipientAddress}
                  </p>
                )}
              </div>

              {/* Subject */}
              <div className="text-center my-6 print:my-2">
                <span className="font-bold text-base print:text-sm text-gray-900 underline decoration-2 inline-block">
                  {subject}
                </span>
              </div>

              {/* Paragraphs */}
              <div className="space-y-4 print:space-y-2 text-justify leading-relaxed whitespace-pre-line text-sm sm:text-base font-serif print:text-[12px] print:leading-[1.38]">
                {bodyText}
              </div>

              {/* Salutation & Sign-off */}
              <div className="mt-8 print:mt-3 text-right font-serif print:text-xs">
                <p className="mb-8 print:mb-4">ከሰላምታ ጋር</p>
                <div className="inline-block text-center border-t border-gray-400 pt-2 print:pt-1 min-w-[200px]">
                  <p className="font-bold text-gray-900 print:text-xs">{signatoryName}</p>
                  <p className="text-xs print:text-[11px] text-gray-700">{signatoryTitle}</p>
                  <p className="text-[10px] text-gray-500">ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች</p>
                </div>
              </div>

              {/* CCs Section */}
              {ccs.length > 0 && (
                <div className="mt-8 pt-4 print:mt-3 print:pt-2 border-t border-gray-200 text-xs font-serif text-gray-800">
                  <p className="font-bold mb-1 print:mb-0.5 print:text-[11px]">እንዲያውቁት / ግልባጭ፡</p>
                  <ul className="space-y-0.5 print:space-y-0 pl-4 list-disc text-[11px] print:text-[10px] text-gray-700">
                    {ccs.map((cc, idx) => (
                      <li key={idx}>{cc}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CompanyLetterhead>
          </div>
        </div>
      )}

      {/* Mode 3: Standalone Preview & Print View */}
      {viewMode === "preview" && selectedLetter && (
        <div className="flex flex-col items-center space-y-4 print:block print:space-y-0">
          <div className="w-full max-w-4xl flex items-center justify-between print:hidden bg-blue-50 dark:bg-slate-800 p-4 rounded-xl border border-blue-200 dark:border-slate-700">
            <div>
              <span className="text-xs text-blue-800 dark:text-blue-300 font-semibold">
                Official Letter Preview • Ref: {selectedLetter.referenceNo}
              </span>
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                {selectedLetter.recipientName} - {selectedLetter.subject}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setViewMode("register")}
                className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-gray-300 dark:border-slate-700 rounded-lg text-xs font-semibold"
              >
                Back to Register
              </button>
              <button
                onClick={() => window.print()}
                className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
              >
                <Printer className="w-4 h-4" />
                Print Letter (ደብዳቤውን አትም)
              </button>
            </div>
          </div>

          <CompanyLetterhead
            referenceNo={selectedLetter.referenceNo}
            dateEt={selectedLetter.dateEt || undefined}
            settings={settings}
            singlePagePrint
            className="print:shadow-none print:border-none"
          >
            {/* Recipient Details */}
            <div className="mb-6 print:mb-2 space-y-1 print:space-y-0.5 print:text-xs">
              <p className="font-bold text-base print:text-sm text-gray-900 border-b-2 border-blue-900 inline-block pb-0.5">
                {selectedLetter.recipientName}
              </p>
              {selectedLetter.recipientAddress && (
                <p className="font-bold text-gray-800 underline print:text-xs">
                  {selectedLetter.recipientAddress}
                </p>
              )}
            </div>

            {/* Subject */}
            <div className="text-center my-6 print:my-2">
              <span className="font-bold text-base print:text-sm text-gray-900 underline decoration-2 inline-block">
                {selectedLetter.subject}
              </span>
            </div>

            {/* Paragraphs */}
            <div className="space-y-4 print:space-y-2 text-justify leading-relaxed whitespace-pre-line text-sm sm:text-base font-serif print:text-[12px] print:leading-[1.38]">
              {selectedLetter.bodyText}
            </div>

            {/* Salutation & Sign-off */}
            <div className="mt-8 print:mt-3 text-right font-serif print:text-xs">
              <p className="mb-8 print:mb-4">ከሰላምታ ጋር</p>
              <div className="inline-block text-center border-t border-gray-400 pt-2 print:pt-1 min-w-[200px]">
                <p className="font-bold text-gray-900 print:text-xs">{selectedLetter.signatoryName}</p>
                <p className="text-xs print:text-[11px] text-gray-700">{selectedLetter.signatoryTitle}</p>
                <p className="text-[10px] text-gray-500">ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች</p>
              </div>
            </div>

            {/* CCs Section */}
            {selectedLetter.ccRecipients && selectedLetter.ccRecipients.length > 0 && (
              <div className="mt-8 pt-4 print:mt-3 print:pt-2 border-t border-gray-200 text-xs font-serif text-gray-800">
                <p className="font-bold mb-1 print:mb-0.5 print:text-[11px]">እንዲያውቁት / ግልባጭ፡</p>
                <ul className="space-y-0.5 print:space-y-0 pl-4 list-disc text-[11px] print:text-[10px] text-gray-700">
                  {selectedLetter.ccRecipients.map((cc, idx) => (
                    <li key={idx}>{cc}</li>
                  ))}
                </ul>
              </div>
            )}
          </CompanyLetterhead>
        </div>
      )}
    </div>
  );
}
