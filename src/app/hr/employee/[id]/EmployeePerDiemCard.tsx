"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Compass,
  Printer,
  ChevronRight,
  ShieldCheck,
  DollarSign,
  Calendar,
  CheckCircle2,
  MapPin,
  Car,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import {
  PerDiemVoucherModal,
  PerDiemVoucherData,
} from "@/components/common/PerDiemVoucherModal";
import { formatDeterministicDate } from "@/lib/dateUtils";

interface EmployeePerDiemCardProps {
  employee: {
    id: string;
    employeeCode: string;
    firstName: string;
    lastName: string;
    nameAmharic?: string | null;
    department: string;
    departmentAmharic?: string | null;
    position: string;
    positionAmharic?: string | null;
    basicSalary: number;
    location?: string | null;
  };
  claims: Array<{
    id: string;
    claimNumber: string;
    projectId?: string | null;
    project?: { name: string; code: string } | null;
    month: number;
    year: number;
    destination: string;
    purpose: string;
    distanceKm: number;
    departureDate: string;
    returnDate: string;
    totalDays: number;
    dailyRate: number;
    grossAmount: number;
    accommodationProvided: boolean;
    controlMode: string;
    nonTaxableAmount: number;
    taxableExcessAmount: number;
    isTaxExempt: boolean;
    complianceNote?: string | null;
    settlementMethod: string;
    status: string;
    approvedBy?: string | null;
    approvedAt?: string | null;
    remarks?: string | null;
    syncedToPayroll: boolean;
    dateGenerated?: string;
  }>;
}

export function EmployeePerDiemCard({
  employee,
  claims,
}: EmployeePerDiemCardProps) {
  const [selectedClaim, setSelectedClaim] = useState<PerDiemVoucherData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const totalGross = claims.reduce((acc, c) => acc + Number(c.grossAmount), 0);
  const totalNonTaxable = claims.reduce((acc, c) => acc + Number(c.nonTaxableAmount), 0);
  const totalExcess = claims.reduce((acc, c) => acc + Number(c.taxableExcessAmount), 0);
  const totalDays = claims.reduce((acc, c) => acc + c.totalDays, 0);

  const handleOpen = (c: (typeof claims)[0]) => {
    const data: PerDiemVoucherData = {
      ...c,
      employeeId: employee.id,
      employeeCode: employee.employeeCode,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      employeeNameAmharic: employee.nameAmharic,
      department: employee.department,
      departmentAmharic: employee.departmentAmharic,
      position: employee.position,
      positionAmharic: employee.positionAmharic,
      basicSalary: employee.basicSalary,
      location: employee.location,
      projectName: c.project?.name || null,
    };
    setSelectedClaim(data);
    setIsOpen(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Compass className="w-5 h-5 text-emerald-600" />
            Field Missions &amp; Non-Taxable Per Diem Controlling (ውሎ አበል ቁጥጥር • ሞዴል ፒዲ-01)
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Proc. No. 979/2016 Art. 12 &amp; Reg. No. 410/2017 Art. 8 (&gt;25 km Non-Taxable &amp; Pension-Exempt).
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/hr/payroll"
            className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
          >
            Payroll &amp; Per Diem Studio
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* KPI Ribbon */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-slate-500 block">Mission Claims</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">
              {claims.length}
            </span>
            <span className="text-[10px] text-slate-400">({totalDays} Days)</span>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-slate-500 block">Gross Subsistence</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-bold text-slate-900 dark:text-white font-mono">
              {totalGross.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[10px] text-slate-400">ETB</span>
          </div>
        </div>

        <div className="bg-emerald-50/70 dark:bg-emerald-950/30 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800/50">
          <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 block">
            Non-Taxable (0% PIT &amp; Pension)
          </span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-bold text-emerald-700 dark:text-emerald-400 font-mono">
              {totalNonTaxable.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[10px] text-emerald-600">ETB</span>
          </div>
        </div>

        <div className="bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-slate-500 block">Taxable Excess / Local</span>
          <div className="flex items-baseline gap-1 mt-0.5">
            <span className="text-lg font-bold text-amber-600 font-mono">
              {totalExcess.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
            <span className="text-[10px] text-slate-400">ETB</span>
          </div>
        </div>
      </div>

      {/* Claims List */}
      {claims.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-xs italic bg-gray-50 dark:bg-slate-800/30 rounded-xl border border-dashed border-gray-200 dark:border-slate-800">
          No official field mission claims recorded for this employee.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-100 dark:border-slate-800">
          <table className="w-full text-left text-xs text-gray-600 dark:text-gray-300">
            <thead className="bg-gray-50 dark:bg-slate-800/80 text-[11px] font-bold text-gray-700 dark:text-gray-300 uppercase">
              <tr>
                <th className="py-2.5 px-3">Voucher Ref</th>
                <th className="py-2.5 px-3">Destination &amp; Purpose</th>
                <th className="py-2.5 px-3 text-center">Distance</th>
                <th className="py-2.5 px-3 text-center">Duration</th>
                <th className="py-2.5 px-3 text-right">Gross Per Diem</th>
                <th className="py-2.5 px-3 text-right text-emerald-600">Non-Taxable</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {claims.map((c) => {
                const isQualifying = c.distanceKm > 25;
                return (
                  <tr key={c.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-3">
                      <div className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {c.claimNumber}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        Period {c.month}/{c.year}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 max-w-xs">
                      <div className="font-semibold text-gray-900 dark:text-white truncate">
                        {c.destination}
                        {c.project?.name && (
                          <span className="ml-1 text-[10px] font-medium text-blue-600">
                            ({c.project.name})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-500 truncate" title={c.purpose}>
                        {c.purpose}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          isQualifying
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                            : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800"
                        }`}
                      >
                        {c.distanceKm} km {isQualifying ? "(>25km OK)" : "(<=25km Tax)"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <div className="font-semibold text-gray-900 dark:text-white">
                        {c.totalDays} Days
                      </div>
                      <div className="text-[10px] text-gray-400 font-mono">
                        {c.departureDate.slice(0, 10)} → {c.returnDate.slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                      {c.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      <div className="text-[10px] text-gray-400 font-normal">
                        @{c.dailyRate.toLocaleString()} ETB/d
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-emerald-600">
                      {c.nonTaxableAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          c.status === "SYNCED_TO_PAYROLL"
                            ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300"
                            : c.status === "APPROVED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : c.status === "REJECTED"
                            ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        }`}
                      >
                        {c.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleOpen(c)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/40 text-[11px] cursor-pointer transition-colors border border-emerald-200 dark:border-emerald-800"
                        title="Print / View MODEL PD-01 Field Travel & Per Diem Voucher"
                      >
                        <Printer className="w-3 h-3" />
                        ሞዴል ፒዲ-01
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Per Diem Voucher Certificate Modal */}
      <PerDiemVoucherModal
        isOpen={isOpen}
        data={selectedClaim}
        onClose={() => {
          setIsOpen(false);
          setSelectedClaim(null);
        }}
      />
    </div>
  );
}
