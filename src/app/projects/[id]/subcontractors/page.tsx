import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Users,
  FileSignature,
  CheckCircle,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Building,
  Award,
  Star,
  Phone,
  DollarSign,
  Briefcase,
  HardHat,
  FileText,
  ArrowLeft,
  Clock,
  CheckCircle2,
} from "lucide-react";
import {
  AddSubContractorModal,
  RatePerformanceModal,
  SubContractorStatusButton,
  DeleteSubContractorButton,
} from "./SubContractorModals";

export default async function SubContractorsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = await params;

  const project = await prisma.project.findUnique({
    where: { id: resolvedParams.id },
    include: {
      subContractors: {
        include: {
          paymentCertificates: {
            orderBy: { certificateNo: "desc" },
          },
        },
        orderBy: { agreementDate: "desc" },
      },
    },
  });

  if (!project) {
    notFound();
  }

  // Aggregate metrics
  const totalSubcontractors = project.subContractors.length;
  const activeSubcontractors = project.subContractors.filter(
    (sc) => sc.status === "ACTIVE"
  ).length;

  const totalContractCeiling = project.subContractors.reduce(
    (acc, sc) => acc + (sc.contractSum ? Number(sc.contractSum) : 0),
    0
  );

  const allCertificates = project.subContractors.flatMap(
    (sc) => sc.paymentCertificates
  );

  const totalCertifiedAmount = allCertificates.reduce(
    (acc, cert) => acc + Number(cert.amount),
    0
  );

  const paidCertifiedAmount = allCertificates
    .filter((c) => c.status === "PAID")
    .reduce((acc, c) => acc + Number(c.amount), 0);

  const pendingCertifiedAmount = allCertificates
    .filter((c) => c.status === "PENDING" || c.status === "APPROVED")
    .reduce((acc, c) => acc + Number(c.amount), 0);

  const ratedCount = project.subContractors.filter(
    (sc) => sc.performanceRating !== null && sc.performanceRating !== undefined
  ).length;

  const avgRating =
    ratedCount > 0
      ? (
          project.subContractors.reduce(
            (acc, sc) => acc + (sc.performanceRating || 0),
            0
          ) / ratedCount
        ).toFixed(1)
      : "N/A";

  const adequateManpowerCount = project.subContractors.filter(
    (sc) => sc.adequateManpower === true
  ).length;

  return (
    <div className="space-y-8 pb-12">
      {/* Breadcrumb Navigation & Header */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Link
            href={`/projects/${project.id}`}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to {project.name}
          </Link>
          <span className="text-gray-400 dark:text-slate-600 text-xs">/</span>
          <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
            Commercial & Subcontract Oversight
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                  Subcontractor Master & Performance Register
                </h1>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Project: <span className="font-semibold text-gray-800 dark:text-gray-200">{project.name}</span> | Trade Prequalification (PA-SQA) & Payment Certification (PA-PP)
                </p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Link
              href={`/contracts`}
              className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
            >
              <Briefcase className="w-3.5 h-3.5 mr-1.5 text-gray-500" />
              Contracts Master
            </Link>
            <AddSubContractorModal projectId={project.id} />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Subcontract Committed
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-lg text-blue-600 dark:text-blue-400">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-gray-900 dark:text-white font-mono">
              {totalContractCeiling > 0
                ? `${totalContractCeiling.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`
                : "0 ETB"}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Across <span className="font-semibold text-gray-700 dark:text-gray-300">{totalSubcontractors}</span> trade partners ({activeSubcontractors} active)
            </p>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Certified Disbursed
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono">
              {paidCertifiedAmount.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Pending payment: <span className="font-semibold font-mono text-amber-600 dark:text-amber-400">{pendingCertifiedAmount.toLocaleString()} ETB</span>
            </p>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Avg Quality Rating
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/60 rounded-lg text-amber-600 dark:text-amber-400">
              <Star className="w-4 h-4 fill-amber-500" />
            </div>
          </div>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-extrabold text-gray-900 dark:text-white font-mono">
                {avgRating}
              </span>
              <span className="text-xs text-gray-500">/ 5.0</span>
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              EBCS workmanship & spec conformance score
            </p>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
              Manpower Mobilized
            </span>
            <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-lg text-purple-600 dark:text-purple-400">
              <HardHat className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 font-mono">
              {totalSubcontractors > 0
                ? `${Math.round((adequateManpowerCount / totalSubcontractors) * 100)}%`
                : "100%"}
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              {adequateManpowerCount} of {totalSubcontractors} trade crews fully mobilized
            </p>
          </div>
        </div>
      </div>

      {/* Subcontractors List */}
      <div className="space-y-6">
        {project.subContractors.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-xs">
            <div className="w-12 h-12 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              No Subcontractors Prequalified Yet
            </h3>
            <p className="mt-1.5 text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              Onboard trade partners for specialized earthworks, reinforcement fixing, concrete pouring, or MEP installations to initiate interim payment valuations.
            </p>
            <div className="mt-5">
              <AddSubContractorModal projectId={project.id} />
            </div>
          </div>
        ) : (
          project.subContractors.map((sc) => {
            const scCertTotal = sc.paymentCertificates.reduce(
              (acc, c) => acc + Number(c.amount),
              0
            );
            const scPaidTotal = sc.paymentCertificates
              .filter((c) => c.status === "PAID")
              .reduce((acc, c) => acc + Number(c.amount), 0);

            return (
              <div
                key={sc.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs overflow-hidden transition-all duration-150 hover:border-gray-300 dark:hover:border-slate-700"
              >
                {/* Header Strip */}
                <div className="px-5 py-4 bg-gray-50/80 dark:bg-slate-950/80 border-b border-gray-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="p-1.5 bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300 rounded-lg">
                        <Users className="w-4 h-4" />
                      </span>
                      <h3 className="text-base font-bold text-gray-900 dark:text-white">
                        {sc.name}
                      </h3>
                      <span className="px-2 py-0.5 text-xs font-semibold rounded-md bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
                        {sc.trade}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-md uppercase tracking-wider ${
                          sc.status === "ACTIVE"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                            : sc.status === "COMPLETED"
                            ? "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border border-purple-200 dark:border-purple-800"
                            : "bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-300 border border-red-200 dark:border-red-800"
                        }`}
                      >
                        {sc.status}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-gray-500 dark:text-gray-400 pt-1">
                      {sc.tinNumber ? (
                        <span className="inline-flex items-center gap-1 font-mono text-gray-700 dark:text-gray-300">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                          TIN: {sc.tinNumber}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                          <AlertCircle className="w-3.5 h-3.5" />
                          No TIN (Subject to 30% WHT)
                        </span>
                      )}

                      {sc.contactPerson && (
                        <span className="inline-flex items-center gap-1">
                          <Building className="w-3.5 h-3.5 text-gray-400" />
                          {sc.contactPerson}
                        </span>
                      )}

                      {sc.contactPhone && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3.5 h-3.5 text-gray-400" />
                          {sc.contactPhone}
                        </span>
                      )}

                      {sc.agreementDate && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          Agreement: {new Date(sc.agreementDate).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions & Rating Badge */}
                  <div className="flex items-center gap-2.5 self-start md:self-center">
                    <div className="flex items-center gap-1 bg-amber-50 dark:bg-amber-950/40 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-900/60">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                        {sc.performanceRating || 4}/5
                      </span>
                    </div>

                    <RatePerformanceModal subContractor={sc} projectId={project.id} />
                    <SubContractorStatusButton
                      subContractorId={sc.id}
                      projectId={project.id}
                      currentStatus={sc.status}
                    />
                    <DeleteSubContractorButton
                      subContractorId={sc.id}
                      projectId={project.id}
                      name={sc.name}
                    />
                  </div>
                </div>

                {/* Subcontract Financial & Quality Summary */}
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-gray-50/40 dark:bg-slate-900/40 border-b border-gray-100 dark:border-slate-800/80 text-xs">
                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                      Subcontract Sum Ceiling
                    </span>
                    <span className="text-sm font-bold font-mono text-gray-900 dark:text-white">
                      {sc.contractSum
                        ? `${Number(sc.contractSum).toLocaleString()} ETB`
                        : "Not Capped"}
                    </span>
                  </div>

                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                      Total Certified (IPC)
                    </span>
                    <span className="text-sm font-bold font-mono text-blue-600 dark:text-blue-400">
                      {scCertTotal.toLocaleString()} ETB
                    </span>
                    {sc.contractSum && (
                      <span className="text-[10px] text-gray-400 ml-1.5">
                        ({Math.round((scCertTotal / Number(sc.contractSum)) * 100)}% utilized)
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                      Disbursed / Paid
                    </span>
                    <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                      {scPaidTotal.toLocaleString()} ETB
                    </span>
                  </div>

                  <div>
                    <span className="text-gray-400 uppercase font-semibold text-[10px] tracking-wider block mb-0.5">
                      Workmanship Quality
                    </span>
                    <span
                      className={`inline-block font-semibold px-2 py-0.5 rounded text-[10px] ${
                        sc.qualityOfWork === "EXCELLENT"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                          : sc.qualityOfWork === "GOOD"
                          ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                      }`}
                    >
                      {sc.qualityOfWork || "GOOD"}
                    </span>
                    {sc.adequateManpower !== false ? (
                      <span className="ml-2 text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        ✓ Adequate Labor
                      </span>
                    ) : (
                      <span className="ml-2 text-[10px] text-red-600 dark:text-red-400 font-semibold">
                        ⚠ Understaffed
                      </span>
                    )}
                  </div>
                </div>

                {sc.evaluationNotes && (
                  <div className="px-5 py-2.5 bg-amber-50/50 dark:bg-amber-950/20 border-b border-gray-100 dark:border-slate-800 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                    <span className="font-semibold shrink-0">Engineer Evaluation:</span>
                    <span>{sc.evaluationNotes}</span>
                  </div>
                )}

                {/* Payment Certificates (IPCs) Section */}
                <div className="p-5">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <FileSignature className="w-4 h-4 text-gray-500" />
                      <h4 className="text-xs font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">
                        Interim Payment Certificates (IPCs)
                      </h4>
                      <span className="text-[10px] font-mono bg-gray-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-gray-600 dark:text-gray-400">
                        {sc.paymentCertificates.length} Issued
                      </span>
                    </div>

                    <Link
                      href={`/projects/${project.id}/subcontractors/new-cert?subContractorId=${sc.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-1 rounded-lg border border-blue-200 dark:border-blue-900/60 transition-colors"
                    >
                      + Generate IPC Valuation
                    </Link>
                  </div>

                  {sc.paymentCertificates.length === 0 ? (
                    <div className="py-4 text-center text-xs text-gray-400 italic bg-gray-50/50 dark:bg-slate-950/40 rounded-xl border border-dashed border-gray-200 dark:border-slate-800">
                      No interim payment certificates generated yet for {sc.name}.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-slate-800">
                      <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 text-xs">
                        <thead className="bg-gray-50 dark:bg-slate-950 text-gray-500 dark:text-gray-400 font-semibold uppercase text-[10px] tracking-wider">
                          <tr>
                            <th className="px-3.5 py-2.5 text-left">Cert Number</th>
                            <th className="px-3.5 py-2.5 text-left">Description of Works</th>
                            <th className="px-3.5 py-2.5 text-right">Valuation Qty</th>
                            <th className="px-3.5 py-2.5 text-right">Unit Rate</th>
                            <th className="px-3.5 py-2.5 text-right">Amount (ETB)</th>
                            <th className="px-3.5 py-2.5 text-center">Status</th>
                            <th className="px-3.5 py-2.5 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                          {sc.paymentCertificates.map((pc) => (
                            <tr
                              key={pc.id}
                              className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition-colors"
                            >
                              <td className="px-3.5 py-2.5 whitespace-nowrap font-mono font-bold text-gray-900 dark:text-white">
                                {pc.certificateNo}
                              </td>
                              <td className="px-3.5 py-2.5 text-gray-600 dark:text-gray-300 max-w-xs truncate">
                                {pc.description}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-gray-500">
                                {pc.currentQty ? Number(pc.currentQty).toLocaleString() : "-"}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono text-gray-500">
                                {pc.rate ? `${Number(pc.rate).toLocaleString()} ETB` : "-"}
                              </td>
                              <td className="px-3.5 py-2.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                                {Number(pc.amount).toLocaleString()} ETB
                              </td>
                              <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    pc.status === "PAID"
                                      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                      : pc.status === "APPROVED"
                                      ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                      : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                  }`}
                                >
                                  {pc.status}
                                </span>
                              </td>
                              <td className="px-3.5 py-2.5 text-center whitespace-nowrap">
                                <Link
                                  href={`/contracts/certificates/${pc.id}`}
                                  className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline font-semibold"
                                  title="View & Print Official IPC"
                                >
                                  View IPC
                                  <ExternalLink className="w-3 h-3 opacity-60" />
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Statutory & FIDIC Subcontract Standards Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-purple-50 dark:bg-purple-950/60 rounded-xl text-purple-600 dark:text-purple-400">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              FIDIC & Ethiopian PPPA Subcontract Administration Standards
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Regulatory compliance guidelines under FIDIC Subcontract (2011/Red Book) and PPPA Directive No. 433/2021
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              1. 30% Subcontracting Threshold (PPPA Art. 48)
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Main contractor TNT may subcontract specialized works up to a maximum cumulative limit of 30% of original contract value, requiring prior Engineer approval.
            </p>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              2. MoREV Withholding Tax (WHT) Deductions
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Subcontractors with validated 10-digit TINs are subject to standard 2% WHT deduction on gross payments; unverified trades are subject to statutory 30% withholding.
            </p>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              3. FIDIC Back-to-Back Liabilities & Retentions
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Subcontractor payment certificates are subject to 5% retention mirroring main contract terms, releasable upon issuance of Taking-Over Certificate (TOC) and DLP expiry.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

