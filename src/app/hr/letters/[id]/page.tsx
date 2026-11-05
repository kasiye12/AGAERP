import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Printer, Building2, Calendar, FileText } from "lucide-react";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";
import { PrintButton } from "@/components/common/PrintButton";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";

export default async function OfficialLetterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const { id } = await params;

  const [letter, companySetting] = await Promise.all([
    prisma.officialLetter.findUnique({
      where: { id },
      include: { employee: true },
    }),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
  ]);

  if (!letter) {
    notFound();
  }

  if (letter.employee?.projectId && userId) {
    const hasAccess = await checkUserProjectAccess(userId, letter.employee.projectId);
    if (!hasAccess) {
      redirect("/unauthorized");
    }
  }

  let ccs: string[] = [];
  if (letter.ccRecipients) {
    try {
      ccs = JSON.parse(letter.ccRecipients);
    } catch {
      ccs = [letter.ccRecipients];
    }
  }

  const letterheadSettings = {
    companyNameEn: companySetting?.companyNameEn || "GENERAL CONTRACTOR & ENGINEERING ENTERPRISE",
    companyNameAm: companySetting?.companyNameAm || "ጠቅላይ ተቋራጭና ኢንጂነሪንግ ኢንተርፕራይዝ",
    grade: companySetting?.grade || "Grade 1 General Contractor (GC-1 / BC-1)",
    tinNumber: companySetting?.tinNumber || "0048192841",
    vatNumber: companySetting?.vatNumber || "9812749102",
    phone: companySetting?.phone || "+251 11-663-12-60 / +251 11-662-00-86",
    fax: companySetting?.fax || "0116-63-12-63",
    poBox: companySetting?.poBox || "190038",
    email: companySetting?.email || "info@enterprise.et",
    address: companySetting?.address || "Bole Sub-City, Addis Ababa, Ethiopia",
    mottoEn: companySetting?.mottoEn || "Striving for Building The Future",
    showIsoBadges: companySetting?.showIsoBadges ?? true,
    showAmharicHeader: companySetting?.showAmharicHeader ?? true,
    showFooterSwoosh: companySetting?.showFooterSwoosh ?? true,
    showWatermark: companySetting?.showWatermark ?? false,
    watermarkText: companySetting?.watermarkText || "OFFICIAL",
    headerAccentColor: companySetting?.headerAccentColor || "#dc2626",
    letterheadStyle: companySetting?.letterheadStyle || "GRAPHIC_BANNER",
    headerImageUrl: companySetting?.headerImageUrl || "/images/company/aga-header.png",
    footerImageUrl: companySetting?.footerImageUrl || "/images/company/aga-footer.png",
    fullLetterheadUrl: companySetting?.fullLetterheadUrl || "/images/company/aga-letterhead-full.png",
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16">
      {/* Top Action Bar - Hidden in Print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <Link
          href="/hr/letters"
          className="inline-flex items-center text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4 mr-1.5" /> Back to Official Letters Register
        </Link>
        <div className="flex items-center gap-3">
          <span className="px-3 py-1 bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-300 font-mono text-xs font-bold rounded-full">
            Ref: {letter.referenceNo}
          </span>
          <PrintButton label="Print Official Letter (ደብዳቤውን አትም)" />
        </div>
      </div>

      {/* Printable Letter Sheet */}
      <div className="flex justify-center">
        <CompanyLetterhead
          referenceNo={letter.referenceNo}
          dateEt={letter.dateEt || undefined}
          settings={letterheadSettings}
          className="print:shadow-none print:border-none"
        >
          {/* Recipient Details */}
          <div className="mb-6 space-y-1">
            <p className="font-bold text-base text-gray-900 border-b-2 border-blue-900 inline-block pb-0.5">
              {letter.recipientName}
            </p>
            {letter.recipientAddress && (
              <p className="font-bold text-gray-800 underline">
                {letter.recipientAddress}
              </p>
            )}
          </div>

          {/* Subject */}
          <div className="text-center my-6">
            <span className="font-bold text-base text-gray-900 underline decoration-2 inline-block">
              {letter.subject}
            </span>
          </div>

          {/* Paragraphs */}
          <div className="space-y-4 text-justify leading-relaxed whitespace-pre-line text-sm sm:text-base font-serif">
            {letter.bodyText}
          </div>

          {/* Salutation & Sign-off */}
          <div className="mt-8 text-right font-serif">
            <p className="mb-8">ከሰላምታ ጋር</p>
            <div className="inline-block text-center border-t border-gray-400 pt-2 min-w-[200px]">
              <p className="font-bold text-gray-900">{letter.signatoryName}</p>
              <p className="text-xs text-gray-700">{letter.signatoryTitle}</p>
              <p className="text-[10px] text-gray-500">ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች</p>
            </div>
          </div>

          {/* CCs Section */}
          {ccs.length > 0 && (
            <div className="mt-8 pt-4 border-t border-gray-200 text-xs font-serif text-gray-800">
              <p className="font-bold mb-1">እንዲያውቁት / ግልባጭ፡</p>
              <ul className="space-y-0.5 pl-4 list-disc text-[11px] text-gray-700">
                {ccs.map((cc, idx) => (
                  <li key={idx}>{cc}</li>
                ))}
              </ul>
            </div>
          )}
        </CompanyLetterhead>
      </div>
    </div>
  );
}
