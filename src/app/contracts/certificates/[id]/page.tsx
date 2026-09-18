import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2 } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";

export default async function CertificateDetailPage({
  params
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params;

  const cert = await prisma.paymentCertificate.findUnique({
    where: { id },
    include: {
      subContractor: {
        include: {
          project: true
        }
      }
    }
  });

  if (!cert) {
    notFound();
  }

  const prevQty = Number(cert.previousQty);
  const currQty = Number(cert.currentQty);
  const totalQty = prevQty + currQty;
  const rate = Number(cert.rate);

  const prevVal = prevQty * rate;
  const currVal = currQty * rate;
  const totalVal = totalQty * rate;

  const retentionRate = 0.05; // 5% retention
  const retentionDeduction = currVal * retentionRate;
  const netPayable = currVal - retentionDeduction;

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Action Bar - Hidden in Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href={`/projects/${cert.subContractor.projectId}/subcontractors`}
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Subcontractors
        </Link>
        <div className="flex items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
              cert.status === "APPROVED"
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : cert.status === "PAID"
                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            }`}
          >
            Status: {cert.status}
          </span>
          <PrintButton label="Print Interim Payment Certificate (IPC)" />
        </div>
      </div>

      {/* Official Printable Sheet */}
      <div className="bg-white dark:bg-slate-900 shadow-xl rounded-xl border border-gray-200 dark:border-slate-800 p-8 sm:p-12 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black">
        {/* Company Header */}
        <div className="border-b-2 border-gray-900 dark:border-white pb-6 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Building2 className="w-8 h-8 text-blue-600 print:text-black" />
                <span className="text-2xl font-black tracking-tight text-gray-900 dark:text-white print:text-black">
                  TNT CONSTRUCTION & TRADING
                </span>
              </div>
              <p className="text-xs text-gray-600 dark:text-gray-400 print:text-gray-600 font-medium tracking-wide mt-1">
                ENGINEERING, PROCUREMENT & CONSTRUCTION MANAGEMENT
              </p>
            </div>
            <div className="text-left sm:text-right text-xs text-gray-600 dark:text-gray-400 print:text-gray-600 space-y-0.5">
              <p>
                <strong className="text-gray-900 dark:text-white print:text-black">Contract Admin Division</strong>
              </p>
              <p>Addis Ababa Head Office, Ethiopia</p>
              <p>Standard FIDIC / MoWUD Form of Subcontract</p>
            </div>
          </div>

          <div className="mt-6 text-center">
            <h2 className="text-lg font-bold tracking-wider text-gray-900 dark:text-white print:text-black uppercase border-y border-gray-200 dark:border-slate-800 print:border-gray-400 py-1.5 inline-block px-8">
              INTERIM PAYMENT CERTIFICATE (IPC)
            </h2>
          </div>
        </div>

        {/* Certificate & Subcontractor Metadata */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 text-xs">
          <div className="bg-gray-50 dark:bg-slate-950/50 print:bg-transparent rounded-lg p-4 border border-gray-200 dark:border-slate-800 print:border-gray-300">
            <h3 className="font-bold text-gray-900 dark:text-white print:text-black uppercase text-[11px] tracking-wider mb-2 text-blue-700 dark:text-blue-400 print:text-black">
              Subcontractor Information
            </h3>
            <div className="space-y-1 text-gray-700 dark:text-gray-300 print:text-black">
              <p className="font-semibold text-sm text-gray-900 dark:text-white print:text-black">
                {cert.subContractor.name}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Specialized Trade:</span> {cert.subContractor.trade}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Agreement Date:</span>{" "}
                {cert.subContractor.agreementDate.toLocaleDateString()}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Contract Status:</span> {cert.subContractor.status}
              </p>
            </div>
          </div>

          <div className="bg-gray-50 dark:bg-slate-950/50 print:bg-transparent rounded-lg p-4 border border-gray-200 dark:border-slate-800 print:border-gray-300">
            <h3 className="font-bold text-gray-900 dark:text-white print:text-black uppercase text-[11px] tracking-wider mb-2 text-blue-700 dark:text-blue-400 print:text-black">
              Project & Certificate Reference
            </h3>
            <div className="space-y-1 text-gray-700 dark:text-gray-300 print:text-black">
              <p>
                <span className="text-gray-500 print:text-gray-600">Certificate No:</span>{" "}
                <strong className="text-gray-900 dark:text-white print:text-black">{cert.certificateNo}</strong>
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Project Name:</span>{" "}
                {cert.subContractor.project.name} ({cert.subContractor.project.code})
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Site Location:</span>{" "}
                {cert.subContractor.project.location || "Addis Ababa Project Site"}
              </p>
              <p>
                <span className="text-gray-500 print:text-gray-600">Valuation Date:</span>{" "}
                {new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
              </p>
            </div>
          </div>
        </div>

        {/* Cumulative Engineering Measurement Schedule */}
        <div className="mb-8 border border-gray-200 dark:border-slate-800 print:border-gray-400 rounded-lg overflow-hidden">
          <div className="px-4 py-2 bg-gray-50 dark:bg-slate-950/80 border-b border-gray-200 dark:border-slate-800 font-semibold text-xs text-gray-800 dark:text-gray-200">
            Bill of Quantities (BoQ) Measurement & Valuation Schedule
          </div>
          <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 print:divide-gray-400 text-xs">
            <thead className="bg-gray-100 dark:bg-slate-950 print:bg-gray-100 text-gray-900 dark:text-white print:text-black">
              <tr>
                <th className="py-2.5 px-3 text-left font-bold">Item Description</th>
                <th className="py-2.5 px-3 text-center font-bold">Unit</th>
                <th className="py-2.5 px-3 text-right font-bold">Contract Rate</th>
                <th className="py-2.5 px-3 text-right font-bold">Previous Qty</th>
                <th className="py-2.5 px-3 text-right font-bold">Current Qty</th>
                <th className="py-2.5 px-3 text-right font-bold">Cumulative Qty</th>
                <th className="py-2.5 px-3 text-right font-bold">Gross Executed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800 print:divide-gray-300 text-gray-800 dark:text-gray-200 print:text-black">
              <tr>
                <td className="py-3 px-3 font-medium">{cert.description}</td>
                <td className="py-3 px-3 text-center uppercase">{cert.unit}</td>
                <td className="py-3 px-3 text-right font-mono">{rate.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</td>
                <td className="py-3 px-3 text-right font-mono">{prevQty.toLocaleString()}</td>
                <td className="py-3 px-3 text-right font-mono font-semibold text-blue-600 print:text-black">{currQty.toLocaleString()}</td>
                <td className="py-3 px-3 text-right font-mono font-bold">{totalQty.toLocaleString()}</td>
                <td className="py-3 px-3 text-right font-mono font-bold">{totalVal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Valuation & Deductions Breakdown */}
        <div className="flex justify-end mb-8 text-xs">
          <div className="w-full sm:w-96 space-y-2 border-t border-gray-200 dark:border-slate-800 print:border-gray-300 pt-3">
            <div className="flex justify-between text-gray-600 dark:text-gray-400 print:text-gray-600">
              <span>Cumulative Value of Work to Date:</span>
              <span className="font-mono font-medium text-gray-900 dark:text-white print:text-black">
                {totalVal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
            <div className="flex justify-between text-gray-600 dark:text-gray-400 print:text-gray-600">
              <span>Less: Previous Certified Payment:</span>
              <span className="font-mono font-medium text-gray-900 dark:text-white print:text-black">
                ({prevVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}) ETB
              </span>
            </div>
            <div className="flex justify-between font-semibold text-gray-900 dark:text-white print:text-black border-t border-dashed border-gray-300 dark:border-slate-700 pt-1.5">
              <span>Gross Valuation of Current Work:</span>
              <span className="font-mono">
                {currVal.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
            <div className="flex justify-between text-rose-600 print:text-black">
              <span>Less: 5% Retention Guarantee Withholding:</span>
              <span className="font-mono">
                ({retentionDeduction.toLocaleString(undefined, { minimumFractionDigits: 2 })}) ETB
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold border-t-2 border-gray-900 dark:border-white print:border-black pt-2 text-gray-900 dark:text-white print:text-black">
              <span>Net Amount Due for Payment:</span>
              <span className="font-mono text-emerald-600 print:text-black">
                {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
              </span>
            </div>
          </div>
        </div>

        {/* Formal Certification Statement */}
        <div className="mb-10 p-3.5 bg-gray-50 dark:bg-slate-950/40 print:bg-transparent rounded-lg border border-gray-200 dark:border-slate-800 print:border-gray-300 text-[11px] text-gray-600 dark:text-gray-400 print:text-gray-600">
          <p className="font-semibold text-gray-800 dark:text-gray-200 print:text-black mb-1">
            Resident Engineer's Certification:
          </p>
          <p>
            I hereby certify that the physical work detailed above has been satisfactorily executed in compliance with standard contract drawings, specifications, and approved quality standards. The quantities claimed have been jointly measured on site.
          </p>
        </div>

        {/* Multi-Party Sign-off Matrix */}
        <div className="grid grid-cols-4 gap-4 pt-6 border-t-2 border-gray-300 dark:border-slate-700 print:border-gray-400 text-center text-xs">
          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Site Measurement</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Site Engineer</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Checked Quantities</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Rate Verification</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Quantity Surveyor</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Valuation Certified</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Site Recommendation</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Project Manager</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Recommended for Pay</p>
          </div>

          <div>
            <div className="h-16 border-b border-gray-400 dark:border-slate-600 print:border-black flex items-end justify-center pb-1">
              <span className="text-[10px] text-gray-400 italic">Corporate Stamp</span>
            </div>
            <p className="font-bold text-gray-900 dark:text-white print:text-black mt-1.5">Finance Director</p>
            <p className="text-[10px] text-gray-500 dark:text-gray-400 print:text-gray-600">Final Disbursement</p>
          </div>
        </div>
      </div>
    </div>
  );
}
