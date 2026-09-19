import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  HeartPulse,
  Stethoscope,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Building,
  DollarSign,
  UserCheck,
  ShieldAlert,
  ShieldCheck,
  Phone,
  MapPin,
} from "lucide-react";
import {
  LodgeClaimModal,
  AdjudicateClaimModal,
  AddFacilityModal,
} from "./HealthModals";

export const dynamic = "force-dynamic";

export default async function HealthAndSafetyPage() {
  const [facilities, claims, employees] = await Promise.all([
    prisma.healthFacility.findMany({
      include: {
        medicalClaims: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.medicalClaim.findMany({
      include: {
        employee: true,
        facility: true,
      },
      orderBy: { filingDate: "desc" },
    }),
    prisma.employee.findMany({
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeCode: true,
        department: true,
      },
      orderBy: { firstName: "asc" },
    }),
  ]);

  const employeeOptions = employees.map((e) => ({
    id: e.id,
    name: `${e.firstName} ${e.lastName}`,
    code: e.employeeCode,
    department: e.department,
  }));

  const facilityOptions = facilities.map((f) => ({
    id: f.id,
    name: f.name,
    type: f.type,
  }));

  const totalClaims = claims.length;
  const accidentCount = claims.filter((c) => c.claimType === "WORKPLACE_ACCIDENT").length;
  const totalApprovedETB = claims.reduce((acc, c) => acc + Number(c.amountApproved || 0), 0);
  const pendingReviewCount = claims.filter(
    (c) => c.status === "SUBMITTED" || c.status === "UNDER_REVIEW"
  ).length;

  return (
    <div className="space-y-8 pb-12">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 dark:text-white tracking-tight flex items-center gap-3">
            <span className="p-2 rounded-xl bg-red-600 text-white shadow-md shadow-red-500/20">
              <HeartPulse className="w-6 h-6" />
            </span>
            Occupational Health, Safety & Medical Claims (GS-SH)
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            TNT Construction & Trading • Labour Proclamation No. 1156/2019 Workplace Safety & Medical Subsidies
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <AddFacilityModal />
          <LodgeClaimModal employees={employeeOptions} facilities={facilityOptions} />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Total Medical Claims
            </p>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white mt-1">{totalClaims}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Lodge filings & records</p>
          </div>
          <div className="p-3 bg-red-50 dark:bg-red-950/50 text-red-600 rounded-xl">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider">
              Workplace Injuries (OSHA)
            </p>
            <h3 className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">{accidentCount}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Site incidents recorded</p>
          </div>
          <div className="p-3 bg-amber-50 dark:bg-amber-950/50 text-amber-600 rounded-xl">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
              Settlements Approved
            </p>
            <h3 className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
              {(totalApprovedETB / 1000).toFixed(1)} <span className="text-sm font-bold text-gray-500">k ETB</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              {totalApprovedETB.toLocaleString()} ETB paid out
            </p>
          </div>
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">
              Healthcare Network
            </p>
            <h3 className="text-2xl font-black text-blue-600 dark:text-blue-400 mt-1">{facilities.length}</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Hospitals, clinics & insurers</p>
          </div>
          <div className="p-3 bg-blue-50 dark:bg-blue-950/50 text-blue-600 rounded-xl">
            <Stethoscope className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Grid: Claims Ledger & Facility Directory */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Medical Claims Ledger */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <FileText className="w-4 h-4 text-red-600" />
                Claims, Medical Subsidies & Incident Register
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Adjudicated reimbursement claims and site injury filings
              </p>
            </div>
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              {claims.length} Records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
              <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4 text-left">Claim # & Dates</th>
                  <th className="py-3 px-4 text-left">Employee</th>
                  <th className="py-3 px-4 text-left">Facility & Type</th>
                  <th className="py-3 px-4 text-right">Financials (Claimed / Approved)</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800 bg-white dark:bg-slate-900 text-gray-700 dark:text-gray-300">
                {claims.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-gray-500 dark:text-gray-400">
                      No claims lodged yet.
                    </td>
                  </tr>
                ) : (
                  claims.map((claim) => {
                    const isAccident = claim.claimType === "WORKPLACE_ACCIDENT";
                    const isApproved = claim.status === "APPROVED";
                    const isRejected = claim.status === "REJECTED";

                    return (
                      <tr key={claim.id} className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 rounded border border-blue-200 dark:border-blue-900">
                            {claim.claimNumber}
                          </span>
                          <div className="text-[10px] text-gray-400 mt-1">
                            Incident: {claim.incidentDate.toLocaleDateString()}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            Filed: {claim.filingDate.toLocaleDateString()}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-gray-900 dark:text-white flex items-center gap-1">
                            <UserCheck className="w-3.5 h-3.5 text-gray-400" />
                            {claim.employee.firstName} {claim.employee.lastName}
                          </div>
                          <div className="text-[11px] text-gray-400 uppercase font-mono">
                            {claim.employee.employeeCode} • {claim.employee.department}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-medium text-gray-900 dark:text-white">
                            {claim.facility.name}
                          </div>
                          <span
                            className={`inline-block mt-0.5 text-[10px] px-1.5 py-0.2 rounded font-bold uppercase ${
                              isAccident
                                ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                                : "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                            }`}
                          >
                            {claim.claimType.replace("_", " ")}
                          </span>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 max-w-xs line-clamp-2">
                            {claim.description}
                          </p>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="font-mono font-bold text-gray-900 dark:text-white">
                            {Number(claim.amountClaimed).toLocaleString()} ETB
                          </div>
                          {claim.amountApproved !== null && (
                            <div className="text-[11px] font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                              Appr: {Number(claim.amountApproved).toLocaleString()} ETB
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <span
                            className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                              isApproved
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : isRejected
                                ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300"
                                : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 animate-pulse"
                            }`}
                          >
                            {claim.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <AdjudicateClaimModal
                            claimId={claim.id}
                            claimNumber={claim.claimNumber}
                            employeeName={`${claim.employee.firstName} ${claim.employee.lastName}`}
                            claimedAmount={Number(claim.amountClaimed)}
                            currentStatus={claim.status}
                          />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Approved Healthcare Facilities Directory */}
        <div className="bg-white dark:bg-slate-900 shadow-xs border border-gray-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center pb-3 border-b border-gray-100 dark:border-slate-800">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-blue-600" />
              Approved Medical Network
            </h3>
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
              {facilities.length} Centers
            </span>
          </div>

          <div className="space-y-3">
            {facilities.map((facility) => (
              <div
                key={facility.id}
                className="p-3.5 bg-gray-50/70 dark:bg-slate-950/60 rounded-xl border border-gray-100 dark:border-slate-800/80 hover:border-blue-200 transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-xs font-bold text-gray-900 dark:text-white leading-snug">
                      {facility.name}
                    </h4>
                    <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">
                      {facility.facilityCode}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                      facility.type === "HOSPITAL"
                        ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300"
                        : facility.type === "INSURER"
                        ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300"
                        : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300"
                    }`}
                  >
                    {facility.type}
                  </span>
                </div>

                <div className="mt-2 space-y-1 text-[11px] text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span className="truncate">{facility.location}</span>
                  </div>
                  {facility.contactNumber && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="font-mono">{facility.contactNumber}</span>
                    </div>
                  )}
                </div>

                <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-slate-800 flex justify-between items-center text-[10px] font-semibold text-gray-400">
                  <span>{facility.medicalClaims.length} Claims Handled</span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-bold uppercase">
                    ACTIVE PARTNER
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Statutory Labour Proclamation OSH Reference Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden shadow-xs">
        <div className="p-6 border-b border-gray-100 dark:border-slate-800 flex items-center gap-3">
          <div className="p-2.5 bg-red-50 dark:bg-red-950/50 text-red-600 rounded-xl">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Ethiopian Labour Proclamation No. 1156/2019: Occupational Health & Workplace Injury Rules
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Statutory Employer Obligations for Construction Site Health, Emergency First Aid & Workers' Compensation
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-gray-50 dark:bg-slate-950 border-b border-gray-200 dark:border-slate-800 text-gray-600 dark:text-gray-400 uppercase font-semibold">
              <tr>
                <th className="py-3 px-4">Proclamation Section</th>
                <th className="py-3 px-4">Incident Category</th>
                <th className="py-3 px-4 text-center">Employer Liability</th>
                <th className="py-3 px-6">Mandated Compensation & Healthcare Coverage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800 text-gray-700 dark:text-gray-300">
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-mono font-bold text-red-600">Articles 95 – 101</td>
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Workplace Injury / Site Incident</td>
                <td className="py-3 px-4 text-center font-semibold text-emerald-600 dark:text-emerald-400">100% Comprehensive</td>
                <td className="py-3 px-6">
                  Employer covers 100% of emergency surgical, medical, pharmaceutical, and orthopedic appliance expenses.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-mono font-bold text-amber-600">Articles 105 – 108</td>
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Temporary Incapacity Wages</td>
                <td className="py-3 px-4 text-center font-semibold text-blue-600">Tiered Wage Support</td>
                <td className="py-3 px-6">
                  100% basic salary for the first 3 months; 75% for months 4–6; 50% for months 7–12 during medical leave.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-mono font-bold text-purple-600">Articles 109 – 111</td>
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">Permanent Disability Assessment</td>
                <td className="py-3 px-4 text-center font-semibold text-purple-600">EIC Insurance Schedule</td>
                <td className="py-3 px-6">
                  Lump-sum compensation assessed by certified Ministry Medical Board, disbursed through EIC insurance.
                </td>
              </tr>
              <tr className="hover:bg-gray-50 dark:hover:bg-slate-800/50">
                <td className="py-3 px-4 font-mono font-bold text-blue-600">TNT Company Policy</td>
                <td className="py-3 px-4 font-bold text-gray-900 dark:text-white">General Outpatient Health Subsidy</td>
                <td className="py-3 px-4 text-center font-semibold text-gray-600 dark:text-gray-300">Co-Pay Policy</td>
                <td className="py-3 px-6">
                  70% reimbursement for non-occupational consultations and prescriptions up to standard annual allowance.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
