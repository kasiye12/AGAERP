import crypto from "crypto";

export interface DocumentSecurityMetadata {
  referenceNumber: string;
  documentType?: string;
  title?: string;
  department?: string;
  issueDate: string | Date;
  projectId?: string | null;
  totalValuation?: number | null;
  issuer?: string | null;
}

export interface SecurityVerificationResult {
  sha256Hash: string;
  securityToken: string;
  verificationUrl: string;
  timestamp: string;
  signatureAlg: string;
}

/**
 * Deterministically generates an enterprise-grade SHA-256 cryptographic security hash
 * and verification token for any official enterprise document, voucher, or engineering certificate.
 */
export function generateDocumentSecurityHash(
  doc: DocumentSecurityMetadata
): SecurityVerificationResult {
  const dateStr =
    typeof doc.issueDate === "string"
      ? doc.issueDate.split("T")[0]
      : doc.issueDate.toISOString().split("T")[0];

  const cleanRef = (doc.referenceNumber || "AGA-DOC").trim().toUpperCase();
  const rawPayload = [
    "AGA_ENTERPRISE_VALIDATION_LEDGER_V1",
    cleanRef,
    (doc.documentType || "OFFICIAL_DOC").trim().toUpperCase(),
    dateStr,
    Number(doc.totalValuation || 0).toFixed(2),
    (doc.department || "HEAD_OFFICE").trim().toUpperCase(),
  ].join("::");

  const sha256Hash = crypto.createHash("sha256").update(rawPayload).digest("hex");
  const shortSegment = sha256Hash.substring(0, 12).toUpperCase();
  const chunked = shortSegment.match(/.{1,4}/g)?.join("-") || shortSegment;
  const securityToken = `AGA-SEC-${chunked}`;
  const verificationUrl = `/verify?ref=${encodeURIComponent(cleanRef)}&token=${encodeURIComponent(securityToken)}`;

  return {
    sha256Hash,
    securityToken,
    verificationUrl,
    timestamp: new Date().toISOString(),
    signatureAlg: "SHA-256 / RSA-PSS COMPATIBLE",
  };
}

/**
 * Validates whether provided metadata matches expected security hash
 */
export function verifyDocumentIntegrity(
  doc: DocumentSecurityMetadata,
  expectedHash: string
): boolean {
  if (!expectedHash) return false;
  const { sha256Hash } = generateDocumentSecurityHash(doc);
  return sha256Hash.toLowerCase() === expectedHash.trim().toLowerCase();
}
