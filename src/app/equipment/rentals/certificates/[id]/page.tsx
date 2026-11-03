import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import {
  ArrowLeft,
  CreditCard,
  FileCheck2,
  ExternalLink,
  ShieldCheck,
  Building2,
  Truck,
  Gauge,
  Calendar,
  FileText,
  BadgeCheck,
} from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { amountToBirrWords } from "@/lib/numberToWords";

export default async function EquipmentPaymentCertificateDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const cert = await prisma.equipmentPaymentCertificate.findFirst({
    where: {
      OR: [{ id }, { certificateNo: id }],
    },
    include: {
      paymentVoucher: true,
      agreement: {
        include: {
          project: true,
          equipment: true,
          paymentCertificates: {
            orderBy: { certificateDate: "asc" },
            select: {
              id: true,
              certificateNo: true,
              certificateDate: true,
              certificateDateEth: true,
              workingHours: true,
              grossAmount: true,
              advanceRecoveryAmount: true,
              netPayable: true,
              status: true,
            },
          },
        },
      },
    },
  });

  if (!cert) {
    notFound();
  }

  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (userId && cert.agreement?.projectId) {
    const hasAccess = await checkUserProjectAccess(userId, cert.agreement.projectId, "EQUIPMENT_REQUESTS");
    if (!hasAccess) {
      redirect("/unauthorized");
    }
  }

  const agreement = cert.agreement;
  const project = agreement.project;
  const equipment = agreement.equipment;

  const workingHours = Number(cert.workingHours);
  const hourlyRate = Number(cert.agreedHourlyRate);
  const grossAmount = Number(cert.grossAmount);
  const advanceRecoveryAmount = Number(cert.advanceRecoveryAmount);
  const fuelDeductions = Number(cert.fuelDeductions);
  const otherDeductions = Number(cert.otherDeductions);
  const totalDeductions = advanceRecoveryAmount + fuelDeductions + otherDeductions;
  const netBeforeTax = Number(cert.netBeforeTax);
  const vatAmount = Number(cert.vatAmount);
  const whtAmount = Number(cert.whtAmount);
  const whtRate = Number(agreement.whtRate) || 3.0;
  const netPayable = Number(cert.netPayable);

  const totalAdvancePool = Number(agreement.advancePaymentAmount);
  const advanceBalanceBefore = Number(cert.advanceBalanceBefore);
  const advanceBalanceAfter = Number(cert.advanceBalanceAfter);
  const advanceRecoveryPercent = Number(cert.advanceRecoveryRatePercent);

  // Sibling certificates for audit breakdown
  const priorCertificates = agreement.paymentCertificates.filter(
    (c) => c.id !== cert.id
  );

  const amountWords = amountToBirrWords(netPayable);

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-16">
      {/* Top Action Bar (Hidden when printed) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href="/equipment/rentals?tab=certificates"
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Equipment Rentals &amp; EPCs
        </Link>
        <div className="flex flex-wrap items-center gap-2.5">
          {cert.paymentVoucher && (
            <Link
              href={`/finance/payables?search=${encodeURIComponent(cert.paymentVoucher.voucherNo)}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white rounded-md text-xs font-semibold shadow-xs transition-colors"
              title="View Linked Accounts Payable Voucher"
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>AP Voucher: {cert.paymentVoucher.voucherNo} 💳</span>
            </Link>
          )}

          <Link
            href={`/equipment/rentals?tab=agreements&search=${encodeURIComponent(agreement.agreementNo)}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300 rounded-md text-xs font-semibold border border-blue-200 dark:border-blue-900 transition-colors"
            title="Inspect Governing Agreement"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Agreement: {agreement.agreementNo}</span>
          </Link>

          <Link
            href={`/equipment?search=${encodeURIComponent(agreement.equipmentCode || agreement.plateNumber || agreement.equipmentName)}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 rounded-md text-xs font-semibold border border-emerald-200 dark:border-emerald-900 transition-colors"
            title="View Machinery Master Record"
          >
            <Truck className="w-3.5 h-3.5" />
            <span>Asset: {agreement.equipmentCode || agreement.plateNumber || "Machinery"}</span>
          </Link>

          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
              cert.status === "APPROVED" || cert.status === "PAID"
                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                : cert.status === "CERTIFIED"
                ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
            }`}
          >
            Status: {cert.status}
          </span>

          <PrintButton
            label="Print EPC-01 Certificate"
            className="bg-[#1e293b] hover:bg-[#0f172a] text-white font-semibold px-4 py-2 rounded-lg shadow-sm"
          />
        </div>
      </div>

      {/* ISO / FIDIC Standard Printable Sheet (Model EPC-01) */}
      <div className="bg-white text-black p-6 sm:p-10 shadow-xl rounded-xl border border-gray-300 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black">
        {/* Top Header Box: 3 Columns with solid black border */}
        <div className="border-2 border-black flex mb-4">
          {/* Column 1: Vector Logo & Company Name */}
          <div className="w-40 sm:w-48 border-r-2 border-black p-3 flex flex-col items-center justify-center text-center shrink-0">
            {/* Corporate Crane and Bridge Logo */}
            <svg
              className="w-16 h-16"
              viewBox="0 0 100 100"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="50"
                cy="50"
                r="46"
                stroke="#1d4ed8"
                strokeWidth="4"
                fill="white"
              />
              <path
                d="M 22 36 L 78 36 M 38 36 L 38 18 L 62 36 M 38 18 L 26 36"
                stroke="#1d4ed8"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M 72 36 L 72 44"
                stroke="#1d4ed8"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <path
                d="M 20 76 L 80 76 L 80 54 Q 50 46 20 54 Z"
                fill="#dc2626"
              />
              <rect x="27" y="58" width="3.5" height="18" fill="white" rx="1" />
              <rect x="36" y="56" width="3.5" height="20" fill="white" rx="1" />
              <rect x="45" y="54" width="3.5" height="22" fill="white" rx="1" />
              <rect x="54" y="54" width="3.5" height="22" fill="white" rx="1" />
              <rect x="63" y="56" width="3.5" height="20" fill="white" rx="1" />
              <rect x="72" y="58" width="3.5" height="18" fill="white" rx="1" />
            </svg>
            <span className="text-[11px] text-gray-700 font-medium mt-1">
              Company Name
            </span>
          </div>

          {/* Column 2: Bilingual Amharic & English Titles */}
          <div className="flex-1 p-3 flex flex-col items-center justify-center text-center">
            <div className="text-blue-600 font-bold text-sm sm:text-base tracking-wide">
              ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ
            </div>
            <div className="text-[#1a2b4c] font-bold text-base sm:text-lg mt-0.5">
              GENERAL CONTRACTOR &amp; ENGINEERING ENTERPRISE
            </div>
            <div className="text-black font-extrabold text-base sm:text-lg tracking-wider mt-1 uppercase">
              EQUIPMENT PAYMENT CERTIFICATE
            </div>
            <div className="text-xs font-semibold text-slate-700 mt-0.5">
              የማሽነሪ ኪራይ ክፍያ ማረጋገጫ ሰነድ • MODEL EPC-01
            </div>
            <div className="text-[10px] text-slate-500">
              Plant &amp; Equipment Commercial Division • Ethiopian Roads Administration (ERA) Standards
            </div>
          </div>

          {/* Column 3: Document Reference & Registration Numbers */}
          <div className="w-52 sm:w-60 border-l-2 border-black flex flex-col justify-between text-xs shrink-0">
            <div className="p-2 border-b-2 border-black">
              <div className="text-gray-600 text-[10px] uppercase font-semibold">Document No:</div>
              <div className="font-bold font-mono text-black text-sm">
                {cert.certificateNo}
              </div>
            </div>
            <div className="p-2 border-b-2 border-black bg-slate-50">
              <div className="text-gray-600 text-[10px] uppercase font-semibold">Agreement Ref (Model ERA-01):</div>
              <div className="font-bold font-mono text-black text-xs">
                {agreement.agreementNo}
              </div>
            </div>
            <div className="flex divide-x-2 divide-black h-full">
              <div className="flex-1 p-1.5">
                <div className="text-gray-600 text-[10px]">Date (GC):</div>
                <div className="font-bold text-black text-xs">
                  {formatDeterministicDate(cert.certificateDate)}
                </div>
              </div>
              <div className="flex-1 p-1.5">
                <div className="text-gray-600 text-[10px]">ቀን (ዓ.ም):</div>
                <div className="font-bold text-black text-xs font-serif">
                  {cert.certificateDateEth}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Contract, Lessor, Project & Machinery Specification Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4 text-xs">
          {/* Card 1: Counterparty (Lessor / Vendor) */}
          <div className="border border-black p-3 rounded-none bg-slate-50/50 space-y-1">
            <div className="font-bold text-black uppercase tracking-wider text-[11px] border-b border-black/40 pb-1 mb-1.5 flex items-center justify-between">
              <span>Lessor / Machinery Owner (አከራይ)</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 bg-blue-100 text-blue-900 border border-blue-300">
                {agreement.agreementType === "HIRED_IN" ? "HIRED-IN LEASE" : "HIRED-OUT COMMERCIAL"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Company / Name:</span>
              <span className="col-span-2 font-bold text-black">{agreement.vendorOrCustomerName}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Lessor TIN:</span>
              <span className="col-span-2 font-mono font-bold text-black">
                {agreement.vendorOrCustomerTin || "N/A"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Trade License:</span>
              <span className="col-span-2 font-mono text-gray-800">{agreement.licenseNumber || "N/A"}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Bank &amp; Account:</span>
              <span className="col-span-2 font-medium text-gray-800">
                {agreement.bankName ? `${agreement.bankName} - A/C ${agreement.bankAccount || ""}` : "Direct Bank Transfer"}
              </span>
            </div>
          </div>

          {/* Card 2: Project Deployment & Site Engineering */}
          <div className="border border-black p-3 rounded-none bg-slate-50/50 space-y-1">
            <div className="font-bold text-black uppercase tracking-wider text-[11px] border-b border-black/40 pb-1 mb-1.5 flex items-center justify-between">
              <span>Project Site &amp; Hirer (ተከራይ / ፕሮጀክት)</span>
              <span className="text-[10px] font-mono text-slate-600">
                Corporate Head Office &amp; Fleet Pool
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Project Name:</span>
              <span className="col-span-2 font-bold text-black">
                {project ? `${project.code} - ${project.name}` : "Central Plant Pool / Corporate"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Site Location:</span>
              <span className="col-span-2 text-gray-800">
                {agreement.location || project?.location || "Addis Ababa / Regional Project Sites"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Contract Period:</span>
              <span className="col-span-2 font-mono text-gray-800">
                {formatDeterministicDate(agreement.startDate)} to {agreement.endDate ? formatDeterministicDate(agreement.endDate) : "Ongoing"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Certified Period:</span>
              <span className="col-span-2 font-mono font-bold text-blue-900">
                {formatDeterministicDate(cert.periodStart)} to {formatDeterministicDate(cert.periodEnd)}
              </span>
            </div>
          </div>

          {/* Card 3: Machinery Asset Master & Mechanical Details */}
          <div className="border border-black p-3 rounded-none bg-slate-50/50 space-y-1">
            <div className="font-bold text-black uppercase tracking-wider text-[11px] border-b border-black/40 pb-1 mb-1.5 flex items-center justify-between">
              <span>Machinery Asset Specification (የማሽነሪ ዝርዝር)</span>
              <span className="text-[10px] font-mono font-bold text-emerald-800">
                {agreement.category || "Heavy Machinery"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Equipment Name:</span>
              <span className="col-span-2 font-bold text-black">{agreement.equipmentName}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Plate / Asset #:</span>
              <span className="col-span-2 font-mono font-bold text-black">
                {agreement.plateNumber || agreement.equipmentCode || equipment?.plateNumber || "N/A"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Chassis / Serial:</span>
              <span className="col-span-2 font-mono text-gray-800">{agreement.chassisNo || "N/A"}</span>
            </div>
          </div>

          {/* Card 4: Commercial Terms & Operating Parameters */}
          <div className="border border-black p-3 rounded-none bg-slate-50/50 space-y-1">
            <div className="font-bold text-black uppercase tracking-wider text-[11px] border-b border-black/40 pb-1 mb-1.5 flex items-center justify-between">
              <span>Governing Commercial Conditions (የውል ሁኔታዎች)</span>
              <span className="text-[10px] font-mono text-purple-800 font-bold">
                {agreement.fuelMode === "DRY_LEASE" ? "DRY LEASE (Hirer Fuel)" : "WET LEASE (Lessor Fuel)"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Contract Hourly Rate:</span>
              <span className="col-span-2 font-mono font-bold text-black">
                {hourlyRate.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB / hr
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Operator Provision:</span>
              <span className="col-span-2 text-gray-800">
                {agreement.operatorIncluded ? `Lessor Provided (${agreement.operatorName || "Certified Operator"})` : "Hirer Operator"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <span className="text-gray-600 font-medium">Monthly Min Guarantee:</span>
              <span className="col-span-2 font-mono text-gray-800">
                {Number(agreement.minMonthlyHours || 0)} hrs/month (OT: {Number(agreement.overtimeMultiplier || 1.0)}x)
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 1: SMU & WORKING HOURS AUDIT LOG TABLE */}
        <div className="mb-4">
          <div className="font-bold text-black text-xs uppercase mb-1.5 flex items-center justify-between">
            <span>1. Service Meter Unit (SMU) &amp; Operating Hours Audit Log</span>
            <span className="text-[11px] text-gray-600 lowercase font-normal">
              cross-referenced with daily plant time sheets
            </span>
          </div>

          <table className="w-full border-2 border-black border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-black">
                <th className="border border-black p-2 text-left">Billing Period</th>
                <th className="border border-black p-2 text-right">Opening SMU</th>
                <th className="border border-black p-2 text-right">Closing SMU</th>
                <th className="border border-black p-2 text-right">Delta SMU</th>
                <th className="border border-black p-2 text-right">Standby / Idle</th>
                <th className="border border-black p-2 text-right">Breakdown</th>
                <th className="border border-black p-2 text-right font-black bg-blue-50">Certified Hours</th>
                <th className="border border-black p-2 text-right font-black bg-amber-50">Contract Rate</th>
                <th className="border border-black p-2 text-right font-black bg-emerald-50">Gross Valuation</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-black p-2 font-mono">
                  {formatDeterministicDate(cert.periodStart)} – {formatDeterministicDate(cert.periodEnd)}
                </td>
                <td className="border border-black p-2 text-right font-mono font-medium">
                  {Number(cert.openingSmu).toFixed(1)}
                </td>
                <td className="border border-black p-2 text-right font-mono font-medium">
                  {Number(cert.closingSmu).toFixed(1)}
                </td>
                <td className="border border-black p-2 text-right font-mono font-bold">
                  {Number(cert.totalHours).toFixed(1)}
                </td>
                <td className="border border-black p-2 text-right font-mono text-slate-600">
                  {Number(cert.idleHours).toFixed(1)}
                </td>
                <td className="border border-black p-2 text-right font-mono text-rose-700">
                  {Number(cert.breakdownHours).toFixed(1)}
                </td>
                <td className="border border-black p-2 text-right font-mono font-bold bg-blue-50 text-blue-900 text-sm">
                  {workingHours.toFixed(1)} hrs
                </td>
                <td className="border border-black p-2 text-right font-mono font-bold bg-amber-50 text-amber-900">
                  {hourlyRate.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </td>
                <td className="border border-black p-2 text-right font-mono font-bold bg-emerald-50 text-emerald-950 text-sm">
                  {grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* SECTION 2: PAYMENT VALUATION, ADVANCE AMORTIZATION & STATUTORY TAX COMPUTATION */}
        <div className="mb-4">
          <div className="font-bold text-black text-xs uppercase mb-1.5 flex items-center justify-between">
            <span>2. Statement of Certified Valuation, Advance Amortization &amp; Deductions</span>
            <span className="text-[11px] text-gray-600 font-normal">
              Statutory Taxes: 15% VAT (Proc. 285/2002) &amp; 3% Withholding Tax (Proc. 979/2016 Art. 92)
            </span>
          </div>

          <table className="w-full border-2 border-black border-collapse text-xs">
            <thead>
              <tr className="bg-slate-100 text-black">
                <th className="border border-black p-2 w-12 text-center">Item</th>
                <th className="border border-black p-2 text-left">Description &amp; Governing Clause (የክፍያና ተቀናሽ ዝርዝር)</th>
                <th className="border border-black p-2 text-center w-36">Calculation Basis</th>
                <th className="border border-black p-2 text-right w-44 font-bold">Amount (Birr)</th>
              </tr>
            </thead>
            <tbody>
              {/* Row 1: Gross Certified Valuation */}
              <tr>
                <td className="border border-black p-2 text-center font-bold font-mono">1.0</td>
                <td className="border border-black p-2 font-semibold">
                  Gross Certified Machinery Valuation (ጠቅላላ የተረጋገጠ የማሽነሪ ዋጋ)
                  <div className="text-[10px] text-gray-600 font-normal">
                    {workingHours.toFixed(1)} certified hours × Contractual rate of {hourlyRate.toLocaleString()} ETB/hr per Model ERA-01
                  </div>
                </td>
                <td className="border border-black p-2 text-center font-mono text-[11px]">
                  {workingHours.toFixed(1)} hrs × {hourlyRate.toLocaleString()} ETB
                </td>
                <td className="border border-black p-2 text-right font-mono font-bold text-black text-sm">
                  {grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              {/* Row 2: Advance Payment Amortization */}
              <tr className="bg-amber-50/40">
                <td className="border border-black p-2 text-center font-bold font-mono">2.0</td>
                <td className="border border-black p-2">
                  <div className="font-semibold text-amber-950">
                    Less: Advance Payment Amortization (የቅድመ ክፍያ ተመላሽ ተቀናሽ)
                  </div>
                  <div className="text-[10px] text-amber-900 font-mono mt-0.5">
                    Original Pool: ETB {totalAdvancePool.toLocaleString()} | Prior Balance: ETB {advanceBalanceBefore.toLocaleString()} → Remaining After: ETB {advanceBalanceAfter.toLocaleString()}
                  </div>
                </td>
                <td className="border border-black p-2 text-center font-mono text-[11px] text-amber-900">
                  {advanceRecoveryPercent}% of Gross
                </td>
                <td className="border border-black p-2 text-right font-mono font-bold text-amber-900">
                  - {advanceRecoveryAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              {/* Row 3: Site Fuel Supply Contra-Charge */}
              {fuelDeductions > 0 && (
                <tr className="bg-rose-50/40">
                  <td className="border border-black p-2 text-center font-bold font-mono">3.0</td>
                  <td className="border border-black p-2">
                    <div className="font-semibold text-rose-950">
                      Less: Hirer Fuel Supply Contra-Charge (በተከራይ የቀረበ ነዳጅ ተቀናሽ)
                    </div>
                    <div className="text-[10px] text-rose-900 font-mono mt-0.5">
                      {cert.fuelLitersSupplied ? `${Number(cert.fuelLitersSupplied).toLocaleString()} Liters supplied` : "Fuel contra-charge"}
                      {cert.deductionRemarks ? ` • ${cert.deductionRemarks}` : ""}
                    </div>
                  </td>
                  <td className="border border-black p-2 text-center font-mono text-[11px] text-rose-900">
                    {cert.fuelLitersSupplied ? `${Number(cert.fuelLitersSupplied).toLocaleString()} L` : "Contra-charge"}
                  </td>
                  <td className="border border-black p-2 text-right font-mono font-bold text-rose-900">
                    - {fuelDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              )}

              {/* Row 4: Other Contra-Charges / Penalties */}
              {otherDeductions > 0 && (
                <tr className="bg-rose-50/40">
                  <td className="border border-black p-2 text-center font-bold font-mono">4.0</td>
                  <td className="border border-black p-2">
                    <div className="font-semibold text-rose-950">
                      Less: Other Operational Contra-Charges / Site Penalties (ሌሎች ተቀናሾች)
                    </div>
                  </td>
                  <td className="border border-black p-2 text-center font-mono text-[11px] text-rose-900">
                    Site Contra
                  </td>
                  <td className="border border-black p-2 text-right font-mono font-bold text-rose-900">
                    - {otherDeductions.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              )}

              {/* Row 5: Net Taxable Base Valuation */}
              <tr className="bg-slate-100 font-bold">
                <td className="border border-black p-2 text-center font-mono">5.0</td>
                <td className="border border-black p-2 uppercase">
                  Subtotal Net Base Subject to Tax (የግብር ስሌት መነሻ የተጣራ ዋጋ)
                  <div className="text-[10px] text-gray-600 normal-case font-normal">
                    Row 1.0 Gross minus advance amortization and operational fuel contra-charges
                  </div>
                </td>
                <td className="border border-black p-2 text-center font-mono text-[11px]">
                  (1.0 - 2.0 - 3.0 - 4.0)
                </td>
                <td className="border border-black p-2 text-right font-mono font-black text-black">
                  {netBeforeTax.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              {/* Row 6: 15% VAT */}
              <tr>
                <td className="border border-black p-2 text-center font-bold font-mono">6.0</td>
                <td className="border border-black p-2">
                  <div className="font-semibold text-black">
                    Add: 15% Value Added Tax (VAT / የተጨማሪ እሴት ታክስ - ተ.እ.ታ)
                  </div>
                  <div className="text-[10px] text-gray-600 font-normal">
                    Statutory VAT Proclamation No. 285/2002 (as amended)
                  </div>
                </td>
                <td className="border border-black p-2 text-center font-mono text-[11px]">
                  15.00% of Base
                </td>
                <td className="border border-black p-2 text-right font-mono font-bold text-black">
                  + {vatAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              {/* Row 7: 3% Withholding Tax */}
              <tr className="bg-purple-50/50">
                <td className="border border-black p-2 text-center font-bold font-mono">7.0</td>
                <td className="border border-black p-2">
                  <div className="font-semibold text-purple-950">
                    Less: {whtRate}% Withholding Tax (WHT / የገቢ ግብር ተቀናሽ - Model WHT-01)
                  </div>
                  <div className="text-[10px] text-purple-900 font-normal">
                    Federal Income Tax Proclamation No. 979/2016 Article 92 (Payments for Category &#39;A&#39; Machinery Rentals)
                  </div>
                </td>
                <td className="border border-black p-2 text-center font-mono text-[11px] text-purple-900">
                  {whtRate.toFixed(2)}% of Base
                </td>
                <td className="border border-black p-2 text-right font-mono font-bold text-purple-900">
                  - {whtAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </td>
              </tr>

              {/* Row 8: Net Amount Payable to Lessor */}
              <tr className="bg-slate-900 text-white font-black">
                <td className="border border-black p-3 text-center font-mono text-sm">8.0</td>
                <td className="border border-black p-3 uppercase text-sm sm:text-base">
                  NET DISBURSABLE AMOUNT DUE TO LESSOR (የተጣራ የሚከፈል ሂሳብ)
                  <div className="text-xs text-slate-300 normal-case font-normal mt-0.5">
                    Net amount payable via Commercial Bank of Ethiopia (CBE) transfer or payment check
                  </div>
                </td>
                <td className="border border-black p-3 text-center font-mono text-xs text-slate-300">
                  (5.0 + 6.0 - 7.0)
                </td>
                <td className="border border-black p-3 text-right font-mono text-base sm:text-lg">
                  {netPayable.toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Written Currency Amount Banner */}
        <div className="p-3 bg-slate-50 border-2 border-black mb-4">
          <div className="text-[10px] uppercase font-bold text-gray-600">
            Amount Certified in Words (የተረጋገጠው የገንዘብ መጠን በቃላት):
          </div>
          <div className="font-bold text-sm text-black tracking-wide font-serif mt-0.5">
            *** {amountWords} ***
          </div>
        </div>

        {/* SECTION 3: CUMULATIVE PAYMENT HISTORY & AUDIT TRAIL */}
        {priorCertificates.length > 0 && (
          <div className="mb-4">
            <div className="font-bold text-black text-xs uppercase mb-1.5 flex items-center justify-between">
              <span>3. Prior Payment Certificates History (Under Agreement {agreement.agreementNo})</span>
              <span className="text-[11px] text-gray-600 font-normal">
                Audited ledger summary
              </span>
            </div>

            <table className="w-full border border-black border-collapse text-[11px]">
              <thead>
                <tr className="bg-slate-100 text-black">
                  <th className="border border-black p-1 text-center">Cert #</th>
                  <th className="border border-black p-1 text-center">Date (Eth)</th>
                  <th className="border border-black p-1 text-right">Hours</th>
                  <th className="border border-black p-1 text-right">Gross Amount</th>
                  <th className="border border-black p-1 text-right">Advance Amortized</th>
                  <th className="border border-black p-1 text-right font-bold">Net Disbursed</th>
                  <th className="border border-black p-1 text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {priorCertificates.map((prior) => (
                  <tr key={prior.id} className="hover:bg-slate-50">
                    <td className="border border-black p-1 text-center font-mono font-bold text-blue-900">
                      <Link href={`/equipment/rentals/certificates/${prior.id}`} className="hover:underline">
                        {prior.certificateNo}
                      </Link>
                    </td>
                    <td className="border border-black p-1 text-center font-serif">
                      {prior.certificateDateEth}
                    </td>
                    <td className="border border-black p-1 text-right font-mono">
                      {Number(prior.workingHours).toFixed(1)} hrs
                    </td>
                    <td className="border border-black p-1 text-right font-mono">
                      {Number(prior.grossAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="border border-black p-1 text-right font-mono text-amber-800">
                      - {Number(prior.advanceRecoveryAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="border border-black p-1 text-right font-mono font-bold text-emerald-900">
                      {Number(prior.netPayable).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                    </td>
                    <td className="border border-black p-1 text-center font-bold text-[10px]">
                      {prior.status}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* SECTION 4: LINKED ACCOUNTS PAYABLE DISBURSEMENT DOSSIER */}
        {cert.paymentVoucher && (
          <div className="mb-4 border border-black p-3 bg-slate-50/60 rounded-none text-xs">
            <div className="flex items-center justify-between font-bold text-black border-b border-black/30 pb-1.5 mb-2">
              <span className="flex items-center gap-1.5 uppercase tracking-wide">
                <CreditCard className="w-3.5 h-3.5 text-purple-700" />
                <span>Accounts Payable Settlement Dossier (Model PV-01 Voucher Integration)</span>
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-100 text-purple-900 border border-purple-300">
                PV Ref: {cert.paymentVoucher.voucherNo}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
              <div>
                <span className="text-gray-600 block text-[10px]">Voucher Status:</span>
                <span className="font-bold text-black font-mono">{cert.paymentVoucher.status}</span>
              </div>
              <div>
                <span className="text-gray-600 block text-[10px]">Payment Method:</span>
                <span className="font-semibold text-black">{cert.paymentVoucher.paymentMethod.replace("_", " ")}</span>
              </div>
              <div>
                <span className="text-gray-600 block text-[10px]">Audited By:</span>
                <span className="font-medium text-black">{cert.paymentVoucher.auditedBy || "Internal Audit"}</span>
              </div>
              <div>
                <span className="text-gray-600 block text-[10px]">Approved By:</span>
                <span className="font-medium text-black">{cert.paymentVoucher.approvedBy || "Executive Management"}</span>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 5: STATUTORY 3-PARTY SIGN-OFF MATRIX */}
        <div className="border-t-2 border-black pt-5 mt-6">
          <div className="grid grid-cols-3 gap-6 text-center text-xs">
            {/* Column 1: Prepared by Timekeeper / Plant Inspector */}
            <div className="flex flex-col justify-between">
              <div>
                <div className="font-bold text-black uppercase tracking-wider text-[11px]">
                  Prepared &amp; Inspected By:
                </div>
                <div className="text-[10px] text-gray-600 font-serif">
                  ያዘጋጀውና ያረጋገጠው የፕላንት ባለሙያ
                </div>
              </div>
              <div className="my-7 border-b border-black"></div>
              <div>
                <div className="font-bold text-black">
                  {cert.timekeeperName || "Plant Timekeeper / Equipment Officer"}
                </div>
                <div className="text-[10px] text-gray-600">
                  Plant &amp; Fleet Administration Division
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Date: {formatDeterministicDate(cert.certificateDate)}
                </div>
              </div>
            </div>

            {/* Column 2: Checked by Resident Site Engineer */}
            <div className="flex flex-col justify-between border-x border-black/30 px-3">
              <div>
                <div className="font-bold text-black uppercase tracking-wider text-[11px]">
                  Checked &amp; Certified By:
                </div>
                <div className="text-[10px] text-gray-600 font-serif">
                  ያረጋገጠውና ያጸደቀው የሳይት መሃንዲስ
                </div>
              </div>
              <div className="my-7 border-b border-black"></div>
              <div>
                <div className="font-bold text-black">
                  {cert.residentEngineerName || "Resident Engineer / Project Consultant"}
                </div>
                <div className="text-[10px] text-gray-600">
                  Site Engineering &amp; Works Supervision
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Date: {formatDeterministicDate(cert.certificateDate)}
                </div>
              </div>
            </div>

            {/* Column 3: Approved by Executive Management */}
            <div className="flex flex-col justify-between">
              <div>
                <div className="font-bold text-black uppercase tracking-wider text-[11px]">
                  Authorized &amp; Approved By:
                </div>
                <div className="text-[10px] text-gray-600 font-serif">
                  ፈቅዶ ያጸደቀው የሥራ አስኪያጅ
                </div>
              </div>
              <div className="my-7 border-b border-black"></div>
              <div>
                <div className="font-bold text-black">
                  {cert.approvedByName || "Plant & Equipment Director / General Manager"}
                </div>
                <div className="text-[10px] text-gray-600">
                  Corporate Executive Directorate
                </div>
                <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                  Date: {formatDeterministicDate(cert.certificateDate)}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-3 border-t border-black/20 text-center text-[10px] text-gray-500 flex justify-between items-center">
            <span>Model EPC-01 • Ethiopian Roads Administration (ERA) Standard Specifications</span>
            <span className="font-mono">Page 1 of 1 • Official Certified Commercial Copy</span>
            <span>Tax Authority: Ministry of Revenues (MoREV) Compliant</span>
          </div>
        </div>
      </div>
    </div>
  );
}
