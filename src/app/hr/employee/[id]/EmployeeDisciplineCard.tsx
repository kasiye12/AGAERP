"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Gavel,
  ShieldAlert,
  Printer,
  ChevronRight,
  Scale,
  Calendar,
  AlertTriangle,
} from "lucide-react";
import {
  DisciplinaryRecordCertificateModal,
  DisciplinaryRecordCertificateData,
} from "@/components/common/DisciplinaryRecordCertificateModal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { STATUTORY_SANCTION_TIERS } from "@/lib/statutoryDiscipline";

interface EmployeeDisciplineCardProps {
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
    disciplinaryCount: number;
  };
  disciplinaryRecords: Array<{
    id: string;
    recordNo: string;
    projectName?: string | null;
    location: string;
    incidentDate: string;
    incidentDateEth?: string | null;
    offenseCategory: string;
    statutoryArticle: string;
    offenseDetails: string;
    witnesses?: string | null;
    employeeStatement?: string | null;
    plea: string;
    sanctionType: string;
    fineAmount?: number | null;
    suspensionDays?: number | null;
    committeeChair: string;
    unionRepName?: string | null;
    status: string;
    hearingDate?: string | null;
    effectiveDate: string;
    appealDeadline?: string | null;
    createdAt: string;
  }>;
}

export function EmployeeDisciplineCard({
  employee,
  disciplinaryRecords,
}: EmployeeDisciplineCardProps) {
  const [selectedRecord, setSelectedRecord] = useState<DisciplinaryRecordCertificateData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = (rec: (typeof disciplinaryRecords)[0]) => {
    const data: DisciplinaryRecordCertificateData = {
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
            <Gavel className="w-5 h-5 text-red-600" />
            Statutory Disciplinary History &amp; Orders (ሞዴል ዲሲ 01)
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Formal hearing orders, sanctions, and due process under Labour Proclamation No. 1156/2019 Articles 27 &amp; 30.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-red-100 dark:bg-red-950/60 text-red-800 dark:text-red-300 font-mono">
            {disciplinaryRecords.length} Hearing Order{disciplinaryRecords.length !== 1 ? "s" : ""}
          </span>
          <Link
            href="/hr/discipline"
            className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
          >
            <span>Disciplinary Hub</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {disciplinaryRecords.length === 0 ? (
        <div className="text-center py-6 text-gray-400 text-xs border border-dashed border-gray-200 dark:border-slate-800 rounded-xl">
          Clean disciplinary record. No infractions or penalty orders issued under Proclamation 1156/2019.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-slate-800/80 text-gray-500 font-semibold border-b border-gray-100 dark:border-slate-800">
              <tr>
                <th className="px-3 py-2.5">Order Ref</th>
                <th className="px-3 py-2.5">Incident / Date</th>
                <th className="px-3 py-2.5">Offense &amp; Legal Article</th>
                <th className="px-3 py-2.5">Sanction Degree</th>
                <th className="px-3 py-2.5">Penalty</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5 text-right">Certificate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {disciplinaryRecords.map((rec) => {
                const sanction = STATUTORY_SANCTION_TIERS[rec.sanctionType];
                const fine = rec.fineAmount ? Number(rec.fineAmount) : 0;
                return (
                  <tr key={rec.id} className="hover:bg-gray-50/50 dark:hover:bg-slate-800/50">
                    <td className="px-3 py-2.5 font-mono font-bold text-gray-900 dark:text-white">
                      {rec.recordNo}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-medium text-gray-800 dark:text-gray-200 block truncate max-w-[150px]">
                        {rec.location}
                      </span>
                      <span className="text-[10px] text-gray-400 block">
                        {formatDeterministicDate(rec.incidentDate)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-semibold text-gray-900 dark:text-white block">
                        {rec.offenseCategory}
                      </span>
                      <span className="text-[10px] font-mono text-red-700 dark:text-red-400 block">
                        {rec.statutoryArticle}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${sanction?.badgeClass || "bg-gray-100"}`}>
                        {sanction?.nameEn || rec.sanctionType}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      {fine > 0 ? (
                        <span className="font-bold text-red-700 dark:text-red-400">
                          {fine.toLocaleString()} ETB
                        </span>
                      ) : rec.suspensionDays ? (
                        <span className="text-purple-700 dark:text-purple-400 font-medium">
                          {rec.suspensionDays}d Susp.
                        </span>
                      ) : (
                        <span className="text-gray-400">None</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          rec.status === "ACTIVE"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                            : rec.status === "SANCTION_APPROVED"
                            ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                            : rec.status === "CLEARED_EXONERATED"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                        }`}
                      >
                        {rec.status}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        onClick={() => handleOpen(rec)}
                        className="px-2.5 py-1 text-xs font-semibold bg-red-50 hover:bg-red-100 dark:bg-red-950/60 dark:hover:bg-red-900/80 text-red-700 dark:text-red-300 rounded border border-red-200 dark:border-red-800 flex items-center gap-1 ml-auto"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Model DC-01</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Model DC-01 Certificate Modal */}
      <DisciplinaryRecordCertificateModal
        data={selectedRecord}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />
    </div>
  );
}
