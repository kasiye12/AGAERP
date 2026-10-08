"use server";

import { prisma } from "@/lib/prisma";
import { generateDocumentSecurityHash } from "@/lib/documentSecurity";

export interface VerificationLookupResult {
  found: boolean;
  documentType: string;
  referenceNumber: string;
  title: string;
  projectName?: string;
  projectCode?: string;
  department?: string;
  issueDate: string;
  dateEth?: string | null;
  status: string;
  totalValuation?: number;
  signatories?: string[];
  securityToken: string;
  sha256Hash: string;
  timestamp: string;
  auditTrailUrl?: string;
  notes?: string;
}

export async function verifyDocumentReference(
  query: string
): Promise<VerificationLookupResult | { found: false; query: string; error?: string }> {
  const clean = query?.trim();
  if (!clean) {
    return { found: false, query: "", error: "Please enter a document reference number." };
  }

  // 1. Search DocumentRecord (Document Vault)
  const docRecord = await prisma.documentRecord.findFirst({
    where: {
      OR: [
        { referenceNumber: { equals: clean, mode: "insensitive" } },
        { title: { contains: clean, mode: "insensitive" } },
      ],
    },
  });

  if (docRecord) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: docRecord.referenceNumber,
      documentType: docRecord.documentType,
      title: docRecord.title,
      department: docRecord.department,
      issueDate: docRecord.issueDate,
    });

    return {
      found: true,
      documentType: `DOCUMENT VAULT (${docRecord.documentType})`,
      referenceNumber: docRecord.referenceNumber,
      title: docRecord.title,
      department: docRecord.department,
      issueDate: docRecord.issueDate.toISOString(),
      status: docRecord.status,
      securityToken: sec.securityToken,
      sha256Hash: docRecord.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: docRecord.tags ? `Tags: ${docRecord.tags}` : undefined,
    };
  }

  // 2. Search SiteMeasurementSheet (Model MS-01)
  const measurementSheet = await prisma.siteMeasurementSheet.findFirst({
    where: {
      OR: [
        { sheetNo: { equals: clean, mode: "insensitive" } },
        { boqItemRef: { equals: clean, mode: "insensitive" } },
      ],
    },
    include: { project: true, subcontractor: true },
  });

  if (measurementSheet) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: measurementSheet.sheetNo,
      documentType: "MODEL_MS_01",
      title: measurementSheet.structureElement,
      department: "SITE_QUANTITY_SURVEYING",
      issueDate: measurementSheet.date,
      totalValuation: Number(measurementSheet.totalValuationEtb),
      projectId: measurementSheet.projectId,
    });

    return {
      found: true,
      documentType: "FORM MODEL MS-01 (OF/TNT/CON/035) - JOINT SITE MEASUREMENT SHEET",
      referenceNumber: measurementSheet.sheetNo,
      title: `${measurementSheet.structureElement} (${measurementSheet.boqItemRef})`,
      projectName: measurementSheet.project?.name,
      projectCode: measurementSheet.project?.code,
      department: "Site Quantity Surveying & Engineering",
      issueDate: measurementSheet.date.toISOString(),
      dateEth: measurementSheet.dateEth,
      status: measurementSheet.status,
      totalValuation: Number(measurementSheet.totalValuationEtb),
      signatories: [
        `Contractor Site QS: ${measurementSheet.contractorQuantitySurveyor}`,
        `Consultant Res. Eng: ${measurementSheet.consultantEngineerName || "Resident Engineer"}`,
        `Subcontractor: ${measurementSheet.subcontractor?.name || "Direct Force Account"}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: measurementSheet.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Chainage Station: ${measurementSheet.chainageStation} • Net Qty: ${Number(measurementSheet.totalMeasuredQuantity)} ${measurementSheet.unitOfMeasure}`,
    };
  }

  // 3. Search QualityInspection (Model QC-01)
  const qualityInsp = await prisma.qualityInspection.findFirst({
    where: {
      OR: [
        { inspectionNo: { equals: clean, mode: "insensitive" } },
        { rfiNumber: { equals: clean, mode: "insensitive" } },
        { ncrNumber: { equals: clean, mode: "insensitive" } },
      ],
    },
    include: { project: true },
  });

  if (qualityInsp) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: qualityInsp.inspectionNo || "QC-UNKNOWN",
      documentType: qualityInsp.formCode || "MODEL_QC_01",
      title: qualityInsp.structureElement || "Quality Testing",
      department: "QA_QC_LABORATORY",
      issueDate: qualityInsp.date,
      projectId: qualityInsp.projectId,
    });

    return {
      found: true,
      documentType: `FORM ${qualityInsp.formCode || "MODEL QC-01"} (${qualityInsp.docRef || "OF/TNT/QC/071"}) - QUALITY INSPECTION & LAB TESTING`,
      referenceNumber: qualityInsp.inspectionNo || "QC-RECORD",
      title: `${qualityInsp.structureElement} • ${qualityInsp.inspectionType}`,
      projectName: qualityInsp.project?.name,
      projectCode: qualityInsp.project?.code,
      department: "QA/QC Materials Laboratory",
      issueDate: qualityInsp.date.toISOString(),
      dateEth: qualityInsp.dateEth,
      status: qualityInsp.result,
      signatories: [
        `Lead QA/QC: ${qualityInsp.inspector}`,
        `Consultant Eng: ${qualityInsp.consultantEngineerName || "Resident Materials Engineer"}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: qualityInsp.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Target Spec: ${qualityInsp.targetSpecification || "N/A"} • Measured: ${qualityInsp.measuredValue || "Conforming"}`,
    };
  }

  // 4. Search PaymentCertificate (IPC-009 / OF-060)
  const ipc = await prisma.paymentCertificate.findFirst({
    where: {
      certificateNo: { equals: clean, mode: "insensitive" },
    },
    include: { subContractor: { include: { project: true } } },
  });

  if (ipc) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: ipc.certificateNo,
      documentType: "FORM_OF_060",
      title: ipc.description,
      department: "COMMERCIAL_SUBCONTRACTS",
      issueDate: new Date(),
      totalValuation: Number(ipc.amount),
    });

    return {
      found: true,
      documentType: "FORM OF-060 / IPC-009 - SUB-CONTRACT INTERIM PAYMENT CERTIFICATE",
      referenceNumber: ipc.certificateNo,
      title: ipc.description,
      projectName: ipc.subContractor?.project?.name,
      projectCode: ipc.subContractor?.project?.code,
      department: "Commercial & Subcontract Administration",
      issueDate: new Date().toISOString(),
      status: ipc.status,
      totalValuation: Number(ipc.amount),
      signatories: [
        `Subcontractor: ${ipc.subContractor?.name}`,
        `Certified Quantity: ${Number(ipc.currentQty)} ${ipc.unit}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: sec.sha256Hash,
      timestamp: new Date().toISOString(),
    };
  }

  // 5. Search SubcontractorFinalAccount (Form OF-061)
  const finalAcc = await prisma.subcontractorFinalAccount.findFirst({
    where: {
      fpcNumber: { equals: clean, mode: "insensitive" },
    },
    include: { project: true, subContractor: true },
  });

  if (finalAcc) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: finalAcc.fpcNumber,
      documentType: "FORM_OF_061",
      title: "Subcontractor Final Account Statement & FPC",
      department: "COMMERCIAL_CLOSEOUT",
      issueDate: finalAcc.createdAt,
      totalValuation: Number(finalAcc.finalContractValue),
    });

    return {
      found: true,
      documentType: "FORM OF-061 (OF/TNT/CON/061) - FINAL PAYMENT CERTIFICATE & DISCHARGE DEED",
      referenceNumber: finalAcc.fpcNumber,
      title: `Final Account Settlement - ${finalAcc.subContractor?.name}`,
      projectName: finalAcc.project?.name,
      projectCode: finalAcc.project?.code,
      department: "Commercial & Legal Closeout",
      issueDate: finalAcc.createdAt.toISOString(),
      status: finalAcc.status,
      totalValuation: Number(finalAcc.finalContractValue),
      signatories: [
        `Subcontractor: ${finalAcc.subContractor?.name}`,
        `Discharge Status: ${finalAcc.dischargeSigned ? "Executed Discharge Deed" : "Pending Signature"}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: sec.sha256Hash,
      timestamp: new Date().toISOString(),
    };
  }

  // 6. Search ClientInvoice & ReceiptVoucher
  const invoice = await prisma.clientInvoice.findFirst({
    where: { invoiceNo: { equals: clean, mode: "insensitive" } },
    include: { project: true },
  });

  if (invoice) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: invoice.invoiceNo,
      documentType: "MODEL_CR_01",
      title: invoice.description || "Client Commercial Invoice",
      department: "FINANCE_RECEIVABLES",
      issueDate: invoice.issueDate,
      totalValuation: Number(invoice.totalInvoiceAmount),
    });

    return {
      found: true,
      documentType: "FORM MODEL CR-01 (OF/TNT/FIN/075) - CLIENT COMMERCIAL INVOICE",
      referenceNumber: invoice.invoiceNo,
      title: invoice.description || `Billing for ${invoice.clientName}`,
      projectName: invoice.project?.name,
      projectCode: invoice.project?.code,
      department: "Finance & Accounts Receivable",
      issueDate: invoice.issueDate.toISOString(),
      status: invoice.status,
      totalValuation: Number(invoice.totalInvoiceAmount),
      signatories: [`Client: ${invoice.clientName}`],
      securityToken: sec.securityToken,
      sha256Hash: sec.sha256Hash,
      timestamp: new Date().toISOString(),
    };
  }

  // 7. Search BankGuarantee (Model BG-01)
  const guarantee = await prisma.bankGuarantee.findFirst({
    where: { guaranteeNo: { equals: clean, mode: "insensitive" } },
    include: { contract: true },
  });

  if (guarantee) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: guarantee.guaranteeNo,
      documentType: "MODEL_BG_01",
      title: guarantee.guaranteeType,
      department: "TREASURY_CONTRACTS",
      issueDate: guarantee.issueDate,
      totalValuation: Number(guarantee.amount),
    });

    return {
      found: true,
      documentType: "FORM MODEL BG-01 (OF/TNT/CON/065) - BANK GUARANTEE & SECURITY BOND",
      referenceNumber: guarantee.guaranteeNo,
      title: `${guarantee.guaranteeType} (${guarantee.issuingBank})`,
      projectName: guarantee.contract?.title || "Contract Guarantee",
      projectCode: guarantee.contract?.contractNo,
      department: "Treasury & Bank Securities",
      issueDate: guarantee.issueDate.toISOString(),
      status: guarantee.status,
      totalValuation: Number(guarantee.amount),
      signatories: [`Bank: ${guarantee.issuingBank}`],
      securityToken: sec.securityToken,
      sha256Hash: sec.sha256Hash,
      timestamp: new Date().toISOString(),
    };
  }

  // 8. Search PriceAdjustmentCertificate (Model PA-01 / FIDIC Cl. 13.8)
  const priceAdj = await prisma.priceAdjustmentCertificate.findFirst({
    where: {
      OR: [
        { certificateNo: { equals: clean, mode: "insensitive" } },
        { ipcRef: { equals: clean, mode: "insensitive" } },
      ],
    },
    include: { contract: true, project: true },
  });

  if (priceAdj) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: priceAdj.certificateNo,
      documentType: "MODEL_PA_01",
      title: `Price Adjustment (${priceAdj.billingMonth}) • ${priceAdj.ipcRef}`,
      department: "COMMERCIAL_CONTRACTS",
      issueDate: priceAdj.issueDate,
      projectId: priceAdj.projectId || undefined,
      totalValuation: Number(priceAdj.netEscalationAmount),
    });

    return {
      found: true,
      documentType: "FORM MODEL PA-01 (OF/TNT/CON/068) - FIDIC CL. 13.8 PRICE ADJUSTMENT CERTIFICATE",
      referenceNumber: priceAdj.certificateNo,
      title: `Price Escalation Factor Pn = ${Number(priceAdj.adjustmentFactorPn).toFixed(5)} (${priceAdj.billingMonth})`,
      projectName: priceAdj.project?.name || priceAdj.contract?.title,
      projectCode: priceAdj.project?.code || priceAdj.contract?.contractNo,
      department: "Commercial & Contract Administration",
      issueDate: priceAdj.issueDate.toISOString(),
      dateEth: priceAdj.billingMonthEth,
      status: priceAdj.status,
      totalValuation: Number(priceAdj.netEscalationAmount),
      signatories: [
        `Contractor QS: ${priceAdj.contractorQS}`,
        `Resident Eng: ${priceAdj.residentEngineer}`,
        `Employer Rep: ${priceAdj.employerRep}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: priceAdj.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Executed Work Vn: ${Number(priceAdj.executedWorkValuation).toLocaleString()} ETB • Escalation: ${Number(priceAdj.escalationRatePercent).toFixed(3)}% • IPC Ref: ${priceAdj.ipcRef}`,
    };
  }

  // 9. Search TakingOverCertificate (Model TOC-01 / FIDIC Cl. 10)
  const toc = await prisma.takingOverCertificate.findFirst({
    where: {
      certificateNo: { equals: clean, mode: "insensitive" },
    },
    include: { contract: true, project: true, snagListItems: true },
  });

  if (toc) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: toc.certificateNo,
      documentType: "MODEL_TOC_01",
      title: `Substantial Completion Taking-Over • ${toc.takingOverScope}`,
      department: "PROJECT_CONTRACTS",
      issueDate: toc.substantialCompletionDate,
      projectId: toc.projectId || undefined,
      totalValuation: Number(toc.retention50ReleaseSum),
    });

    const pendingSnags = toc.snagListItems.filter((s) => s.status !== "VERIFIED_BY_ENGINEER").length;

    return {
      found: true,
      documentType: "FORM MODEL TOC-01 (OF/TNT/CON/070) - FIDIC CL. 10 TAKING-OVER CERTIFICATE",
      referenceNumber: toc.certificateNo,
      title: `${toc.scopeDescription} (${toc.takingOverScope.replace(/_/g, " ")})`,
      projectName: toc.project?.name || toc.contract?.title,
      projectCode: toc.project?.code || toc.contract?.contractNo,
      department: "Project Engineering & Contract Administration",
      issueDate: toc.substantialCompletionDate.toISOString(),
      dateEth: toc.completionDateEth,
      status: toc.status,
      totalValuation: Number(toc.totalCertifiedContractValue),
      signatories: [
        `Contractor PM: ${toc.contractorRepresentative}`,
        `Resident Eng: ${toc.supervisingConsultant}`,
        `Employer Rep: ${toc.employerRepresentative}`,
        `Authority Rep: ${toc.authorityRepresentative || "Regional Bureau"}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: toc.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Retention 50% Released: ${Number(toc.retention50ReleaseSum).toLocaleString()} ETB • DNP Warranty: ${toc.dnpDays} Days (Exp: ${toc.dnpExpiryDate.toISOString().slice(0, 10)}) • Active Snags: ${pendingSnags} items`,
    };
  }

  // 10. Search PerformanceCertificate (Model FPC-01 / FIDIC Cl. 11.9)
  const fpc = await prisma.performanceCertificate.findFirst({
    where: {
      certificateNo: { equals: clean, mode: "insensitive" },
    },
    include: { contract: true, project: true, takingOverCertificate: true },
  });

  if (fpc) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: fpc.certificateNo,
      documentType: "MODEL_FPC_01",
      title: `Performance Certificate • ${fpc.scopeOfWorks}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: fpc.performanceCertDate,
      projectId: fpc.projectId || undefined,
      totalValuation: Number(fpc.retention2nd50ReleaseSum),
    });

    return {
      found: true,
      documentType: "FORM MODEL FPC-01 (OF/TNT/CON/071) - FIDIC CL. 11.9 PERFORMANCE CERTIFICATE",
      referenceNumber: fpc.certificateNo,
      title: `${fpc.scopeOfWorks} (Defects Notification Period Certified)`,
      projectName: fpc.project?.name || fpc.contract?.title,
      projectCode: fpc.project?.code || fpc.contract?.contractNo,
      department: "Contracts Commercial & Engineering Administration",
      issueDate: fpc.performanceCertDate.toISOString(),
      dateEth: fpc.performanceCertDateEth,
      status: fpc.status,
      totalValuation: Number(fpc.finalContractSum),
      signatories: [
        `Contractor PM: ${fpc.contractorRepresentative}`,
        `Chief Resident Eng: ${fpc.supervisingConsultant}`,
        `Employer Rep: ${fpc.employerRepresentative}`,
        `Regional Auditor: ${fpc.authorityRepresentative || "Ministry/Regional Bureau"}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: fpc.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Final 50% Retention Released: ${Number(fpc.retention2nd50ReleaseSum).toLocaleString()} ETB • Performance Security Returned: ${Number(fpc.performanceSecuritySum).toLocaleString()} ETB (${fpc.performanceSecurityBank || "Bank"}) • DNP Expiry: ${fpc.dnpExpiryDate.toISOString().slice(0, 10)}`,
    };
  }

  // 11. Search FinalPaymentCertificate (Model FPC-02 / FIDIC Cl. 14.11 & 14.13 / OF/TNT/CON/072)
  const finalPayment = await prisma.finalPaymentCertificate.findFirst({
    where: {
      OR: [
        { certificateNo: { equals: clean, mode: "insensitive" } },
        { statementRef: { equals: clean, mode: "insensitive" } },
        { docRef: { equals: clean, mode: "insensitive" } },
      ],
    },
    include: { contract: true, project: true, performanceCertificate: true },
  });

  if (finalPayment) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: finalPayment.certificateNo,
      documentType: "MODEL_FPC_02",
      title: `Final Payment Certificate • ${finalPayment.contractScope}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: finalPayment.certificationDate,
      projectId: finalPayment.projectId || undefined,
      totalValuation: Number(finalPayment.finalBalanceDue),
    });

    return {
      found: true,
      documentType: "FORM MODEL FPC-02 (OF/TNT/CON/072) - FIDIC CL. 14.13 FINAL PAYMENT CERTIFICATE",
      referenceNumber: finalPayment.certificateNo,
      title: `${finalPayment.contractScope} (Prime Contractor Final Statement Settlement)`,
      projectName: finalPayment.project?.name || finalPayment.contract?.title,
      projectCode: finalPayment.project?.code || finalPayment.contract?.contractNo,
      department: "Contracts Commercial & Engineering Administration",
      issueDate: finalPayment.certificationDate.toISOString(),
      dateEth: finalPayment.dateEth,
      status: finalPayment.status,
      totalValuation: Number(finalPayment.finalBalanceDue),
      signatories: [
        `Contractor PM: ${finalPayment.contractorRepresentative}`,
        `Supervising Consultant: ${finalPayment.supervisingConsultant}`,
        `Employer Rep: ${finalPayment.employerRepresentative}`,
        `Auditor Rep: ${finalPayment.auditorRepresentative || "Ministry/ERA Inspector"}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: finalPayment.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Final Gross: ${Number(finalPayment.finalGrossContractSum).toLocaleString()} ETB • Historical IPCs Credited: ${Number(finalPayment.previousInterimPayments).toLocaleString()} ETB • Net Due: ${Number(finalPayment.finalBalanceDue).toLocaleString()} ETB (${finalPayment.balancePayableTo}) • Discharge Signed: ${finalPayment.dischargeSigned ? "YES (" + (finalPayment.dischargeRef || "FIDIC 14.12") + ")" : "PENDING"}`,
    };
  }

  // 12. Search DisputeAdjudication (Model DAB-01 / FIDIC Cl. 20.2 - 20.8 / OF/TNT/CON/073)
  const dispute = await prisma.disputeAdjudication.findFirst({
    where: {
      OR: [
        { disputeNo: { equals: clean, mode: "insensitive" } },
        { docRef: { equals: clean, mode: "insensitive" } },
      ],
    },
    include: { contract: true, project: true, claim: true },
  });

  if (dispute) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: dispute.disputeNo,
      documentType: "MODEL_DAB_01",
      title: `DAB Dispute • ${dispute.title}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: dispute.dabDecisionDate ? dispute.dabDecisionDate : dispute.referralDate,
      projectId: dispute.projectId || undefined,
      totalValuation:
        Number(dispute.awardedAmount) > 0
          ? Number(dispute.awardedAmount)
          : Number(dispute.claimedAmount),
    });

    return {
      found: true,
      documentType:
        "FORM MODEL DAB-01 (OF/TNT/CON/073) - FIDIC CL. 20.4 DISPUTE ADJUDICATION BOARD DECISION",
      referenceNumber: dispute.disputeNo,
      title: `${dispute.title} (${dispute.disputeType.replace(/_/g, " ")})`,
      projectName: dispute.project?.name || dispute.contract?.title,
      projectCode: dispute.project?.code || dispute.contract?.contractNo,
      department: "Contracts Commercial & Legal Administration",
      issueDate: (dispute.dabDecisionDate || dispute.referralDate).toISOString(),
      dateEth: dispute.referralDateEth,
      status: dispute.status,
      totalValuation:
        Number(dispute.awardedAmount) > 0
          ? Number(dispute.awardedAmount)
          : Number(dispute.claimedAmount),
      signatories: [
        `Contractor PM: ${dispute.contractorRepresentative}`,
        `Supervising Consultant: ${dispute.supervisingConsultant}`,
        `Employer Rep: ${dispute.employerRepresentative}`,
        `DAB Chairman: ${dispute.adjudicatorSignatory}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: dispute.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Claimed: ${Number(dispute.claimedAmount).toLocaleString()} ETB (${dispute.claimedEotDays} d EOT) • DAB Awarded: ${Number(dispute.awardedAmount).toLocaleString()} ETB (+${dispute.awardedEotDays} d EOT) • 84-Day Deadline: ${dispute.statutoryDeadline84.toISOString().slice(0, 10)} • NOD Status: ${dispute.nodSubmitted ? "YES (" + (dispute.nodParty || "Party") + ")" : "ACCEPTED BINDING"}`,
    };
  }

  // 13. Search SiteInstruction (Form Model SI-01 / FIDIC Cl. 3.3 / OF/TNT/CON/048)
  const siteInstruction = await prisma.siteInstruction.findFirst({
    where: {
      OR: [
        { instructionNo: { equals: clean, mode: "insensitive" } },
        { id: clean },
      ],
    },
    include: {
      project: { select: { name: true, code: true } },
      contract: { select: { contractNo: true, title: true } },
    },
  });

  if (siteInstruction) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: siteInstruction.instructionNo,
      documentType: "MODEL_SI_01",
      title: `Site Instruction • ${siteInstruction.title}`,
      department: "PROJECT_OPERATIONS",
      issueDate: siteInstruction.issuanceDate,
      projectId: siteInstruction.projectId,
      totalValuation: Number(siteInstruction.estimatedCostImpact || 0),
    });

    return {
      found: true,
      documentType:
        "FORM MODEL SI-01 (OF/TNT/CON/048) - FIDIC CL. 3.3 ENGINEER'S SITE INSTRUCTION",
      referenceNumber: siteInstruction.instructionNo,
      title: `${siteInstruction.title} (${siteInstruction.instructionType.replace(/_/g, " ")})`,
      projectName: siteInstruction.project?.name || siteInstruction.contract?.title,
      projectCode: siteInstruction.project?.code || siteInstruction.contract?.contractNo,
      department: "Projects & Site Engineering Operations",
      issueDate: siteInstruction.issuanceDate.toISOString(),
      dateEth: siteInstruction.issuanceDateEth,
      status: siteInstruction.status,
      totalValuation: Number(siteInstruction.estimatedCostImpact || 0),
      signatories: [
        `Issuing Engineer: ${siteInstruction.issuingEngineer}`,
        `Supervising Firm: ${siteInstruction.supervisingFirm}`,
        `Contractor PM: ${siteInstruction.contractorRepresentative}`,
        `QA/QC Lead: ${siteInstruction.qaQcInspector || "TNT QA/QC Inspector"}`,
        `Commercial QS: ${siteInstruction.commercialQsReviewer || "TNT Commercial QS"}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: siteInstruction.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Location: ${siteInstruction.locationChainage} • Element: ${siteInstruction.structureElement} • Priority: ${siteInstruction.priority} • Est Cost: ETB ${Number(siteInstruction.estimatedCostImpact || 0).toLocaleString()} • Est Delay: ${siteInstruction.estimatedDelayDays || 0}d • Oral Confirmation: ${siteInstruction.isOralConfirmation ? "YES (Cl. 3.3)" : "NO"} • Linked VO: ${siteInstruction.linkedVariationOrderRef || "None"} • Linked Claim: ${siteInstruction.linkedClaimRef || "None"}`,
    };
  }

  // 14. Search SubcontractAgreement (Form Model SUB-01 / FIDIC Conditions of Subcontract 2011 / OF/TNT/CON/065)
  const subAgreement = await prisma.subcontractAgreement.findFirst({
    where: {
      OR: [
        { agreementNo: { equals: clean, mode: "insensitive" } },
        { id: clean },
      ],
    },
    include: {
      project: { select: { name: true, code: true } },
      subcontractor: { select: { name: true, tinNumber: true, trade: true } },
      contract: { select: { contractNo: true, title: true } },
    },
  });

  if (subAgreement) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: subAgreement.agreementNo,
      documentType: "MODEL_SUB_01",
      title: `Subcontract Agreement • ${subAgreement.title}`,
      department: "CONTRACTS_COMMERCIAL",
      issueDate: subAgreement.agreementDate,
      projectId: subAgreement.projectId,
      totalValuation: Number(subAgreement.contractSum),
    });

    return {
      found: true,
      documentType:
        "FORM MODEL SUB-01 (OF/TNT/CON/065) - FIDIC CONDITIONS OF SUBCONTRACT (2011)",
      referenceNumber: subAgreement.agreementNo,
      title: `${subAgreement.title} (${subAgreement.tradeCategory.replace(/_/g, " ")})`,
      projectName: subAgreement.project?.name,
      projectCode: subAgreement.project?.code,
      department: "Contracts & Commercial Subcontract Administration",
      issueDate: subAgreement.agreementDate.toISOString(),
      status: subAgreement.status,
      totalValuation: Number(subAgreement.contractSum),
      signatories: [
        `Subcontractor MD: ${subAgreement.subcontractorDirectorSign || subAgreement.subcontractor?.name}`,
        `TNT Managing Director: ${subAgreement.managingDirectorSign}`,
        `TNT Commercial Director: ${subAgreement.commercialDirectorSign}`,
        `Resident Engineer Witness: ${subAgreement.residentEngineerWitness}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: subAgreement.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Partner: ${subAgreement.subcontractor?.name} (TIN: ${subAgreement.subcontractor?.tinNumber || "N/A"}) • Trade: ${subAgreement.tradeCategory} • Sum: ETB ${Number(subAgreement.contractSum).toLocaleString()} • APG: ${Number(subAgreement.advancePaymentPercent)}% (ETB ${Number(subAgreement.advancePaymentSum).toLocaleString()}) • Retention: ${Number(subAgreement.retentionPercent)}% • DNP: ${subAgreement.defectsLiabilityMonths}m • Dispute: ${subAgreement.disputeResolutionMode}`,
    };
  }

  // 15. Search DisposalRecord (Form Model MD-01 / OF/TNT/MAT/035 / Condemnation & Disposal Board)
  const disposalRecord = await prisma.disposalRecord.findFirst({
    where: {
      OR: [
        { disposalNo: { equals: clean, mode: "insensitive" } },
        { id: clean },
      ],
    },
    include: {
      project: { select: { name: true, code: true } },
      store: { select: { name: true, location: true } },
    },
  });

  if (disposalRecord) {
    const sec = generateDocumentSecurityHash({
      referenceNumber: disposalRecord.disposalNo,
      documentType: "MODEL_MD_01",
      title: `Disposal Certificate • ${disposalRecord.itemName}`,
      department: "SUPPLY_CHAIN_MATERIALS",
      issueDate: disposalRecord.disposalDate,
      projectId: disposalRecord.projectId,
      totalValuation: Number(disposalRecord.realizedSalePrice || disposalRecord.bookValue || 0),
    });

    return {
      found: true,
      documentType:
        "FORM MODEL MD-01 (OF/TNT/MAT/035) - CONDEMNATION & DISPOSAL BOARD CERTIFICATE",
      referenceNumber: disposalRecord.disposalNo,
      title: `${disposalRecord.itemName} (${disposalRecord.itemCategory.replace(/_/g, " ")})`,
      projectName: disposalRecord.project?.name || disposalRecord.store?.name || "Central Stores & Depot",
      projectCode: disposalRecord.project?.code || "TNT-SCM-DISP",
      department: "Materials Supply Chain & Fixed Assets",
      issueDate: disposalRecord.disposalDate.toISOString(),
      status: disposalRecord.boardApprovalStatus,
      totalValuation: Number(disposalRecord.realizedSalePrice || disposalRecord.bookValue || 0),
      signatories: [
        `Disposal Committee Chair: ${disposalRecord.committeeChairperson}`,
        `Chief Technical Inspector: ${disposalRecord.technicalInspector}`,
        `Finance Representative: ${disposalRecord.financeRepresentative}`,
        `Internal Audit Witness: ${disposalRecord.internalAuditWitness}`,
      ],
      securityToken: sec.securityToken,
      sha256Hash: disposalRecord.securityHash || sec.sha256Hash,
      timestamp: new Date().toISOString(),
      notes: `Category: ${disposalRecord.itemCategory} • Qty: ${Number(disposalRecord.quantity)} ${disposalRecord.uom} • Method: ${disposalRecord.disposalMethod} • Reason: ${disposalRecord.conditionReason} • Book Value: ETB ${Number(disposalRecord.bookValue).toLocaleString()} • Reserve: ETB ${Number(disposalRecord.reservePrice || 0).toLocaleString()} • Realized: ETB ${Number(disposalRecord.realizedSalePrice || 0).toLocaleString()} • Net Gain/Loss: ETB ${Number(disposalRecord.netDisposalProfitLoss || 0).toLocaleString()} • Buyer: ${disposalRecord.buyerName || "Public Auction / N/A"}`,
    };
  }

  return { found: false, query: clean };
}

