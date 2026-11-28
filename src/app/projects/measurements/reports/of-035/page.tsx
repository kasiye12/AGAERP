import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import {
  OF035ClientView,
  SerializedSiteMeasurementSheet,
  SerializedTakeOffItem,
} from "./OF035ClientView";

export const dynamic = "force-dynamic";

export default async function OF035MeasurementReportPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session?.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId)
    : null;

  const sheetWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const projectWhere =
    accessibleProjectIds !== null
      ? { id: { in: accessibleProjectIds } }
      : {};

  const subWhere =
    accessibleProjectIds !== null
      ? { projectId: { in: accessibleProjectIds } }
      : {};

  const [sheetsRaw, projectsRaw, subContractorsRaw] = await Promise.all([
    prisma.siteMeasurementSheet.findMany({
      where: sheetWhere,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
          },
        },
        subcontractor: {
          select: {
            id: true,
            name: true,
            trade: true,
          },
        },
        items: {
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { date: "desc" },
    }),
    prisma.project.findMany({
      where: projectWhere,
      select: {
        id: true,
        code: true,
        name: true,
      },
      orderBy: { code: "asc" },
    }),
    prisma.subContractor.findMany({
      where: subWhere,
      select: {
        id: true,
        name: true,
        trade: true,
      },
      orderBy: { name: "asc" },
    }),
  ]);

  const sheets: SerializedSiteMeasurementSheet[] = sheetsRaw.map((s) => ({
    id: s.id,
    sheetNo: s.sheetNo,
    formCode: s.formCode || "MODEL MS-01",
    docRef: s.docRef || "OF/AGA/CON/035",
    issueNo: s.issueNo || "02 • 2026",
    projectId: s.projectId,
    project: s.project
      ? {
          id: s.project.id,
          code: s.project.code,
          name: s.project.name,
        }
      : null,
    subcontractorId: s.subcontractorId,
    subcontractor: s.subcontractor
      ? {
          id: s.subcontractor.id,
          name: s.subcontractor.name,
          trade: s.subcontractor.trade,
        }
      : null,
    date: s.date.toISOString(),
    dateEth: s.dateEth,
    chainageStation: s.chainageStation,
    structureElement: s.structureElement,
    boqItemRef: s.boqItemRef,
    itemDescription: s.itemDescription,
    unitOfMeasure: s.unitOfMeasure,
    contractRate: Number(s.contractRate),
    totalMeasuredQuantity: Number(s.totalMeasuredQuantity),
    totalValuationEtb: Number(s.totalValuationEtb),
    status: s.status,
    ipcRef: s.ipcRef,
    contractorQuantitySurveyor: s.contractorQuantitySurveyor,
    consultantEngineerName: s.consultantEngineerName,
    consultantFirm: s.consultantFirm,
    subcontractorRepresentative: s.subcontractorRepresentative,
    projectManager: s.projectManager,
    remarks: s.remarks,
    items: s.items.map((it): SerializedTakeOffItem => ({
      id: it.id,
      sheetId: it.sheetId,
      locationStation: it.locationStation,
      description: it.description,
      numberOfUnits: Number(it.numberOfUnits),
      lengthM: Number(it.lengthM),
      widthM: Number(it.widthM),
      heightDepthM: Number(it.heightDepthM),
      deductionQuantity: Number(it.deductionQuantity),
      computedQuantity: Number(it.computedQuantity),
      unit: it.unit,
      remarks: it.remarks,
      createdAt: it.createdAt.toISOString(),
      updatedAt: it.updatedAt.toISOString(),
    })),
    createdAt: s.createdAt.toISOString(),
    updatedAt: s.updatedAt.toISOString(),
  }));

  const projects = projectsRaw.map((p) => ({
    id: p.id,
    code: p.code,
    name: p.name,
  }));

  const subcontractors = subContractorsRaw.map((sub) => ({
    id: sub.id,
    name: sub.name,
    trade: sub.trade,
  }));

  return (
    <OF035ClientView
      sheets={sheets}
      projects={projects}
      subcontractors={subcontractors}
    />
  );
}
