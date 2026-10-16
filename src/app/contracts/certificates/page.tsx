import { prisma } from "@/lib/prisma";
import { CertificatesClientView } from "./CertificatesClientView";

export const dynamic = "force-dynamic";

export default async function CertificatesPage() {
  const [certificates, subcontractors, projects] = await Promise.all([
    prisma.paymentCertificate.findMany({
      include: {
        paymentVoucher: true,
        items: true,
        subContractor: {
          include: {
            project: {
              select: { id: true, code: true, name: true },
            },
          },
        },
      },
      orderBy: { certificateNo: "desc" },
    }),
    prisma.subContractor.findMany({
      include: {
        project: {
          select: { id: true, code: true, name: true },
        },
      },
      orderBy: { name: "asc" },
    }),
    prisma.project.findMany({
      select: { id: true, name: true, code: true },
      orderBy: { name: "asc" },
    }),
  ]);

  // Serialize Prisma Decimals & Dates for React Client Component
  const serializedCertificates = JSON.parse(JSON.stringify(certificates));
  const serializedSubcontractors = JSON.parse(JSON.stringify(subcontractors));
  const serializedProjects = JSON.parse(JSON.stringify(projects));

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto">
      <CertificatesClientView
        certificates={serializedCertificates}
        subcontractors={serializedSubcontractors}
        projects={serializedProjects}
      />
    </div>
  );
}
