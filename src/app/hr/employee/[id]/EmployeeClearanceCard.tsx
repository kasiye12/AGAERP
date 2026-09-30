"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  ShieldCheck,
  Printer,
  ChevronRight,
  Scale,
  Calendar,
  AlertTriangle,
  DollarSign,
} from "lucide-react";
import {
  ClearanceCertificateModal,
  ClearanceCertificateData,
} from "@/components/common/ClearanceCertificateModal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { STATUTORY_TERMINATION_TYPES } from "@/lib/statutoryClearance";

interface EmployeeClearanceCardProps {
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
  };
  clearanceRecords: Array<{
    id: string;
    clearanceNo: string;
    projectName?: string | null;
    hireDate: string;
    terminationDate: string;
    terminationDateEth?: string | null;
    terminationType: string;
    reasonDescription?: string | null;
    tenureYears: number;
    tenureMonths: number;
    dailyWage: number;
    severanceDays: number;
    severancePay: number;
    unusedLeaveDays: number;
    unusedLeavePayout: number;
    noticePay: number;
    grossTerminalBenefit: number;
    deductions: number;
    netTerminalPay: number;
    siteToolsCleared: boolean;
    siteToolsOfficer?: string | null;
    storeInventoryCleared: boolean;
    storeKeeperOfficer?: string | null;
    fleetTransportCleared: boolean;
    fleetOfficer?: string | null;
    financeSettled: boolean;
    financeOfficer?: string | null;
    itAccessRevoked: boolean;
    itOfficer?: string | null;
    securityPassReturned: boolean;
    securityOfficer?: string | null;
    jobSummary?: string | null;
    conductGrade?: string;
    certificateNotes?: string | null;
    status: string;
    disbursedAt?: string | null;
    approvedBy?: string | null;
    createdAt: string;
  }>;
}

export function EmployeeClearanceCard({
  employee,
  clearanceRecords,
}: EmployeeClearanceCardProps) {
  const [selectedRecord, setSelectedRecord] = useState<ClearanceCertificateData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = (rec: (typeof clearanceRecords)[0]) => {
    const data: ClearanceCertificateData = {
      ...rec,
      employeeId: employee.id,
      employeeCode: employee.employeeCode,
      employeeName: `${employee.firstName} ${employee.lastName}`,
      employeeNameAmharic: employee.nameAmharic,
      department: employee.department,
      departmentAmharic: employee.departmentAmharic,
      position: employee.position,
      positionAmharic: employee.positionAmharic,
      basicSalary: employee.basicSalary,
    };
    setSelectedRecord(data);
    setIsOpen(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-gray-100 dark:border-slate-800">
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Award className="w-5 h-5 text-blue-600" />
            Statutory Severance &amp; Service Clearance (ሞዴል ቲሲ 01)
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Terminal benefits settlement, 6-department property handover, and Article 45 Certificate of Service.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 font-mono">
            {clearanceRecords.length} Clearance Record{clearanceRecords.length !== 1 ? "s" : ""}
          </span>
          <Link
            href="/hr/clearance"
            className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
          >
            <span>Clearance Hub</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {clearanceRecords.length === 0 ? (
        <div className="text-center py-6 text-gray-400 text-xs border border-dashed border-gray-200 dark:border-slate-800 rounded-xl">
          Active contract in good standing. No severance clearance orders or terminal vouchers on file.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-500 font-semibold border-b border-gray-100 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2.5">Clearance Ref</th>
                <th className="px-3 py-2.5">Termination Date</th>
                <th className="px-3 py-2.5">Exit Category</th>
                <th className="px-3 py-2.5">Tenure</th>
                <th className="px-3 py-2.5">Net Terminal Benefit</th>
                <th className="px-3 py-2.5">6-Dept Status</th>
                <th className="px-3 py-2.5 text-right">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {clearanceRecords.map((rec) => {
                const termDef = STATUTORY_TERMINATION_TYPES[rec.terminationType];
                const deptsCount = [
                  rec.siteToolsCleared,
                  rec.storeInventoryCleared,
                  rec.fleetTransportCleared,
                  rec.financeSettled,
                  rec.itAccessRevoked,
                  rec.securityPassReturned,
                ].filter(Boolean).length;

                return (
                  <tr key={rec.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50">
                    <td className="px-3 py-2.5 font-mono font-bold text-gray-900 dark:text-white">
                      {rec.clearanceNo}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono text-gray-800 dark:text-gray-200 block">
                        {formatDeterministicDate(rec.terminationDate)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${termDef?.badgeClass || "bg-gray-100"}`}>
                        {termDef?.nameEn || rec.terminationType}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-bold text-gray-900 dark:text-white block">
                        {rec.tenureYears} yrs, {rec.tenureMonths} mos
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      <span className="font-bold text-emerald-700 dark:text-emerald-400">
                        {rec.netTerminalPay.toLocaleString()} ETB
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          deptsCount === 6
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {deptsCount} / 6 Cleared
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        onClick={() => handleOpen(rec)}
                        className="px-2.5 py-1 text-xs font-semibold bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/80 text-blue-700 dark:text-blue-300 rounded border border-blue-200 dark:border-blue-800 flex items-center gap-1 ml-auto"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Model TC-01</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Model TC-01 Certificate Modal */}
      <ClearanceCertificateModal
        data={selectedRecord}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </div>
  );
}
