/**
 * Runtime-safe Employee Loan enums and TypeScript types.
 * SQL Server Prisma schema stores these fields as String without native DB enums,
 * so client and server components must import runtime constants from here rather
 * than @prisma/client.
 */

export const LoanType = {
  PERSONAL_LOAN: "PERSONAL_LOAN",
  EMERGENCY_LOAN: "EMERGENCY_LOAN",
  SALARY_ADVANCE: "SALARY_ADVANCE",
  MEDICAL_LOAN: "MEDICAL_LOAN",
  HOUSING_LOAN: "HOUSING_LOAN",
  OTHER: "OTHER",
} as const;
export type LoanType = (typeof LoanType)[keyof typeof LoanType];

export const LoanStatus = {
  PENDING: "PENDING",
  REVIEWED: "REVIEWED",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  ACTIVE: "ACTIVE",
  COMPLETED: "COMPLETED",
  SUSPENDED: "SUSPENDED",
} as const;
export type LoanStatus = (typeof LoanStatus)[keyof typeof LoanStatus];

export const InstallmentStatus = {
  PENDING: "PENDING",
  PAID: "PAID",
  POSTPONED: "POSTPONED",
  WAIVED: "WAIVED",
} as const;
export type InstallmentStatus =
  (typeof InstallmentStatus)[keyof typeof InstallmentStatus];
