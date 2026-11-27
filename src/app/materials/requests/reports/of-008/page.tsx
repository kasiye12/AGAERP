import { prisma } from "@/lib/prisma";
import { OF008ClientView, SerializedRequisitionDossier } from "./OF008ClientView";

export const dynamic = "force-dynamic";

export default async function OF008ReportPage() {
  const [materialRequests, purchaseRequisitions, projects, inventoryRecords, srvTransactions] =
    await Promise.all([
      prisma.materialRequest.findMany({
        include: {
          project: true,
          requestor: true,
          approver: true,
          items: {
            include: {
              material: true,
            },
          },
          purchaseRequisitions: {
            include: {
              requestedBy: true,
              approvedBy: true,
              items: {
                include: {
                  material: true,
                },
              },
              purchaseOrders: {
                include: {
                  supplier: true,
                  lines: {
                    include: {
                      material: true,
                    },
                  },
                  inventoryTransactions: {
                    include: {
                      store: true,
                      material: true,
                      issuedBy: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: { requestDate: "desc" },
      }),

      prisma.purchaseRequisition.findMany({
        include: {
          project: true,
          requestedBy: true,
          approvedBy: true,
          materialRequest: {
            include: {
              requestor: true,
              approver: true,
            },
          },
          items: {
            include: {
              material: true,
            },
          },
          purchaseOrders: {
            include: {
              supplier: true,
              lines: {
                include: {
                  material: true,
                },
              },
              inventoryTransactions: {
                include: {
                  store: true,
                  material: true,
                  issuedBy: true,
                },
              },
            },
          },
        },
        orderBy: { requisitionDate: "desc" },
      }),

      prisma.project.findMany({
        select: { id: true, name: true, code: true },
        orderBy: { code: "asc" },
      }),

      prisma.inventory.findMany({
        select: { materialId: true, quantityOnHand: true },
      }),

      prisma.inventoryTransaction.findMany({
        where: { voucherType: "SRV" },
        include: {
          store: true,
          material: true,
          project: true,
          purchaseOrder: true,
          issuedBy: true,
        },
        orderBy: { date: "desc" },
      }),
    ]);

  // Build stock map for quick SOH lookup
  const stockMap: Record<string, number> = {};
  for (const inv of inventoryRecords) {
    stockMap[inv.materialId] = (stockMap[inv.materialId] || 0) + Number(inv.quantityOnHand || 0);
  }

  // Build map of SRV transactions by PO id or project
  const poSrvMap: Record<string, any> = {};
  for (const srv of srvTransactions) {
    if (srv.poId && !poSrvMap[srv.poId]) {
      poSrvMap[srv.poId] = srv;
    }
  }

  const dossiers: SerializedRequisitionDossier[] = [];
  const processedMrIds = new Set<string>();

  // 1. Process Material Requests
  for (const mr of materialRequests) {
    processedMrIds.add(mr.id);
    const linkedPr = mr.purchaseRequisitions[0];
    const linkedPo = linkedPr?.purchaseOrders[0];
    const linkedSrv =
      (linkedPo ? poSrvMap[linkedPo.id] : null) ||
      (linkedPo?.inventoryTransactions && linkedPo.inventoryTransactions[0]) ||
      srvTransactions.find((s) => s.projectId === mr.projectId);

    // Map items
    const items = mr.items.map((it, idx) => {
      const qReq = Number(it.quantity || 0);
      const soh = stockMap[it.materialId] || 0;
      const prItem = linkedPr?.items.find((pi) => pi.materialId === it.materialId);
      const poLine = linkedPo?.lines.find((pl) => pl.materialId === it.materialId);
      const unitRate = Number(prItem?.estimatedUnitPrice || it.material.unitCost || 0);
      const estTotal = Number(prItem?.estimatedTotalPrice || qReq * unitRate);
      const poQty = Number(poLine?.quantity || 0);
      const grnQty = Number(poLine?.receivedQuantity || (linkedSrv && linkedSrv.materialId === it.materialId ? linkedSrv.quantity : 0));

      return {
        id: it.id,
        itemNo: idx + 1,
        materialCode: it.material.code,
        materialName: it.material.name,
        specifications: prItem?.specifications || it.material.compatibleModels || null,
        uom: it.material.uom || "PCS",
        quantityRequested: qReq,
        stockOnHand: soh,
        approvedQuantity: Number(prItem?.quantityRequested || qReq),
        estimatedUnitPrice: unitRate,
        estimatedTotalPrice: estTotal,
        poOrderedQuantity: poQty,
        grnReceivedQuantity: grnQty,
      };
    });

    dossiers.push({
      id: mr.id,
      requestNo: mr.requestNo,
      prNumber: linkedPr?.prNumber || null,
      requestDate: mr.requestDate.toISOString(),
      requestDateEth: linkedPr?.requisitionDateEth || null,
      projectId: mr.projectId,
      projectCode: mr.project?.code || "HO",
      projectName: mr.project?.name || "Central Operations",
      projectLocation: mr.project?.location || null,
      department: linkedPr?.department || "SITE_OPERATIONS",
      urgency: linkedPr?.urgency || "NORMAL",
      status: mr.status,
      purpose: mr.purposeDescription || linkedPr?.purpose || null,
      requestorName: `${mr.requestor.firstName} ${mr.requestor.lastName}`,
      requestorTitle: mr.requestor.jobTitle || "Site Requisition Engineer",
      storekeeperName: "Tigist Haile",
      approverName: mr.approver
        ? `${mr.approver.firstName} ${mr.approver.lastName}`
        : linkedPr?.approvedBy
        ? `${linkedPr.approvedBy.firstName} ${linkedPr.approvedBy.lastName}`
        : null,
      approverTitle: mr.approver?.jobTitle || linkedPr?.approvedBy?.jobTitle || "Project Manager",
      plateNumber: mr.plateNumber,
      modelNo: mr.modelNo,
      chassisNo: mr.chassisNo,
      currentSmu: mr.currentSmu ? Number(mr.currentSmu) : null,
      items,
      poNumber: linkedPo?.poNumber || null,
      poDate: linkedPo?.orderDate ? linkedPo.orderDate.toISOString() : null,
      supplierName: linkedPo?.supplier?.name || null,
      supplierTin: linkedPo?.supplier?.tinNumber || null,
      poSubtotal: Number(linkedPo?.subtotal || 0),
      poVatAmount: Number(linkedPo?.taxAmount || 0),
      poWhtAmount: Number(linkedPo?.whtAmount || 0),
      poTotalAmount: Number(linkedPo?.totalAmount || 0),
      poNetPayable: Number(linkedPo?.netPayable || linkedPo?.totalAmount || 0),
      poStatus: linkedPo?.status || null,
      deliveryTerms: linkedPo?.deliveryTerms || null,
      grnVoucherNo: linkedSrv?.voucherNo || null,
      grnDate: linkedSrv?.date ? linkedSrv.date.toISOString() : null,
      storeName: linkedSrv?.store?.name || null,
      deliveryNoteNo: linkedSrv?.deliveryNoteNo || null,
      inspectionStatus: linkedSrv?.inspectionStatus || (linkedSrv ? "PASSED" : null),
      inspectedBy: linkedSrv?.inspectedBy || (linkedSrv?.issuedBy ? `${linkedSrv.issuedBy.firstName} ${linkedSrv.issuedBy.lastName}` : null),
    });
  }

  // 2. Also add any standalone Purchase Requisitions that were not linked to a processed MR
  for (const pr of purchaseRequisitions) {
    if (pr.materialRequestId && processedMrIds.has(pr.materialRequestId)) {
      continue;
    }
    const linkedPo = pr.purchaseOrders[0];
    const linkedSrv =
      (linkedPo ? poSrvMap[linkedPo.id] : null) ||
      (linkedPo?.inventoryTransactions && linkedPo.inventoryTransactions[0]) ||
      srvTransactions.find((s) => s.projectId === pr.projectId);

    const items = pr.items.map((it, idx) => {
      const qReq = Number(it.quantityRequested || 0);
      const soh = stockMap[it.materialId] || 0;
      const poLine = linkedPo?.lines.find((pl) => pl.materialId === it.materialId);
      const unitRate = Number(it.estimatedUnitPrice || it.material.unitCost || 0);
      const estTotal = Number(it.estimatedTotalPrice || qReq * unitRate);
      const poQty = Number(poLine?.quantity || 0);
      const grnQty = Number(poLine?.receivedQuantity || (linkedSrv && linkedSrv.materialId === it.materialId ? linkedSrv.quantity : 0));

      return {
        id: it.id,
        itemNo: idx + 1,
        materialCode: it.material.code,
        materialName: it.material.name,
        specifications: it.specifications || it.material.compatibleModels || null,
        uom: it.material.uom || "PCS",
        quantityRequested: qReq,
        stockOnHand: soh,
        approvedQuantity: qReq,
        estimatedUnitPrice: unitRate,
        estimatedTotalPrice: estTotal,
        poOrderedQuantity: poQty,
        grnReceivedQuantity: grnQty,
      };
    });

    dossiers.push({
      id: pr.id,
      requestNo: pr.materialRequest?.requestNo || pr.prNumber,
      prNumber: pr.prNumber,
      requestDate: pr.requisitionDate.toISOString(),
      requestDateEth: pr.requisitionDateEth || null,
      projectId: pr.projectId,
      projectCode: pr.project?.code || "HO",
      projectName: pr.project?.name || "Head Office / Central Projects",
      projectLocation: pr.project?.location || null,
      department: pr.department,
      urgency: pr.urgency,
      status: pr.status,
      purpose: pr.purpose,
      requestorName: `${pr.requestedBy.firstName} ${pr.requestedBy.lastName}`,
      requestorTitle: pr.requestedBy.jobTitle || "Procurement Officer",
      storekeeperName: "Tigist Haile",
      approverName: pr.approvedBy
        ? `${pr.approvedBy.firstName} ${pr.approvedBy.lastName}`
        : null,
      approverTitle: pr.approvedBy?.jobTitle || "Managing Director",
      items,
      poNumber: linkedPo?.poNumber || null,
      poDate: linkedPo?.orderDate ? linkedPo.orderDate.toISOString() : null,
      supplierName: linkedPo?.supplier?.name || null,
      supplierTin: linkedPo?.supplier?.tinNumber || null,
      poSubtotal: Number(linkedPo?.subtotal || 0),
      poVatAmount: Number(linkedPo?.taxAmount || 0),
      poWhtAmount: Number(linkedPo?.whtAmount || 0),
      poTotalAmount: Number(linkedPo?.totalAmount || 0),
      poNetPayable: Number(linkedPo?.netPayable || linkedPo?.totalAmount || 0),
      poStatus: linkedPo?.status || null,
      deliveryTerms: linkedPo?.deliveryTerms || null,
      grnVoucherNo: linkedSrv?.voucherNo || null,
      grnDate: linkedSrv?.date ? linkedSrv.date.toISOString() : null,
      storeName: linkedSrv?.store?.name || null,
      deliveryNoteNo: linkedSrv?.deliveryNoteNo || null,
      inspectionStatus: linkedSrv?.inspectionStatus || (linkedSrv ? "PASSED" : null),
      inspectedBy: linkedSrv?.inspectedBy || (linkedSrv?.issuedBy ? `${linkedSrv.issuedBy.firstName} ${linkedSrv.issuedBy.lastName}` : null),
    });
  }

  return <OF008ClientView dossiers={dossiers} projects={projects} />;
}
