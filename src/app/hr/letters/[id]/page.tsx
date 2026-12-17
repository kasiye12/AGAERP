import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Printer, Building2, Calendar, FileText } from "lucide-react";
import { CompanyLetterhead } from "@/components/common/CompanyLetterhead";
import { PrintButton } from "@/components/common/PrintButton";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { checkUserProjectAccess } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";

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
    getCompanySettings(),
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

  const letterheadSettings = companySetting;

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-16 print:space-y-0 print:pb-0">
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
      <div className="flex justify-center print:block">
        <CompanyLetterhead
          referenceNo={letter.referenceNo}
          dateEt={letter.dateEt || undefined}
          settings={letterheadSettings}
          singlePagePrint
          className="print:shadow-none print:border-none"
        >
          {/* Recipient Details */}
          <div className="mb-6 print:mb-2 space-y-1 print:space-y-0.5 print:text-xs">
            <p className="font-bold text-base print:text-sm text-gray-900 border-b-2 border-blue-900 inline-block pb-0.5">
              {letter.recipientName}
            </p>
            {letter.recipientAddress && (
              <p className="font-bold text-gray-800 underline print:text-xs">
                {letter.recipientAddress}
              </p>
            )}
          </div>

          {/* Subject */}
          <div className="text-center my-6 print:my-2">
            <span className="font-bold text-base print:text-sm text-gray-900 underline decoration-2 inline-block">
              {letter.subject}
            </span>
          </div>

          {/* Paragraphs */}
          <div className="space-y-4 print:space-y-2 text-justify leading-relaxed whitespace-pre-line text-sm sm:text-base font-serif print:text-[12px] print:leading-[1.38]">
            {letter.bodyText}
          </div>

          {/* Salutation & Sign-off */}
          <div className="mt-8 print:mt-3 text-right font-serif print:text-xs">
            <p className="mb-8 print:mb-4">ከሰላምታ ጋር</p>
            <div className="inline-block text-center border-t border-gray-400 pt-2 print:pt-1 min-w-[200px]">
              <p className="font-bold text-gray-900 print:text-xs">{letter.signatoryName}</p>
              <p className="text-xs print:text-[11px] text-gray-700">{letter.signatoryTitle}</p>
              <p className="text-[10px] text-gray-500">ቲኤንቲ ኮንስትራክሽንና ንግድ ሥራዎች</p>
            </div>
          </div>

          {/* CCs Section */}
          {ccs.length > 0 && (
            <div className="mt-8 pt-4 print:mt-3 print:pt-2 border-t border-gray-200 text-xs font-serif text-gray-800">
              <p className="font-bold mb-1 print:mb-0.5 print:text-[11px]">እንዲያውቁት / ግልባጭ፡</p>
              <ul className="space-y-0.5 print:space-y-0 pl-4 list-disc text-[11px] print:text-[10px] text-gray-700">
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
