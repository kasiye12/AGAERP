"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Printer,
  ChevronRight,
  Scale,
  Calendar,
  AlertTriangle,
  HeartPulse,
  Send,
} from "lucide-react";
import {
  SafetyIncidentReportModal,
  SafetyIncidentCertificateData,
} from "@/components/common/SafetyIncidentReportModal";
import { formatDeterministicDate } from "@/lib/dateUtils";
import {
  INCIDENT_SEVERITY_LEVELS,
  INJURY_NATURE_CATEGORIES,
  checkMoLSANotificationStatus,
} from "@/lib/statutorySafety";

interface EmployeeSafetyIncidentCardProps {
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
  safetyIncidents: Array<{
    id: string;
    incidentNo: string;
    projectName?: string | null;
    incidentDate: string;
    incidentDateEth: string;
    timeOfDay: string;
    exactLocation: string;
    shiftType: string;
    severity: string;
    injuryNature: string;
    bodyPartAffected: string;
    incidentDescription: string;
    immediateCauses: string;
    rootCauses: string;
    correctiveActions: string;
    preventativeMeasures: string;
    treatingHospital?: string | null;
    attendingPhysician?: string | null;
    medicalCertificateNo?: string | null;
    disabilityPercentage?: number | null;
    lostWorkDays: number;
    estimatedCompensation?: number | null;
    molsaNotified: boolean;
    molsaNoticeDate?: string | null;
    molsaReferenceNo?: string | null;
    safetyOfficerName: string;
    residentEngineerName: string;
    status: string;
    createdAt: string;
  }>;
}

export function EmployeeSafetyIncidentCard({
  employee,
  safetyIncidents,
}: EmployeeSafetyIncidentCardProps) {
  const [selectedIncident, setSelectedIncident] = useState<SafetyIncidentCertificateData | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleOpen = (inc: (typeof safetyIncidents)[0]) => {
    const data: SafetyIncidentCertificateData = {
      ...inc,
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
    setSelectedIncident(data);
    setIsOpen(true);
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xs overflow-hidden">
      
      {/* CARD HEADER */}
      <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/60 dark:bg-slate-800/40">
        <div className="flex items-center gap-2.5">
          <span className="p-2 bg-red-100 dark:bg-red-950/70 text-red-700 dark:text-red-400 rounded-lg">
            <ShieldAlert className="w-5 h-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                OSH Incident &amp; Accident Records (Model SAF-01)
              </h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300 font-mono font-bold">
                {safetyIncidents.length} Records
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-serif">
              የሥራ ላይ አደጋ እና ጉዳት መዝገብ (አዋጅ ቁጥር 1156/2019 ክፍል 7)
            </p>
          </div>
        </div>

        <Link
          href="/hse/incidents"
          className="text-xs font-semibold text-red-700 hover:text-red-800 dark:text-red-400 flex items-center gap-1 transition-colors"
        >
          <span>HSE Command Center</span>
          <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {/* CARD BODY */}
      <div className="p-6">
        {safetyIncidents.length === 0 ? (
          <div className="text-center py-6 text-slate-500 text-xs space-y-1">
            <ShieldAlert className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="font-medium text-slate-700 dark:text-slate-300">Clean OSH Record</p>
            <p className="text-[11px] text-slate-400">
              No site accidents, occupational injuries or near misses logged for this worker.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-semibold text-[10px] uppercase">
                <tr>
                  <th className="py-2.5 px-3">Serial</th>
                  <th className="py-2.5 px-3">Date &amp; Shift</th>
                  <th className="py-2.5 px-3">Site / Location</th>
                  <th className="py-2.5 px-3">Severity &amp; Injury</th>
                  <th className="py-2.5 px-3">LTI / Disability</th>
                  <th className="py-2.5 px-3">MoLS Status</th>
                  <th className="py-2.5 px-3 text-right">Certificate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {safetyIncidents.map((inc) => {
                  const sev = INCIDENT_SEVERITY_LEVELS[inc.severity] || INCIDENT_SEVERITY_LEVELS.NEAR_MISS;
                  const injury = INJURY_NATURE_CATEGORIES[inc.injuryNature];
                  const molsa = checkMoLSANotificationStatus(
                    new Date(inc.incidentDate),
                    inc.molsaNotified,
                    inc.molsaNoticeDate ? new Date(inc.molsaNoticeDate) : null
                  );

                  return (
                    <tr key={inc.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-3 font-mono font-bold text-red-900 dark:text-red-300">
                        {inc.incidentNo}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-slate-800 dark:text-slate-200 font-serif">
                          {inc.incidentDateEth}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {formatDeterministicDate(inc.incidentDate)} • {inc.shiftType}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 max-w-[150px]">
                        <div className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {inc.projectName || "General Yard"}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate" title={inc.exactLocation}>
                          {inc.exactLocation}
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold border ${sev.badgeClass}`}>
                          {sev.nameEn}
                        </span>
                        <div className="text-[10px] text-slate-500 font-serif mt-0.5">
                          {injury?.nameAm || inc.injuryNature}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        <div className="font-bold text-amber-700 dark:text-amber-400">
                          {inc.lostWorkDays}d Lost
                        </div>
                        {inc.disabilityPercentage ? (
                          <div className="text-[10px] text-red-700 font-bold">
                            {Number(inc.disabilityPercentage)}% Disab.
                          </div>
                        ) : null}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-block px-1.5 py-0.2 rounded text-[9px] font-bold border ${molsa.statusBadge.badgeClass}`}>
                          {molsa.statusBadge.labelEn}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          onClick={() => handleOpen(inc)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors shadow-xs"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>SAF-01</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MOUNTED REPORT MODAL */}
      <SafetyIncidentReportModal
        data={selectedIncident}
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      />

    </div>
  );
}
