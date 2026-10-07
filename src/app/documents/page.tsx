import { prisma } from "@/lib/prisma";
import { DocumentVaultClient } from "./DocumentVaultClient";
import { FileCheck, ChevronRight } from "lucide-react";
import Link from "next/link";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { getUserDocumentPermissions } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const session = await getServerSession(authOptions);
  const userPermissions = await getUserDocumentPermissions(
    (session?.user as any)?.id
  );

  const documents = await prisma.documentRecord.findMany({
    orderBy: { issueDate: "desc" },
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header and Breadcrumbs */}
      <div>
        <div className="flex items-center text-xs text-slate-500 dark:text-slate-400 gap-1.5 mb-2">
          <Link href="/" className="hover:text-blue-600 transition-colors">
            ERP Central
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            Document Management (DAM-DRS)
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
              <FileCheck className="w-7 h-7 text-blue-600 dark:text-blue-400" />
              Document Vault & Digital Record Repository (DAM-DRS)
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Enterprise digital asset vault for engineering drawings, FIDIC legal agreements, statutory licenses, and INSA archival compliance.
            </p>
          </div>
        </div>
      </div>

      {/* Main Client Hub */}
      <DocumentVaultClient
        documents={documents}
        userPermissions={userPermissions}
      />
    </div>
  );
}
