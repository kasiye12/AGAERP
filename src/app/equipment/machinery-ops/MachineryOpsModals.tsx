"use client";

import React, { useState, useMemo } from "react";
import { X, Printer, Plus, Trash2, Calendar } from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { SearchableSelect } from "@/components/common/SearchableSelect";
import {
  SerializedOpMgtAgreement,
  SerializedTimeRegister,
  SerializedMonthlyPaymentRequest,
  SerializedIssuedMaterial,
  SimpleProjectOption,
  SimpleEmployeeOption,
} from "./types";
import { PrintablePayload } from "./MachineryOpsPrintables";

function toEthInput(isoDate: string): string {
  if (!isoDate) return "";
  const d = new Date(isoDate);
  if (isNaN(d.getTime())) return "";
  const formatted = formatEthiopianDate(d, "short");
  const match = formatted.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  return match ? `${match[1].padStart(2, "0")}/${match[2].padStart(2, "0")}/${match[3]}` : formatted;
}

// 1. Daily Equipment Time Register Report Filter Modal (Matches screenshot 5)
export function DailyTimeReportSelectorModal({
  isOpen,
  onClose,
  registers,
  projects,
  employees,
  onPrint,
}: {
  isOpen: boolean;
  onClose: () => void;
  registers: SerializedTimeRegister[];
  projects: SimpleProjectOption[];
  employees: SimpleEmployeeOption[];
  onPrint: (payload: PrintablePayload) => void;
}) {
  const [plateNo, setPlateNo] = useState("");
  const [projectId, setProjectId] = useState("");
  const [firstDate, setFirstDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [secondDate, setSecondDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [preparedBy, setPreparedBy] = useState("");
  const [checkedBy, setCheckedBy] = useState("");
  const [approvedBy, setApprovedBy] = useState("");
  const [reportMode, setReportMode] = useState<
    "DAILY_TIME_BY_PLATE" | "DAILY_TIME_BY_PROJECT" | "DAILY_TIME_CHECKUP"
  >("DAILY_TIME_BY_PLATE");

  const plateOptions = useMemo(() => {
    const set = new Map<string, string>();
    registers.forEach((r) =>
      r.lines.forEach((l) => {
        if (l.plateNo) set.set(l.plateNo, l.equipType);
      })
    );
    return [
      { value: "", label: "All Plates" },
      ...Array.from(set.entries()).map(([p, t]) => ({
        value: p,
        label: p,
        subLabel: t,
      })),
    ];
  }, [registers]);

  const projectOptions = useMemo(
    () => [
      { value: "", label: "All Projects" },
      ...projects.map((p) => ({ value: p.id, label: p.name, subLabel: p.code })),
    ],
    [projects]
  );

  const employeeOptions = useMemo(
    () =>
      employees.map((e) => ({
        value: e.fullName,
        label: e.fullName,
        subLabel: e.position || e.employeeCode,
      })),
    [employees]
  );

  if (!isOpen) return null;

  const handleGenerate = () => {
    const start = firstDate ? new Date(firstDate) : new Date(0);
    start.setHours(0, 0, 0, 0);
    const end = secondDate ? new Date(secondDate) : new Date(8640000000000000);
    end.setHours(23, 59, 59, 999);

    const rows = registers
      .filter((r) => !r.isVoid)
      .filter((r) => {
        const d = new Date(r.gcDate);
        if (d < start || d > end) return false;
        if (projectId && r.projectId !== projectId) return false;
        return true;
      })
      .flatMap((r) =>
        r.lines
          .filter((l) => !plateNo || l.plateNo.toLowerCase() === plateNo.toLowerCase())
          .map((l) => ({
            ...l,
            gcDate: r.gcDate,
            ethDate: r.ethDate,
            shift: r.shift,
            refNo: r.refNo,
            projectName: r.projectName || "—",
          }))
      )
      .sort((a, b) => new Date(a.gcDate).getTime() - new Date(b.gcDate).getTime());

    const selectedProject = projects.find((p) => p.id === projectId);
    const matchedOpt = plateOptions.find((o) => o.value === plateNo);
    const matchedEquipType =
      rows[0]?.equipType || (matchedOpt && "subLabel" in matchedOpt ? matchedOpt.subLabel : "") || "";

    const titleMap = {
      DAILY_TIME_BY_PLATE: "Daily Equipment Time Register By Plate No",
      DAILY_TIME_BY_PROJECT: "Daily Equipment's Time Register by Project",
      DAILY_TIME_CHECKUP: "Daily Time Register For Check-up",
    };

    onPrint({
      kind: reportMode,
      title: titleMap[reportMode],
      plateNo: plateNo || undefined,
      equipType: matchedEquipType || undefined,
      projectName: selectedProject?.name || rows[0]?.projectName || "All Projects",
      dateFrom: firstDate,
      dateFromEth: toEthInput(firstDate),
      dateTo: secondDate,
      dateToEth: toEthInput(secondDate),
      preparedBy: preparedBy || rows[0]?.operator1stHalf || "",
      checkedBy,
      approvedBy,
      rows,
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-4 h-4 text-indigo-600" />
              Enter the Date Range for Daily Time Register Report
            </h3>
            <p className="text-xs text-slate-500">Dual G.C. &amp; Ethiopian Calendar reporting selector</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="space-y-3 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Plate No</label>
              <SearchableSelect
                options={plateOptions}
                value={plateNo}
                onChange={(v) => setPlateNo(v)}
                placeholder="Select or search Plate No..."
                size="sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Project</label>
              <SearchableSelect
                options={projectOptions}
                value={projectId}
                onChange={(v) => setProjectId(v)}
                placeholder="Select Project..."
                size="sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                First Date (G.C.)
              </label>
              <input
                type="date"
                value={firstDate}
                onChange={(e) => setFirstDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                EC Date
              </label>
              <input
                type="text"
                readOnly
                value={toEthInput(firstDate)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                Second Date (G.C.)
              </label>
              <input
                type="date"
                value={secondDate}
                onChange={(e) => setSecondDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">
                EC Date
              </label>
              <input
                type="text"
                readOnly
                value={toEthInput(secondDate)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Prepared by</label>
              <SearchableSelect options={employeeOptions} value={preparedBy} onChange={setPreparedBy} placeholder="Staff..." size="sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Checked by</label>
              <SearchableSelect options={employeeOptions} value={checkedBy} onChange={setCheckedBy} placeholder="Staff..." size="sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Approved by</label>
              <SearchableSelect options={employeeOptions} value={approvedBy} onChange={setApprovedBy} placeholder="Staff..." size="sm" />
            </div>
          </div>

          <div className="pt-2 space-y-1.5 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs font-bold uppercase text-slate-500">Report Output Mode</div>
            <div className="grid grid-cols-1 gap-1.5">
              {[
                { key: "DAILY_TIME_BY_PLATE" as const, label: "Daily Equipment Time Register by Date / Plate No" },
                { key: "DAILY_TIME_BY_PROJECT" as const, label: "Daily Equipment's Time Register by Project" },
                { key: "DAILY_TIME_CHECKUP" as const, label: "Display Daily Time Register For Check-up" },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setReportMode(m.key)}
                  className={`text-left px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                    reportMode === m.key
                      ? "bg-indigo-50 border-indigo-500 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300"
                      : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Printer className="w-3.5 h-3.5" /> Generate Report
          </button>
        </div>
      </div>
    </div>
  );
}

// 2. 8-Mode Rented Machineries Payment Report Modal (Matches screenshot 4)
export function PaymentReportSelectorModal({
  isOpen,
  onClose,
  payments,
  agreements,
  employees,
  onPrint,
}: {
  isOpen: boolean;
  onClose: () => void;
  payments: SerializedMonthlyPaymentRequest[];
  agreements: SerializedOpMgtAgreement[];
  employees: SimpleEmployeeOption[];
  onPrint: (payload: PrintablePayload) => void;
}) {
  const [lessorName, setLessorName] = useState("");
  const [plateNo, setPlateNo] = useState("");
  const [firstDate, setFirstDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [secondDate, setSecondDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [checkedBy, setCheckedBy] = useState("");
  const [approvedBy, setApprovedBy] = useState("");
  const [authorizedBy, setAuthorizedBy] = useState("");

  const lessorOptions = useMemo(() => {
    const names = Array.from(
      new Set([
        ...payments.map((p) => p.lessorName),
        ...agreements.map((a) => a.vendorOrCustomerName),
      ])
    ).filter(Boolean);
    return [{ value: "", label: "All Lessors" }, ...names.map((n) => ({ value: n, label: n }))];
  }, [payments, agreements]);

  const plateOptions = useMemo(() => {
    const plates = Array.from(
      new Set([
        ...payments.map((p) => p.plateNo),
        ...agreements.map((a) => a.plateNumber),
      ])
    ).filter(Boolean);
    return [{ value: "", label: "All Plates" }, ...plates.map((p) => ({ value: p, label: p }))];
  }, [payments, agreements]);

  const employeeOptions = useMemo(
    () => employees.map((e) => ({ value: e.fullName, label: e.fullName, subLabel: e.position || e.employeeCode })),
    [employees]
  );

  if (!isOpen) return null;

  const filterPayments = () => {
    const start = firstDate ? new Date(firstDate) : new Date(0);
    start.setHours(0, 0, 0, 0);
    const end = secondDate ? new Date(secondDate) : new Date(8640000000000000);
    end.setHours(23, 59, 59, 999);

    return payments
      .filter((p) => !p.isVoid)
      .filter((p) => {
        if (lessorName && p.lessorName !== lessorName) return false;
        if (plateNo && p.plateNo !== plateNo) return false;
        const pFrom = new Date(p.dateFrom);
        const pTo = new Date(p.dateTo);
        return pTo >= start && pFrom <= end;
      });
  };

  const runReport = (
    action:
      | "BY_LESSOR"
      | "PAYMENT_ALL"
      | "HAND_OVER_SHEET"
      | "SUMMARY_FOR_POSTING"
      | "SUMMARY_FOR_APPROVAL"
      | "SUMMARY_BY_PROJECT"
      | "LIST_OF_ISSUED_MATERIALS"
      | "PRINT_OWNERS_ADDRESS",
    title: string
  ) => {
    const matched = filterPayments();
    if (action === "BY_LESSOR") {
      const target = matched[0] || payments.find((p) => (!lessorName || p.lessorName === lessorName) && (!plateNo || p.plateNo === plateNo));
      if (!target) {
        alert("No matching Monthly Payment Request found for this Lessor / Plate / Period.");
        return;
      }
      onPrint({
        kind: "MONTHLY_PAYMENT_REQUEST",
        payment: {
          ...target,
          checkedBy: checkedBy || target.checkedBy,
          approvedBy: approvedBy || target.approvedBy,
          authorizedBy: authorizedBy || target.authorizedBy,
        },
      });
      return;
    }

    const filteredAgreements = agreements.filter(
      (a) => !a.isVoid && (!lessorName || a.vendorOrCustomerName === lessorName) && (!plateNo || a.plateNumber === plateNo)
    );

    onPrint({
      kind: action,
      title,
      dateFrom: firstDate,
      dateFromEth: toEthInput(firstDate),
      dateTo: secondDate,
      dateToEth: toEthInput(secondDate),
      checkedBy,
      approvedBy,
      authorizedBy,
      payments: matched,
      agreements: filteredAgreements,
    });
  };

  const reportButtons: Array<{
    key: Parameters<typeof runReport>[0];
    label: string;
  }> = [
    { key: "BY_LESSOR", label: "Rented Machineries Payment by Lessor Name" },
    { key: "PAYMENT_ALL", label: "Rented Machineries Payment All" },
    { key: "HAND_OVER_SHEET", label: "Rented Machineries Payment Hand Over Sheet" },
    { key: "SUMMARY_FOR_POSTING", label: "Rented Machineries Payment Summary For Posting" },
    { key: "SUMMARY_FOR_APPROVAL", label: "Rented Machineries Payment Summary for Approval" },
    { key: "SUMMARY_BY_PROJECT", label: "Rented Machineries Payment Summary by Project" },
    { key: "LIST_OF_ISSUED_MATERIALS", label: "Rented Machineries List of Issued Materials" },
    { key: "PRINT_OWNERS_ADDRESS", label: "Print Owners Address" },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Enter the Date Range for Rented Machineries Payment Reports
            </h3>
            <p className="text-xs text-slate-500">All 8 TNT Machinery Op-Mgt report &amp; posting engines</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Lessor Name</label>
            <SearchableSelect options={lessorOptions} value={lessorName} onChange={setLessorName} placeholder="Search Lessor Name..." size="sm" />
          </div>
          <div>
            <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Plate No</label>
            <SearchableSelect options={plateOptions} value={plateNo} onChange={setPlateNo} placeholder="Search Plate No..." size="sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">First Date</label>
              <input
                type="date"
                value={firstDate}
                onChange={(e) => setFirstDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">EC Date</label>
              <input
                type="text"
                readOnly
                value={toEthInput(firstDate)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-mono"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Second Date</label>
              <input
                type="date"
                value={secondDate}
                onChange={(e) => setSecondDate(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">EC Date</label>
              <input
                type="text"
                readOnly
                value={toEthInput(secondDate)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 font-mono"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Checked by</label>
              <SearchableSelect options={employeeOptions} value={checkedBy} onChange={setCheckedBy} placeholder="Staff..." size="sm" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Approved by</label>
              <SearchableSelect options={employeeOptions} value={approvedBy} onChange={setApprovedBy} placeholder="Staff..." size="sm" />
            </div>
            <div>
              <label className="block font-semibold text-red-700 dark:text-red-400 mb-1">Authorized by (Posted by)</label>
              <SearchableSelect options={employeeOptions} value={authorizedBy} onChange={setAuthorizedBy} placeholder="Staff..." size="sm" />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1.5">
          {reportButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => runReport(btn.key, btn.label)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 hover:border-indigo-400 text-left text-xs font-semibold text-indigo-700 dark:text-indigo-300 transition-colors"
            >
              <span>{btn.label}</span>
              <Printer className="w-3.5 h-3.5 opacity-70" />
            </button>
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

// 3. Itemized Issued Materials & Miscellaneous Cost Editor Modal
export function IssuedMaterialsEditorModal({
  isOpen,
  onClose,
  items,
  onSave,
}: {
  isOpen: boolean;
  onClose: () => void;
  items: SerializedIssuedMaterial[];
  onSave: (items: SerializedIssuedMaterial[]) => void;
}) {
  const [rows, setRows] = useState<SerializedIssuedMaterial[]>(items);

  React.useEffect(() => {
    setRows(items);
  }, [items, isOpen]);

  if (!isOpen) return null;

  const addRow = (costCategory: "MATERIAL" | "MISCELLANEOUS") => {
    const today = new Date().toISOString().slice(0, 10);
    setRows((prev) => [
      ...prev,
      {
        issueDate: today,
        issueDateEth: toEthInput(today),
        sivOrVoucherNo: "",
        itemDescription: "",
        unit: costCategory === "MATERIAL" ? "Pcs" : "LS",
        quantity: 1,
        unitCost: 0,
        totalCost: 0,
        costCategory,
        remarks: "",
      },
    ]);
  };

  const updateRow = (idx: number, patch: Partial<SerializedIssuedMaterial>) => {
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== idx) return r;
        const next = { ...r, ...patch };
        if (patch.issueDate) next.issueDateEth = toEthInput(patch.issueDate);
        if (patch.quantity !== undefined || patch.unitCost !== undefined) {
          next.totalCost = Math.round(Number(next.quantity || 0) * Number(next.unitCost || 0) * 100) / 100;
        }
        return next;
      })
    );
  };

  const matTotal = rows.filter((r) => r.costCategory === "MATERIAL").reduce((s, r) => s + Number(r.totalCost || 0), 0);
  const miscTotal = rows.filter((r) => r.costCategory === "MISCELLANEOUS").reduce((s, r) => s + Number(r.totalCost || 0), 0);

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-4xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Issued Materials Cost &amp; Miscellaneous Costs (VAT Inclusive, Excludes Fuel)
            </h3>
            <p className="text-xs text-slate-500">
              Note 1: Material Cost and Miscellaneous costs are with VAT and don&apos;t include Fuel.
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="w-4 h-4 text-slate-500" />
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => addRow("MATERIAL")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Issued Material
          </button>
          <button
            type="button"
            onClick={() => addRow("MISCELLANEOUS")}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" /> Add Miscellaneous Cost
          </button>
        </div>

        <div className="overflow-x-auto max-h-80 border border-slate-200 dark:border-slate-700 rounded-xl">
          <table className="w-full text-xs">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <tr>
                <th className="p-2 text-left">Category</th>
                <th className="p-2 text-left">SIV / Ref</th>
                <th className="p-2 text-left">Date</th>
                <th className="p-2 text-left">Description</th>
                <th className="p-2 text-right">Qty</th>
                <th className="p-2 text-right">Unit Cost (VAT Incl.)</th>
                <th className="p-2 text-right">Total</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-slate-400">
                    No itemized deductions added yet.
                  </td>
                </tr>
              ) : (
                rows.map((r, i) => (
                  <tr key={i}>
                    <td className="p-1.5">
                      <select
                        value={r.costCategory}
                        onChange={(e) => updateRow(i, { costCategory: e.target.value })}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      >
                        <option value="MATERIAL">MATERIAL</option>
                        <option value="MISCELLANEOUS">MISCELLANEOUS</option>
                      </select>
                    </td>
                    <td className="p-1.5">
                      <input
                        value={r.sivOrVoucherNo}
                        onChange={(e) => updateRow(i, { sivOrVoucherNo: e.target.value })}
                        placeholder="SIV-..."
                        className="w-24 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="date"
                        value={r.issueDate.slice(0, 10)}
                        onChange={(e) => updateRow(i, { issueDate: e.target.value })}
                        className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        value={r.itemDescription}
                        onChange={(e) => updateRow(i, { itemDescription: e.target.value })}
                        placeholder="Filter, Tire, Spare part..."
                        className="w-44 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="number"
                        step="0.01"
                        value={r.quantity}
                        onChange={(e) => updateRow(i, { quantity: Number(e.target.value) })}
                        className="w-16 px-2 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="p-1.5">
                      <input
                        type="number"
                        step="0.01"
                        value={r.unitCost}
                        onChange={(e) => updateRow(i, { unitCost: Number(e.target.value) })}
                        className="w-24 px-2 py-1 text-right rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                      />
                    </td>
                    <td className="p-1.5 text-right font-semibold">{r.totalCost.toLocaleString()}</td>
                    <td className="p-1.5">
                      <button
                        type="button"
                        onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
                        className="p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded"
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

        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex gap-6 text-xs font-semibold">
            <span>Issued Materials Total: <strong className="text-amber-600">{matTotal.toLocaleString()} ETB</strong></span>
            <span>Miscellaneous Total: <strong className="text-purple-600">{miscTotal.toLocaleString()} ETB</strong></span>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onSave(rows.filter((r) => r.itemDescription.trim().length > 0));
                onClose();
              }}
              className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              Apply Totals
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
