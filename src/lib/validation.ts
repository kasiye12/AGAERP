import { z } from "zod";

/**
 * Enterprise Validation Engine for AGA ERP / AGA Construction ERP
 * Compatible with modern TypeScript and Zod schema validation.
 */

export function formatZodError(error: z.ZodError): string {
  const issues = (error as any).issues || (error as any).errors || [];
  return issues.map((i: any) => i.message || "Invalid input").join("; ");
}

export function validateInput<S extends z.ZodTypeAny>(
  schema: S,
  data: unknown
): { success: true; data: z.infer<S> } | { success: false; error: string } {
  const result = schema.safeParse(data);
  if (!result.success) {
    return { success: false, error: formatZodError(result.error) };
  }
  return { success: true, data: result.data };
}

export function formDataToObject(formData: FormData): Record<string, any> {
  const obj: Record<string, any> = {};
  formData.forEach((value, key) => {
    if (obj[key] !== undefined) {
      if (Array.isArray(obj[key])) {
        obj[key].push(value);
      } else {
        obj[key] = [obj[key], value];
      }
    } else {
      obj[key] = value;
    }
  });
  return obj;
}

export function validateFormData<S extends z.ZodTypeAny>(
  schema: S,
  formData: FormData
): { success: true; data: z.infer<S> } | { success: false; error: string } {
  const raw = formDataToObject(formData);
  return validateInput(schema, raw);
}

// -------------------------------------------------------------
// Core Field Building Blocks
// -------------------------------------------------------------

export const stringNonEmpty = (fieldName: string) =>
  z
    .string({ message: `${fieldName} is mandatory.` })
    .trim()
    .min(1, `${fieldName} cannot be empty.`);

export const optionalString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (val === "" || val === undefined ? null : val));

export const numberCoerce = (fieldName: string, min = 0) =>
  z.preprocess((val) => {
    if (val === "" || val === null || val === undefined) return undefined;
    const num = Number(val);
    return isNaN(num) ? val : num;
  }, z.number({ message: `${fieldName} must be a number.` }).min(min, `${fieldName} cannot be less than ${min}.`));

export const positiveNumberCoerce = (fieldName: string) =>
  z.preprocess((val) => {
    if (val === "" || val === null || val === undefined) return undefined;
    const num = Number(val);
    return isNaN(num) ? val : num;
  }, z.number({ message: `${fieldName} must be a number.` }).gt(0, `${fieldName} must be greater than 0.`));

export const optionalNumberCoerce = (fieldName: string, min = 0) =>
  z.preprocess((val) => {
    if (val === "" || val === null || val === undefined) return null;
    const num = Number(val);
    return isNaN(num) ? null : num;
  }, z.number({ message: `${fieldName} must be a valid number.` }).min(min, `${fieldName} cannot be less than ${min}.`).nullable().optional());

export const validDateString = (fieldName: string) =>
  z
    .string({ message: `${fieldName} is mandatory.` })
    .trim()
    .min(1, `${fieldName} is mandatory.`)
    .refine((val) => !isNaN(Date.parse(val)), {
      message: `${fieldName} must be a valid calendar date format (YYYY-MM-DD).`,
    });

export const optionalDateString = (fieldName: string) =>
  z.preprocess((val) => {
    if (!val || val === "") return null;
    return val;
  }, z.string().refine((val) => !isNaN(Date.parse(val)), {
    message: `${fieldName} must be a valid calendar date format.`,
  }).nullable().optional());

export const tinSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((val) => !val || /^[0-9A-Za-z-]{8,15}$/.test(val), {
    message: "TIN must be a valid 8-15 digit taxpayer identification number.",
  });

// -------------------------------------------------------------
// Domain Schemas: Equipment & Rental Management
// -------------------------------------------------------------

export const CreateRentalAgreementSchema = z.object({
  agreementType: z.enum(["HIRED_IN", "HIRED_OUT"]).default("HIRED_IN"),
  vendorOrCustomerName: stringNonEmpty("Lessor or Customer Partner Name"),
  vendorOrCustomerTin: tinSchema,
  licenseNumber: optionalString,
  contactPhone: optionalString,
  contactPerson: optionalString,
  bankName: optionalString,
  bankAccount: optionalString,
  location: optionalString,
  projectId: optionalString,
  equipmentId: optionalString,
  equipmentName: stringNonEmpty("Equipment / Machinery Name"),
  equipmentCode: optionalString,
  plateNumber: optionalString,
  chassisNo: optionalString,
  category: optionalString,
  fuelMode: z.enum(["DRY_LEASE", "WET_LEASE"]).default("DRY_LEASE"),
  operatorIncluded: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
  operatorName: optionalString,
  agreedHourlyRate: positiveNumberCoerce("Contract agreed hourly rate"),
  agreedDailyRate: optionalNumberCoerce("Agreed daily rate"),
  minMonthlyHours: optionalNumberCoerce("Minimum monthly guaranteed hours"),
  overtimeMultiplier: optionalNumberCoerce("Overtime multiplier", 1.0).default(1.25),
  advancePaymentAmount: optionalNumberCoerce("Advance payment pool").default(0),
  advanceRecoveryRatePercent: optionalNumberCoerce("Advance recovery rate %", 0).default(20),
  mobilizationFee: optionalNumberCoerce("Mobilization fee").default(0),
  demobilizationFee: optionalNumberCoerce("Demobilization fee").default(0),
  startDate: validDateString("Agreement start date"),
  endDate: optionalDateString("Agreement end date"),
  termsAndConditions: optionalString,
  preparedBy: stringNonEmpty("Author / Officer Name"),
}).refine((data) => {
  if (data.startDate && data.endDate) {
    return new Date(data.startDate) <= new Date(data.endDate);
  }
  return true;
}, {
  message: "Agreement start date cannot be later than end date.",
  path: ["endDate"],
});

export const UpdateRentalAgreementSchema = z.object({
  id: stringNonEmpty("Rental Agreement ID"),
  agreementType: z.enum(["HIRED_IN", "HIRED_OUT"]).default("HIRED_IN"),
  vendorOrCustomerName: stringNonEmpty("Lessor or Customer Partner Name"),
  vendorOrCustomerTin: optionalString,
  licenseNumber: optionalString,
  contactPhone: optionalString,
  contactPerson: optionalString,
  bankName: optionalString,
  bankAccount: optionalString,
  location: optionalString,
  projectId: optionalString,
  equipmentName: stringNonEmpty("Equipment / Machinery Name"),
  equipmentCode: optionalString,
  plateNumber: optionalString,
  chassisNo: optionalString,
  category: optionalString,
  fuelMode: z.enum(["DRY_LEASE", "WET_LEASE"]).default("DRY_LEASE"),
  operatorIncluded: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
  operatorName: optionalString,
  agreedHourlyRate: positiveNumberCoerce("Contract agreed hourly rate"),
  agreedDailyRate: optionalNumberCoerce("Agreed daily rate"),
  minMonthlyHours: optionalNumberCoerce("Minimum monthly guaranteed hours"),
  overtimeMultiplier: optionalNumberCoerce("Overtime multiplier", 1.0).default(1.25),
  advancePaymentAmount: optionalNumberCoerce("Advance payment pool").default(0),
  advanceRecoveryRatePercent: optionalNumberCoerce("Advance recovery rate %", 0).default(20),
  mobilizationFee: optionalNumberCoerce("Mobilization fee").default(0),
  demobilizationFee: optionalNumberCoerce("Demobilization fee").default(0),
  vatRate: optionalNumberCoerce("VAT Rate %", 15).default(15),
  whtRate: optionalNumberCoerce("WHT Rate %", 2).default(2),
  status: z.enum(["DRAFT", "ACTIVE", "SUSPENDED", "TERMINATED", "COMPLETED"]).default("ACTIVE"),
  startDate: validDateString("Agreement start date"),
  endDate: optionalDateString("Agreement end date"),
  termsAndConditions: optionalString,
});

export const IssuePaymentCertificateSchema = z.object({
  agreementId: stringNonEmpty("Governing Rental Agreement"),
  periodStart: validDateString("Billing period start date"),
  periodEnd: validDateString("Billing period end date"),
  openingSmu: numberCoerce("Opening Service Meter Unit (SMU)"),
  closingSmu: numberCoerce("Closing Service Meter Unit (SMU)"),
  workingHours: numberCoerce("Billable working hours"),
  idleHours: optionalNumberCoerce("Client standby / idle hours").default(0),
  breakdownHours: optionalNumberCoerce("Mechanical breakdown hours").default(0),
  fuelDeductions: optionalNumberCoerce("Fuel contra-charge deductions").default(0),
  fuelLitersSupplied: optionalNumberCoerce("Fuel liters supplied").default(0),
  otherDeductions: optionalNumberCoerce("Other site operational deductions").default(0),
  deductionRemarks: optionalString,
  timekeeperName: optionalString,
  residentEngineerName: optionalString,
  approvedByName: optionalString,
  remarks: optionalString,
}).refine((data) => data.closingSmu >= data.openingSmu, {
  message: "Closing SMU meter reading cannot be lower than Opening SMU.",
  path: ["closingSmu"],
}).refine((data) => new Date(data.periodStart) <= new Date(data.periodEnd), {
  message: "Billing period start date cannot be after end date.",
  path: ["periodEnd"],
});

export const RegisterEquipmentSchema = z.object({
  equipmentCode: stringNonEmpty("Equipment Asset Code"),
  name: stringNonEmpty("Equipment Name"),
  category: stringNonEmpty("Asset Category"),
  plateNumber: optionalString,
  purchaseDate: optionalDateString("Purchase date"),
  status: z.enum(["AVAILABLE", "DEPLOYED", "MAINTENANCE", "RETIRED", "IDLE"]).default("AVAILABLE"),
  model: optionalString,
  serialNumber: optionalString,
  engineNumber: optionalString,
  chassisNumber: optionalString,
  manufacturingYear: optionalNumberCoerce("Manufacturing Year", 1900),
  brand: optionalString,
  capacity: optionalString,
  fuelType: optionalString.default("DIESEL"),
  ownership: optionalString.default("OWNED"),
});

export const DispatchEquipmentSchema = z.object({
  equipmentId: stringNonEmpty("Equipment asset"),
  projectId: stringNonEmpty("Destination project"),
  deployDate: validDateString("Dispatch date"),
  meterReading: optionalNumberCoerce("Opening meter reading"),
  rentalRate: optionalNumberCoerce("Internal or commercial rental rate"),
});

export const TransferEquipmentSchema = z.object({
  currentDeploymentId: stringNonEmpty("Active deployment record"),
  targetProjectId: stringNonEmpty("Target project"),
  transferDate: validDateString("Transfer date"),
  meterReading: optionalNumberCoerce("Transfer meter reading"),
  rentalRate: optionalNumberCoerce("Rental rate"),
});

export const UpdateEquipmentDeploymentSchema = z.object({
  id: stringNonEmpty("Deployment Record ID"),
  projectId: optionalString,
  deployDate: optionalDateString("Deploy date"),
  returnDate: optionalDateString("Return date"),
  status: optionalString,
  meterReading: optionalNumberCoerce("Opening meter reading"),
  rentalRate: optionalNumberCoerce("Internal or commercial rental rate"),
  operatorName: optionalString,
  location: optionalString,
  customerName: optionalString,
  customerTin: optionalString,
  durationDays: optionalNumberCoerce("Duration in days"),
  totalWorkingHours: optionalNumberCoerce("Working hours"),
  fuelSuppliedLiters: optionalNumberCoerce("Fuel supplied in liters"),
});


// -------------------------------------------------------------
// Domain Schemas: Maintenance Job Cards
// -------------------------------------------------------------

export const CreateJobCardSchema = z.object({
  equipmentId: optionalString,
  vehicleId: optionalString,
  serviceType: z.enum(["PREVENTIVE", "BREAKDOWN", "REGULAR", "OVERHAUL"]),
  complaint: stringNonEmpty("Maintenance scope / driver defect report"),
  issueDate: validDateString("Job card issue date"),
  mechanicName: optionalString,
}).refine((data) => !!data.equipmentId || !!data.vehicleId, {
  message: "A job card must be assigned to either an equipment or fleet vehicle.",
  path: ["equipmentId"],
});

export const CreateMaintenanceJobCardSchema = z.object({
  targetType: z.enum(["EQUIPMENT", "VEHICLE"]),
  targetId: stringNonEmpty("Target asset (Equipment or Vehicle)"),
  serviceType: z.enum(["PREVENTIVE", "BREAKDOWN", "REGULAR", "OVERHAUL"]).default("PREVENTIVE"),
  complaint: stringNonEmpty("Maintenance complaint / defect report"),
  mechanicName: optionalString,
});

export const AddServiceInputSchema = z.object({
  jobCardId: stringNonEmpty("Job card ID"),
  materialId: optionalString,
  quantityUsed: positiveNumberCoerce("Quantity used").default(1),
  description: stringNonEmpty("Service input description / work performed"),
});

export const UpdateJobCardSchema = z.object({
  id: stringNonEmpty("Job Card ID"),
  serviceType: z.enum(["PREVENTIVE", "BREAKDOWN", "REGULAR", "OVERHAUL"]),
  complaint: stringNonEmpty("Complaint / Scope of work"),
  mechanicName: optionalString,
  status: z.enum(["OPEN", "IN_PROGRESS", "COMPLETED", "CANCELLED"]).default("OPEN"),
  partsCost: optionalNumberCoerce("Parts Cost"),
  laborCost: optionalNumberCoerce("Labor Cost"),
  outsourcedCost: optionalNumberCoerce("Outsourced / Specialist Cost"),
  paymentStatus: optionalString,
  paymentReference: optionalString,
});

export const UpdateFuelDispenseLogSchema = z.object({
  id: stringNonEmpty("Log ID"),
  meterBefore: numberCoerce("Meter Before", 0),
  meterAfter: numberCoerce("Meter After", 0),
  quantityLiters: positiveNumberCoerce("Quantity Dispensed (L)"),
  unitPriceETB: optionalNumberCoerce("Unit Price (ETB)", 0),
  currentSMU: optionalNumberCoerce("Current SMU (hrs)", 0),
  previousSMU: optionalNumberCoerce("Previous SMU (hrs)", 0),
  currentOdometer: optionalNumberCoerce("Current Odometer (km)", 0),
  previousOdometer: optionalNumberCoerce("Previous Odometer (km)", 0),
  workActivity: stringNonEmpty("Work Activity"),
  siteLocation: stringNonEmpty("Site Location"),
  equipmentOperator: stringNonEmpty("Equipment Operator"),
  dispenserOperator: stringNonEmpty("Dispenser Operator"),
  verifiedBy: optionalString,
  approvedBy: optionalString,
  status: z.enum(["ISSUED", "VERIFIED", "FLAGGED_AUDIT", "VOIDED"]).default("ISSUED"),
  remarks: optionalString,
});

export const UpdateFuelBowserSchema = z.object({
  id: stringNonEmpty("Bowser ID"),
  name: stringNonEmpty("Bowser Name"),
  bowserType: z.enum(["MOBILE_BOWSER", "STATIC_TANK", "SERVICE_TRUCK"]).default("MOBILE_BOWSER"),
  plateNumber: optionalString,
  capacityLiters: positiveNumberCoerce("Capacity (L)"),
  currentFuelBalance: numberCoerce("Current Fuel Balance (L)", 0),
  meterCurrentTotalizer: numberCoerce("Flow Meter Totalizer (L)", 0),
  dispenserFlowMeterNo: optionalString,
  assignedDriver: optionalString,
  assignedDriverPhone: optionalString,
  status: z.enum(["ACTIVE", "REPLENISHING", "MAINTENANCE", "DECOMMISSIONED"]).default("ACTIVE"),
  projectId: optionalString,
});


// -------------------------------------------------------------
// Domain Schemas: Accounts Payable & Payment Vouchers
// -------------------------------------------------------------

export const CreatePaymentVoucherSchema = z.object({
  payeeType: z.enum(["SUPPLIER", "SUBCONTRACTOR", "EQUIPMENT_LESSOR", "OTHER"]).default("SUPPLIER"),
  payeeName: stringNonEmpty("Payee Beneficiary Name"),
  payeeNameAmharic: optionalString,
  payeeTin: tinSchema,
  payeeVatNo: optionalString,
  bankName: stringNonEmpty("Disbursement Bank Name"),
  bankAccountNo: optionalString,
  paymentMethod: z.enum(["BANK_TRANSFER", "CASH", "CHECK", "TELEBIRR", "CPO"]).default("BANK_TRANSFER"),
  checkOrReferenceNo: optionalString,
  projectId: optionalString,
  supplierId: optionalString,
  subContractorId: optionalString,
  purchaseOrderId: optionalString,
  equipmentPaymentCertificateId: optionalString,
  paymentCertificateId: optionalString,
  invoiceRef: optionalString,
  poNumber: optionalString,
  ipcNumber: optionalString,
  description: stringNonEmpty("Expenditure Purpose & Description"),
  category: z.enum([
    "MATERIAL_SUPPLY",
    "SUBCONTRACT_WORK",
    "EQUIPMENT_RENTAL",
    "SITE_OPERATIONS",
    "PROFESSIONAL_FEES",
    "UTILITY",
  ]).default("MATERIAL_SUPPLY"),
  grossAmount: positiveNumberCoerce("Gross payment amount"),
  applyVat: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(true)),
  hasExemptionCert: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
  retentionRate: optionalNumberCoerce("Contract retention rate %", 0).default(0),
  advanceRecovery: optionalNumberCoerce("Advance recovery amortization", 0).default(0),
  otherDeductions: optionalNumberCoerce("Operational & contra-charge deductions", 0).default(0),
  voucherDate: validDateString("Voucher date"),
  voucherDateEth: optionalString,
  preparedBy: stringNonEmpty("Preparing Officer"),
  remarks: optionalString,
});

export const UpdatePaymentVoucherSchema = z.object({
  voucherId: stringNonEmpty("Voucher ID"),
  payeeType: z.enum(["SUPPLIER", "SUBCONTRACTOR", "EQUIPMENT_LESSOR", "OTHER"]).default("SUPPLIER"),
  payeeName: stringNonEmpty("Payee Beneficiary Name"),
  payeeNameAmharic: optionalString,
  payeeTin: tinSchema,
  payeeVatNo: optionalString,
  bankName: stringNonEmpty("Disbursement Bank Name"),
  bankAccountNo: optionalString,
  paymentMethod: z.enum(["BANK_TRANSFER", "CASH", "CHECK", "TELEBIRR", "CPO"]).default("BANK_TRANSFER"),
  checkOrReferenceNo: optionalString,
  projectId: optionalString,
  description: stringNonEmpty("Expenditure Purpose & Description"),
  category: z.enum([
    "MATERIAL_SUPPLY",
    "SUBCONTRACT_WORK",
    "EQUIPMENT_RENTAL",
    "SITE_OPERATIONS",
    "PROFESSIONAL_FEES",
    "UTILITY",
  ]).default("MATERIAL_SUPPLY"),
  grossAmount: positiveNumberCoerce("Gross payment amount"),
  applyVat: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(true)),
  hasExemptionCert: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
  retentionRate: optionalNumberCoerce("Contract retention rate %", 0).default(0),
  advanceRecovery: optionalNumberCoerce("Advance recovery amortization", 0).default(0),
  otherDeductions: optionalNumberCoerce("Operational & contra-charge deductions", 0).default(0),
  voucherDate: validDateString("Voucher date"),
  remarks: optionalString,
});

export const DisbursePaymentVoucherSchema = z.object({
  voucherId: stringNonEmpty("Voucher ID"),
  disbursedBy: stringNonEmpty("Disbursing Cashier / Officer"),
  paymentMethod: z.enum(["BANK_TRANSFER", "CASH", "CHECK", "TELEBIRR", "CPO"]).default("BANK_TRANSFER"),
  checkOrReferenceNo: optionalString,
  postGeneralLedger: z.preprocess((val) => val !== false && val !== "false", z.boolean().default(true)),
});

export const AuditPaymentVoucherSchema = z.object({
  voucherId: stringNonEmpty("Voucher ID"),
  auditedBy: optionalString.default("Internal Auditor"),
  auditRemarks: optionalString,
});

export const ApprovePaymentVoucherSchema = z.object({
  voucherId: stringNonEmpty("Voucher ID"),
  approvedBy: optionalString.default("General Manager"),
});

export const MarkWithholdingRemittedSchema = z.object({
  receiptId: stringNonEmpty("Withholding Tax Receipt ID"),
  morevBatchRef: optionalString.default("MoREV-MONTHLY-DECLARATION"),
});

export const DeletePaymentVoucherSchema = z.object({
  voucherId: stringNonEmpty("Voucher ID"),
});

export const CreateThreeWayMatchVoucherSchema = z.object({
  purchaseOrderId: stringNonEmpty("Purchase Order"),
  invoiceRef: stringNonEmpty("Supplier Commercial Invoice Reference"),
  invoiceDate: optionalDateString("Invoice date"),
  voucherDateEth: optionalString.default("12/04/2016 ዓ.ም"),
  preparedBy: optionalString.default("Finance Cost Controller"),
  remarks: optionalString,
  grossAmount: optionalNumberCoerce("Gross amount override"),
});

export const CreateSubcontractorIpcVoucherSchema = z.object({
  paymentCertificateId: stringNonEmpty("Subcontractor Payment Certificate"),
  invoiceRef: optionalString,
  bankName: optionalString.default("Commercial Bank of Ethiopia"),
  bankAccountNo: optionalString,
  paymentMethod: z.enum(["BANK_TRANSFER", "CASH", "CHECK", "TELEBIRR", "CPO"]).default("BANK_TRANSFER"),
  checkOrReferenceNo: optionalString,
  voucherDateEth: optionalString.default("12/04/2016 ዓ.ም"),
  preparedBy: optionalString.default("Senior Quantity Surveyor & AP Accountant"),
  remarks: optionalString,
  autoApprove: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
});

export const CreateAccountSchema = z.object({
  accountCode: stringNonEmpty("Account Code"),
  accountName: stringNonEmpty("Account Name"),
  type: z.enum(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]).default("ASSET"),
  initialBalance: optionalNumberCoerce("Initial Balance", 0).default(0),
});

export const UpdateAccountSchema = z.object({
  id: stringNonEmpty("Account ID"),
  accountCode: stringNonEmpty("Account Code"),
  accountName: stringNonEmpty("Account Name"),
  type: z.enum(["ASSET", "LIABILITY", "EQUITY", "REVENUE", "EXPENSE"]).default("ASSET"),
});

export const PostJournalEntrySchema = z.object({
  accountId: stringNonEmpty("Account"),
  type: z.enum(["DEBIT", "CREDIT"]),
  amount: positiveNumberCoerce("Transaction amount"),
  description: stringNonEmpty("Journal description"),
  reference: optionalString,
  projectId: optionalString,
  transactionDate: optionalDateString("Transaction date"),
});

export const PostBalancedJournalSchema = z.object({
  reference: stringNonEmpty("Journal Reference / Voucher No"),
  description: stringNonEmpty("Journal Entry Purpose"),
  transactionDate: optionalDateString("Transaction Date"),
  projectId: optionalString,
  entries: z.array(z.object({
    accountId: stringNonEmpty("Account ID"),
    type: z.enum(["DEBIT", "CREDIT"]),
    amount: positiveNumberCoerce("Line Amount"),
  })).min(2, "Balanced journal entries require at least two lines."),
}).refine((data) => {
  const debits = data.entries.filter((e) => e.type === "DEBIT").reduce((s, e) => s + e.amount, 0);
  const credits = data.entries.filter((e) => e.type === "CREDIT").reduce((s, e) => s + e.amount, 0);
  return Math.abs(debits - credits) <= 0.01;
}, {
  message: "Journal is unbalanced: Total Debits must equal Total Credits.",
  path: ["entries"],
});

export const CreateBudgetAllocationSchema = z.object({
  fiscalYear: stringNonEmpty("Fiscal Year"),
  budgetType: z.enum(["PROJECT", "DEPARTMENT"]).default("PROJECT"),
  projectId: optionalString,
  department: optionalString,
  totalAmount: positiveNumberCoerce("Total Budget Ceiling"),
  allocatedAmount: optionalNumberCoerce("Allocated Budget Amount"),
  budgetCode: optionalString,
  status: z.enum(["APPROVED", "DRAFT", "REVISED", "CLOSED"]).default("APPROVED"),
}).refine((data) => {
  if (data.budgetType === "PROJECT" && !data.projectId) return false;
  if (data.budgetType === "DEPARTMENT" && !data.department) return false;
  return true;
}, {
  message: "Target project or corporate department must be specified.",
  path: ["budgetType"],
});

export const RecordBudgetExpenditureSchema = z.object({
  budgetId: stringNonEmpty("Budget ID"),
  amount: positiveNumberCoerce("Expense amount"),
  description: stringNonEmpty("Expenditure Purpose"),
});

export const ReviseBudgetAllocationSchema = z.object({
  budgetId: stringNonEmpty("Budget ID"),
  totalAmount: positiveNumberCoerce("Revised Total Ceiling"),
  allocatedAmount: optionalNumberCoerce("Revised Allocated Amount"),
  reason: stringNonEmpty("Justification Reason"),
});

export const UpdateBudgetAllocationSchema = z.object({
  budgetId: stringNonEmpty("Budget ID"),
  fiscalYear: stringNonEmpty("Fiscal Year"),
  totalAmount: positiveNumberCoerce("Total Budget Ceiling"),
  allocatedAmount: optionalNumberCoerce("Allocated Budget Amount"),
  status: z.enum(["APPROVED", "DRAFT", "REVISED", "CLOSED"]).default("APPROVED"),
  budgetType: z.enum(["PROJECT", "DEPARTMENT"]).default("PROJECT"),
  projectId: optionalString,
  department: optionalString,
});

export const TransferBudgetFundsSchema = z.object({
  sourceBudgetId: stringNonEmpty("Source Budget Allocation"),
  targetBudgetId: stringNonEmpty("Destination Budget Allocation"),
  amount: positiveNumberCoerce("Transfer Amount"),
  justification: stringNonEmpty("Transfer Justification"),
}).refine((data) => data.sourceBudgetId !== data.targetBudgetId, {
  message: "Source and destination budgets cannot be identical.",
  path: ["targetBudgetId"],
});

export const CreateBankAccountSchema = z.object({
  accountNumber: stringNonEmpty("Account Number"),
  bankName: stringNonEmpty("Bank Name"),
  branchName: stringNonEmpty("Branch Name"),
  accountType: z.enum(["OPERATING", "ESCROW", "RETENTION", "PAYROLL", "LC_MARGIN"]).default("OPERATING"),
  currency: optionalString.default("ETB"),
  glAccountCode: optionalString.default("1000"),
  currentBookBalance: optionalNumberCoerce("Current Book Balance", 0),
  currentBankBalance: optionalNumberCoerce("Current Bank Balance", 0),
  signatories: optionalString,
  projectId: optionalString,
  status: z.enum(["ACTIVE", "DORMANT", "CLOSED"]).default("ACTIVE"),
});

export const UpdateBankAccountSchema = z.object({
  id: stringNonEmpty("Bank Account ID"),
  accountNumber: stringNonEmpty("Account Number"),
  bankName: stringNonEmpty("Bank Name"),
  branchName: stringNonEmpty("Branch Name"),
  accountType: z.enum(["OPERATING", "ESCROW", "RETENTION", "PAYROLL", "LC_MARGIN"]).default("OPERATING"),
  currency: optionalString.default("ETB"),
  glAccountCode: optionalString.default("1000"),
  currentBookBalance: optionalNumberCoerce("Current Book Balance", 0),
  currentBankBalance: optionalNumberCoerce("Current Bank Balance", 0),
  signatories: optionalString,
  projectId: optionalString,
  status: z.enum(["ACTIVE", "DORMANT", "CLOSED"]).default("ACTIVE"),
});

export const CreateBankReconciliationSchema = z.object({
  bankAccountId: stringNonEmpty("Bank Account ID"),
  periodStart: validDateString("Period Start Date"),
  periodEnd: validDateString("Period End Date"),
  periodNameEth: stringNonEmpty("Ethiopian Period Name"),
  fiscalYear: optionalString.default("2017 E.C. / 2026 G.C."),
  statementEndingBalance: numberCoerce("Statement Ending Balance", 0),
  bookEndingBalance: numberCoerce("Book Ending Balance", 0),
  depositsInTransit: optionalNumberCoerce("Deposits in Transit", 0),
  outstandingChecks: optionalNumberCoerce("Outstanding Checks", 0),
  bankDirectCredits: optionalNumberCoerce("Bank Direct Credits", 0),
  bankDirectDebits: optionalNumberCoerce("Bank Direct Debits", 0),
  notes: optionalString,
  preparedBy: optionalString.default("Senior Treasury Accountant"),
  verifiedBy: optionalString.default("Internal Audit Inspector"),
  approvedBy: optionalString.default("Finance & Commercial Director"),
});

export const UpdateBankReconciliationSchema = z.object({
  id: stringNonEmpty("Reconciliation ID"),
  periodNameEth: optionalString,
  fiscalYear: optionalString,
  notes: optionalString,
  statementEndingBalance: optionalNumberCoerce("Statement Ending Balance"),
  bookEndingBalance: optionalNumberCoerce("Book Ending Balance"),
  preparedBy: optionalString,
  verifiedBy: optionalString,
  approvedBy: optionalString,
});

export const CreateReconciliationItemSchema = z.object({
  reconciliationId: stringNonEmpty("Reconciliation ID"),
  itemType: z.enum(["DEPOSIT_IN_TRANSIT", "OUTSTANDING_CHECK", "BANK_CHARGE", "DIRECT_CREDIT", "BOOK_ERROR"]),
  itemDate: optionalDateString("Item Date"),
  itemDateEth: optionalString,
  reference: stringNonEmpty("Reference / Check / CRV No"),
  payeeOrPayer: stringNonEmpty("Payee or Payer"),
  amount: positiveNumberCoerce("Item Amount"),
  notes: optionalString,
});

export const UpdateReconciliationItemSchema = z.object({
  id: stringNonEmpty("Item ID"),
  itemType: z.enum(["DEPOSIT_IN_TRANSIT", "OUTSTANDING_CHECK", "BANK_CHARGE", "DIRECT_CREDIT", "BOOK_ERROR"]),
  itemDate: optionalDateString("Item Date"),
  itemDateEth: optionalString,
  reference: stringNonEmpty("Reference / Check / CRV No"),
  payeeOrPayer: stringNonEmpty("Payee or Payer"),
  amount: positiveNumberCoerce("Item Amount"),
  status: z.enum(["OUTSTANDING", "CLEARED", "CANCELLED"]).default("OUTSTANDING"),
  notes: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: Equipment Deployment, Operations & Maintenance
// -------------------------------------------------------------

export const UpdateEquipmentSchema = z.object({
  name: stringNonEmpty("Equipment Name"),
  category: optionalString.default("Heavy Earthmoving"),
  plateNumber: optionalString,
  purchaseDate: optionalDateString("Purchase Date"),
  status: z.enum(["AVAILABLE", "DEPLOYED", "MAINTENANCE", "RETIRED", "IDLE"]).default("AVAILABLE"),
  model: optionalString,
  serialNumber: optionalString,
  engineNumber: optionalString,
  chassisNumber: optionalString,
  manufacturingYear: optionalNumberCoerce("Manufacturing Year", 1900),
  brand: optionalString,
  capacity: optionalString,
  fuelType: optionalString.default("DIESEL"),
  ownership: optionalString.default("OWNED"),
});

export const DemobilizeEquipmentSchema = z.object({
  deploymentId: stringNonEmpty("Deployment Record ID"),
  returnDate: optionalDateString("Demobilization / Return Date"),
  finalMeterReading: optionalNumberCoerce("Final hour meter / odometer reading"),
});

export const RecordCommercialRentalSchema = z.object({
  deploymentId: optionalString,
  equipmentId: optionalString,
  projectId: optionalString,
  customerName: stringNonEmpty("Client / Lessee Name"),
  customerTin: tinSchema,
  licenseNumber: optionalString,
  agreementDate: optionalDateString("Agreement Date"),
  agreementCost: optionalNumberCoerce("Total Agreement Cost"),
  hourlyRate: optionalNumberCoerce("Hourly Rental Rate"),
  dailyRate: optionalNumberCoerce("Daily Rental Rate"),
  durationDays: optionalNumberCoerce("Duration in days", 1).default(30),
  location: optionalString,
  operatorName: optionalString,
  openingSmu: optionalNumberCoerce("Opening SMU reading"),
  vatPercent: optionalNumberCoerce("VAT Rate %", 0).default(15.0),
  whtPercent: optionalNumberCoerce("WHT Rate %", 0).default(3.0),
});

export const LogEquipmentTimeSheetSchema = z.object({
  deploymentId: stringNonEmpty("Deployment ID"),
  openingSmu: optionalNumberCoerce("Opening SMU"),
  closingSmu: optionalNumberCoerce("Closing SMU"),
  totalWorkingHours: optionalNumberCoerce("Working hours"),
  idleHours: optionalNumberCoerce("Standby / idle hours", 0).default(0),
  breakdownHours: optionalNumberCoerce("Mechanical breakdown hours", 0).default(0),
  fuelSuppliedLiters: optionalNumberCoerce("Fuel supplied (liters)", 0).default(0),
  fuelBurnRate: optionalNumberCoerce("Fuel burn rate (L/hr)", 0),
  totalTrips: optionalNumberCoerce("Total haul trips", 0),
  totalKm: optionalNumberCoerce("Total km covered", 0),
}).refine((data) => {
  if (data.openingSmu != null && data.closingSmu != null) {
    return data.closingSmu >= data.openingSmu;
  }
  return true;
}, {
  message: "Closing SMU meter cannot be less than Opening SMU.",
  path: ["closingSmu"],
});

export const LogEquipmentDailyShiftSchema = z.object({
  equipmentId: stringNonEmpty("Equipment Asset"),
  deploymentId: optionalString,
  projectId: optionalString,
  logDate: optionalDateString("Shift Date"),
  shiftType: z.enum(["DAY", "NIGHT", "SPECIAL"]).default("DAY"),
  workingStation: optionalString,
  operatorName: stringNonEmpty("Machinery Operator Name"),
  operatorId: optionalString,
  activityDesc: stringNonEmpty("Operational Activity Description"),
  openingSmu: numberCoerce("Opening SMU reading", 0),
  closingSmu: numberCoerce("Closing SMU reading", 0),
  workingHours: optionalNumberCoerce("Working hours"),
  idleHours: optionalNumberCoerce("Idle hours", 0).default(0),
  idleReason: optionalString,
  breakdownHours: optionalNumberCoerce("Breakdown hours", 0).default(0),
  breakdownReason: optionalString,
  fuelCouponNo: optionalString,
  fuelLiters: optionalNumberCoerce("Fuel liters supplied", 0).default(0),
  dispenserRef: optionalString,
  tripsCount: optionalNumberCoerce("Trips count", 0).default(0),
  hauledDistanceKm: optionalNumberCoerce("Hauled distance (km)", 0),
  verifiedBy: optionalString,
  approvedBy: optionalString,
  remarks: optionalString,
}).refine((data) => data.closingSmu >= data.openingSmu, {
  message: "Closing SMU hour meter cannot be less than Opening SMU.",
  path: ["closingSmu"],
});

export const CompleteJobCardSchema = z.object({
  jobCardId: stringNonEmpty("Job Card ID"),
});

// -------------------------------------------------------------
// Domain Schemas: Materials Catalog & Requests
// -------------------------------------------------------------

export const CreateMaterialItemSchema = z.object({
  code: stringNonEmpty("Material Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Material Name"),
  category: optionalString.default("Construction"),
  uom: optionalString.default("Piece"),
  unitCost: optionalNumberCoerce("Unit Cost (ETB)", 0).default(0),
  storeId: optionalString,
  initialQuantity: optionalNumberCoerce("Initial Quantity", 0).default(0),
  reorderLevel: optionalNumberCoerce("Reorder Threshold", 0).default(0),
});

export const UpdateMaterialItemSchema = z.object({
  id: stringNonEmpty("Material ID"),
  code: stringNonEmpty("Material Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Material Name"),
  category: optionalString.default("Construction"),
  uom: optionalString.default("Piece"),
  unitCost: optionalNumberCoerce("Unit Cost (ETB)", 0).default(0),
});

export const DeleteMaterialItemSchema = z.object({
  id: stringNonEmpty("Material ID"),
});

export const SubmitMaterialRequestSchema = z.object({
  projectId: optionalString,
  requestType: z.enum(["GENERAL", "MR_EQ", "URGENT", "TRANSFER"]).default("GENERAL"),
  chassisNo: optionalString,
  modelNo: optionalString,
  plateNumber: optionalString,
  currentSmu: optionalNumberCoerce("Current SMU Reading"),
  purposeDescription: optionalString,
  items: z.preprocess((val) => {
    if (typeof val === "string") {
      try {
        return JSON.parse(val);
      } catch {
        return val;
      }
    }
    return val;
  }, z.array(z.object({
    materialId: stringNonEmpty("Material ID"),
    quantity: positiveNumberCoerce("Requisition Quantity"),
  })).min(1, "At least one material item is required.")),
});

export const UpdateMaterialRequestSchema = z.object({
  id: stringNonEmpty("Request ID"),
  projectId: optionalString,
  requestType: z.enum(["GENERAL", "MR_EQ", "URGENT", "TRANSFER"]).default("GENERAL"),
  chassisNo: optionalString,
  modelNo: optionalString,
  plateNumber: optionalString,
  currentSmu: optionalNumberCoerce("Current SMU Reading"),
  purposeDescription: optionalString,
  status: optionalString.default("PENDING_PM"),
});

// -------------------------------------------------------------
// Domain Schemas: Procurement & Vendors
// -------------------------------------------------------------

export const CreatePurchaseOrderSchema = z.object({
  supplierId: stringNonEmpty("Supplier / Vendor"),
  projectId: optionalString,
  orderDate: validDateString("Order Date"),
  poNumber: optionalString,
  status: z.enum(["DRAFT", "PENDING_APPROVAL", "APPROVED", "ISSUED", "COMPLETED", "CANCELLED"]).default("DRAFT"),
  quotationId: optionalString,
  prId: optionalString,
  taxConfigId: optionalString,
  deliveryTerms: optionalString,
  deliveryDueDate: optionalDateString("Delivery Due Date"),
  itemsJson: stringNonEmpty("Material Line Items JSON"),
});

export const UpdatePOStatusSchema = z.object({
  poId: stringNonEmpty("Purchase Order ID"),
  status: z.enum(["DRAFT", "PENDING_APPROVAL", "APPROVED", "ISSUED", "COMPLETED", "CANCELLED"]),
});

export const UpdatePurchaseOrderSchema = z.object({
  poId: stringNonEmpty("Purchase Order ID"),
  supplierId: optionalString,
  projectId: optionalString,
  orderDate: optionalDateString("Order Date"),
  deliveryTerms: optionalString,
  deliveryDueDate: optionalDateString("Delivery Due Date"),
  taxConfigId: optionalString,
  status: z.enum(["DRAFT", "PENDING_APPROVAL", "APPROVED", "ISSUED", "COMPLETED", "CANCELLED"]).optional(),
  itemsJson: optionalString,
});

export const RegisterVendorSchema = z.object({
  name: stringNonEmpty("Vendor Commercial Name"),
  contactPerson: optionalString,
  phone: optionalString,
  email: optionalString,
  tinNumber: tinSchema,
  address: optionalString,
  supplierCode: optionalString,
  category: optionalString.default("GENERAL_SUPPLIES"),
  prequalificationTier: z.enum(["STRATEGIC_PARTNER", "PREFERRED", "APPROVED", "PROVISIONAL", "UNDER_REVIEW", "BLACKLISTED"]).default("APPROVED"),
  taxClearanceExpiry: optionalDateString("Tax Clearance Expiry"),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "BLACKLISTED"]).default("ACTIVE"),
});

export const UpdateVendorSchema = z.object({
  vendorId: stringNonEmpty("Vendor ID"),
  name: stringNonEmpty("Vendor Commercial Name"),
  contactPerson: optionalString,
  phone: optionalString,
  email: optionalString,
  tinNumber: tinSchema,
  address: optionalString,
  category: optionalString.default("GENERAL_SUPPLIES"),
  prequalificationTier: z.enum(["STRATEGIC_PARTNER", "PREFERRED", "APPROVED", "PROVISIONAL", "UNDER_REVIEW", "BLACKLISTED"]).default("APPROVED"),
  taxClearanceExpiry: optionalDateString("Tax Clearance Expiry"),
  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "BLACKLISTED"]).default("ACTIVE"),
});

// -------------------------------------------------------------
// Domain Schemas: Projects & Engineering Contracts
// -------------------------------------------------------------

export const CreateProjectSchema = z.object({
  code: stringNonEmpty("Project Code"),
  name: stringNonEmpty("Project Name"),
  description: optionalString,
  location: optionalString,
  status: z.enum(["PLANNING", "ACTIVE", "SUSPENDED", "COMPLETED", "CLOSING"]).default("PLANNING"),
  budget: optionalNumberCoerce("Project Budget (ETB)"),
  startDate: optionalDateString("Project Start Date"),
  endDate: optionalDateString("Project Completion Date"),
  managerId: optionalString,
}).refine((data) => {
  if (data.startDate && data.endDate) {
    return new Date(data.startDate) <= new Date(data.endDate);
  }
  return true;
}, {
  message: "Project start date cannot be later than completion date.",
  path: ["endDate"],
});

export const UpdateProjectSchema = z.object({
  name: stringNonEmpty("Project Name"),
  description: optionalString,
  location: optionalString,
  status: z.enum(["PLANNING", "ACTIVE", "SUSPENDED", "COMPLETED", "CLOSING"]).default("PLANNING"),
  budget: optionalNumberCoerce("Project Budget (ETB)"),
  startDate: optionalDateString("Project Start Date"),
  endDate: optionalDateString("Project Completion Date"),
  managerId: optionalString,
});

export const CreateContractSchema = z.object({
  contractNo: optionalString,
  title: stringNonEmpty("Contract Title"),
  clientName: stringNonEmpty("Client / Employer Commercial Name"),
  contractType: z.enum(["PRIME_CONTRACT", "SUBCONTRACT", "CONSULTANCY", "FRAMEWORK"]).default("PRIME_CONTRACT"),
  projectId: optionalString,
  contractValue: positiveNumberCoerce("Contract Value (ETB)"),
  signingDate: optionalDateString("Signing Date"),
  startDate: optionalDateString("Commencement Date"),
  completionDate: optionalDateString("Completion Date"),
  clientTin: tinSchema,
  clientContact: optionalString,
  consultantName: optionalString,
  advancePayment: optionalNumberCoerce("Advance Payment Pool", 0),
  advancePaymentCpo: optionalString,
  retentionPercent: optionalNumberCoerce("Retention Percentage %", 0).default(5.0),
  performanceBondNo: optionalString,
  performanceBondExpiry: optionalDateString("Performance Bond Expiry"),
  scopeDescription: optionalString,
  status: z.enum(["ACTIVE", "PENDING_SIGNING", "ON_HOLD", "COMPLETED", "TERMINATED"]).default("ACTIVE"),
});

export const UpdateContractSchema = z.object({
  contractId: stringNonEmpty("Contract ID"),
  title: stringNonEmpty("Contract Title"),
  clientName: stringNonEmpty("Client / Employer Commercial Name"),
  contractType: z.enum(["PRIME_CONTRACT", "SUBCONTRACT", "CONSULTANCY", "FRAMEWORK"]).default("PRIME_CONTRACT"),
  projectId: optionalString,
  contractValue: optionalNumberCoerce("Contract Value"),
  signingDate: optionalDateString("Signing Date"),
  startDate: optionalDateString("Commencement Date"),
  completionDate: optionalDateString("Completion Date"),
  clientTin: tinSchema,
  clientContact: optionalString,
  consultantName: optionalString,
  advancePayment: optionalNumberCoerce("Advance Payment Pool"),
  advancePaymentCpo: optionalString,
  retentionPercent: optionalNumberCoerce("Retention Percentage %"),
  performanceBondNo: optionalString,
  scopeDescription: optionalString,
  status: z.enum(["ACTIVE", "PENDING_SIGNING", "ON_HOLD", "COMPLETED", "TERMINATED"]).default("ACTIVE"),
});

export const RecordVariationOrderSchema = z.object({
  contractId: stringNonEmpty("Contract ID"),
  voNumber: optionalString,
  title: optionalString,
  description: stringNonEmpty("Variation Scope & Description"),
  amount: numberCoerce("Cost Impact / Amount (ETB)"),
  eotDays: optionalNumberCoerce("Time Extension (days)", 0).default(0),
  approvalDate: optionalDateString("Approval Date"),
  approvedBy: optionalString.default("Supervising Engineer"),
  status: z.enum(["APPROVED", "PENDING", "REJECTED"]).default("APPROVED"),
  justification: optionalString,
});

export const CreateBankGuaranteeSchema = z.object({
  contractId: stringNonEmpty("Associated Contract"),
  guaranteeNo: stringNonEmpty("Guarantee Reference / CPO No"),
  guaranteeType: z.string().default("ADVANCE_PAYMENT"),
  issuingBank: stringNonEmpty("Issuing Financial Institution / Bank"),
  bankBranch: optionalString,
  beneficiary: stringNonEmpty("Beneficiary Name"),
  amount: positiveNumberCoerce("Guarantee Amount"),
  issueDate: optionalDateString("Issue Date"),
  effectiveDate: optionalDateString("Effective Date"),
  expiryDate: validDateString("Expiry Date"),
  claimPeriodDays: optionalNumberCoerce("Claim Grace Period Days", 0).default(28),
  cpoNumber: optionalString,
  collateralRef: optionalString,
  remarks: optionalString,
}).refine((data) => {
  if (data.issueDate && data.expiryDate) {
    return new Date(data.issueDate) <= new Date(data.expiryDate);
  }
  return true;
}, {
  message: "Guarantee issue date cannot be after expiry date.",
  path: ["expiryDate"],
});

export const AmortizeBankGuaranteeSchema = z.object({
  id: stringNonEmpty("Bank Guarantee ID"),
  recoveryAmount: positiveNumberCoerce("Recovery Amount"),
  ipcReference: optionalString.default("Interim Certificate"),
  deductionNotes: optionalString,
});

export const ExtendBankGuaranteeSchema = z.object({
  id: stringNonEmpty("Bank Guarantee ID"),
  newExpiryDate: validDateString("New Expiry Date"),
  riderReference: optionalString.default("Bank Extension Rider"),
  reason: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: Fixed Assets & Fleet Management
// -------------------------------------------------------------

export const CreateFixedAssetSchema = z.object({
  assetCode: stringNonEmpty("Asset Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Fixed Asset Name"),
  category: stringNonEmpty("Asset Class / Category"),
  subCategory: optionalString,
  purchaseValue: positiveNumberCoerce("Purchase Acquisition Cost"),
  salvageValue: optionalNumberCoerce("Residual / Salvage Value", 0).default(0),
  usefulLifeYears: optionalNumberCoerce("Useful life in years", 1),
  purchaseDate: validDateString("Acquisition Date"),
  serviceStart: optionalDateString("Service Commissioning Date"),
  depreciationRate: numberCoerce("Annual Depreciation Rate %", 0),
  location: optionalString,
  custodian: optionalString,
  ownershipType: optionalString.default("TNT"),
  serialNumber: optionalString,
  modelNumber: optionalString,
  department: optionalString,
  paymentMethod: optionalString.default("BANK_TRANSFER"),
  vendorSupplier: optionalString,
  referenceNo: optionalString,
  postGlJournal: z.preprocess((val) => val === "true" || val === true || val === "on" || val === 1, z.boolean()).optional().default(true),
});

export const UpdateAssetStatusSchema = z.object({
  assetId: stringNonEmpty("Asset ID"),
  status: z.enum(["IN_USE", "UNDER_MAINTENANCE", "DISPOSED", "RETIRED", "IDLE", "MAINTENANCE", "SOLD"]),
  location: optionalString,
  custodian: optionalString,
});

export const UpdateFixedAssetSchema = z.object({
  assetId: stringNonEmpty("Asset ID"),
  name: stringNonEmpty("Fixed Asset Name"),
  category: stringNonEmpty("Asset Class / Category"),
  subCategory: optionalString,
  purchaseValue: positiveNumberCoerce("Purchase Acquisition Cost"),
  salvageValue: optionalNumberCoerce("Residual / Salvage Value", 0).default(0),
  usefulLifeYears: optionalNumberCoerce("Useful life in years", 1),
  purchaseDate: validDateString("Acquisition Date"),
  serviceStart: optionalDateString("Service Commissioning Date"),
  depreciationRate: numberCoerce("Annual Depreciation Rate %", 0),
  location: optionalString,
  custodian: optionalString,
  ownershipType: optionalString.default("TNT"),
  status: z.enum(["IN_USE", "UNDER_MAINTENANCE", "DISPOSED", "RETIRED", "IDLE", "MAINTENANCE", "SOLD"]).optional(),
  serialNumber: optionalString,
  modelNumber: optionalString,
  department: optionalString,
});

export const TransferFixedAssetSchema = z.object({
  assetId: stringNonEmpty("Asset ID"),
  toProject: optionalString,
  toDepartment: optionalString,
  toLocation: optionalString,
  toCustodian: stringNonEmpty("New Custodian Name"),
  transferDate: validDateString("Transfer Date"),
  transferReason: optionalString,
  authorizedBy: stringNonEmpty("Authorizing Official"),
  handoverNotes: optionalString,
});

export const RecordFixedAssetMaintenanceSchema = z.object({
  assetId: stringNonEmpty("Asset ID"),
  serviceType: z.enum(["ROUTINE_SERVICE", "PREVENTIVE", "MAJOR_OVERHAUL", "BREAKDOWN_REPAIR", "CALIBRATION", "INSPECTION"]),
  serviceDate: validDateString("Service Date"),
  cost: optionalNumberCoerce("Service Cost (ETB)", 0).default(0),
  provider: stringNonEmpty("Service Provider / Workshop"),
  meterReading: optionalString,
  nextServiceDue: optionalDateString("Next Service Due Date"),
  performedBy: optionalString,
  workOrderRef: optionalString,
  description: stringNonEmpty("Maintenance Description"),
  partsReplaced: optionalString,
});

export const CreateNonInventoryPaymentSchema = z.object({
  category: z.enum([
    "WORK_ADVANCE",
    "TRANSPORTATION",
    "FUEL_LUBRICANT",
    "TRAVEL_ACCOMMODATION",
    "PER_DIEM",
    "OFFICE_ADMIN",
    "UTILITY",
    "MAINTENANCE_REPAIR",
    "OTHER_OPERATIONAL",
  ]),
  title: stringNonEmpty("Payment Title / Purpose"),
  description: stringNonEmpty("Detailed Explanation"),
  payeeType: z.enum(["EMPLOYEE", "SERVICE_PROVIDER", "UTILITY_CORP", "OTHER"]).default("EMPLOYEE"),
  payeeName: stringNonEmpty("Payee / Beneficiary Name"),
  payeePhone: optionalString,
  payeeDepartment: optionalString,
  projectId: optionalString,
  department: optionalString,
  amount: positiveNumberCoerce("Requested Amount (ETB)"),
  vatAmount: optionalNumberCoerce("VAT Amount (ETB)", 0).default(0),
  whtAmount: optionalNumberCoerce("Withholding Tax Amount (ETB)", 0).default(0),
  netPayable: positiveNumberCoerce("Net Payable Amount (ETB)"),
  paymentMethod: z.enum(["CHEQUE", "CASH", "BANK_TRANSFER"]).default("BANK_TRANSFER"),
  bankName: optionalString,
  bankAccountNo: optionalString,
  chequeNo: optionalString,
  chequeDate: optionalDateString("Cheque Date"),
  referenceNo: optionalString,
  isWorkAdvance: z.preprocess((val) => val === "true" || val === true || val === "1" || val === 1, z.boolean()).default(false),
  settlementDueDate: optionalDateString("Settlement Due Date"),
});

export const CreateWorkAdvanceSettlementSchema = z.object({
  paymentId: stringNonEmpty("Work Advance Payment ID"),
  settlementDate: validDateString("Settlement Date"),
  spentAmount: positiveNumberCoerce("Total Spent Amount (ETB)"),
  returnedAmount: optionalNumberCoerce("Returned Unused Cash (ETB)", 0).default(0),
  receiptNumbers: optionalString,
  expenseDetails: stringNonEmpty("Expense Breakdown & Notes"),
  verifiedBy: stringNonEmpty("Verifying Finance Officer"),
});

export const LogFuelTransactionSchema = z.object({
  vehicleId: stringNonEmpty("Vehicle"),
  driverId: stringNonEmpty("Driver"),
  provider: optionalString.default("National Oil Ethiopia (NOC)"),
  voucherNumber: optionalString.default("NOC-VOUCHER"),
  liters: positiveNumberCoerce("Fuel volume (liters)"),
  pricePerLiter: optionalNumberCoerce("Price per liter (ETB)", 0).default(105.5),
  odometer: optionalNumberCoerce("Current Odometer (km)", 0),
  fuelType: z.enum(["DIESEL_AGO", "PETROL_MGR", "HEAVY_FUEL_OIL", "LUBRICANT"]).default("DIESEL_AGO"),
});

export const UpdateDriverStatusSchema = z.object({
  driverId: stringNonEmpty("Driver ID"),
  status: z.enum(["ACTIVE", "ON_LEAVE", "SUSPENDED", "TERMINATED"]),
});

// -------------------------------------------------------------
// Domain Schemas: HR & Payroll
// -------------------------------------------------------------

export const GenerateMonthlyPayrollSchema = z.object({
  month: numberCoerce("Payroll Month (1-13)", 1).refine(
    (m) => m >= 1 && m <= 13,
    "Month must be between 1 and 13 (Meskerem to Pagume / Jan to Dec & 13th-Month)."
  ),
  year: numberCoerce("Payroll Year", 2000),
  location: z.string().optional(),
  department: z.string().optional(),
  projectId: z.string().optional(),
});

// -------------------------------------------------------------
// Domain Schemas: Bids & Proposals
// -------------------------------------------------------------

export const CreateBidProposalSchema = z.object({
  projectName: stringNonEmpty("Project title"),
  clientName: stringNonEmpty("Client organization"),
  submissionDate: validDateString("Submission date"),
  boqAmount: optionalNumberCoerce("BOQ amount (ETB)", 0),
  bidCode: optionalString,
  status: z.enum(["PREPARATION", "SUBMITTED", "UNDER_EVALUATION", "AWARDED", "LOST", "CANCELLED"]).default("PREPARATION"),
  bankGuarantee: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
  technicalPass: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
  siteVisitDone: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
});

export const UpdateBidProposalSchema = z.object({
  bidId: stringNonEmpty("Bid ID"),
  projectName: stringNonEmpty("Project title"),
  clientName: stringNonEmpty("Client organization"),
  submissionDate: validDateString("Submission date"),
  boqAmount: optionalNumberCoerce("BOQ amount (ETB)", 0),
  status: z.enum(["PREPARATION", "SUBMITTED", "UNDER_EVALUATION", "AWARDED", "LOST", "CANCELLED"]).default("PREPARATION"),
  bankGuarantee: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
  technicalPass: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
  siteVisitDone: z.preprocess((val) => val === true || val === "true" || val === "on", z.boolean().default(false)),
});

// -------------------------------------------------------------
// Domain Schemas: Fleet Operations & Dispatch
// -------------------------------------------------------------

export const CreateDispatchRequestSchema = z.object({
  vehicleId: stringNonEmpty("Vehicle"),
  driverId: stringNonEmpty("Driver"),
  projectId: optionalString,
  destination: stringNonEmpty("Destination"),
  purpose: stringNonEmpty("Mission / Purpose"),
  departureTime: optionalDateString("Departure time"),
});

export const CompleteTripSchema = z.object({
  tripId: stringNonEmpty("Trip ID"),
  mileage: optionalNumberCoerce("Closing mileage / odometer", 0),
  fuelConsumed: optionalNumberCoerce("Fuel consumed (liters)", 0),
  arrivalTime: optionalDateString("Arrival time"),
});

export const UpdateDispatchRequestSchema = z.object({
  tripId: stringNonEmpty("Trip ID"),
  vehicleId: stringNonEmpty("Vehicle"),
  driverId: stringNonEmpty("Driver"),
  projectId: optionalString,
  destination: stringNonEmpty("Destination"),
  purpose: stringNonEmpty("Mission / Purpose"),
  departureTime: optionalDateString("Departure time"),
  arrivalTime: optionalDateString("Arrival time"),
  mileage: optionalNumberCoerce("Mileage / odometer", 0),
  fuelConsumed: optionalNumberCoerce("Fuel consumed (liters)", 0),
});

export const RegisterVehicleSchema = z.object({
  plateNumber: stringNonEmpty("Plate Number").transform((v) => v.toUpperCase()),
  make: stringNonEmpty("Vehicle Make / Manufacturer"),
  model: stringNonEmpty("Vehicle Model"),
  year: numberCoerce("Manufacturing Year", 1950),
});

export const UpdateVehicleSchema = z.object({
  vehicleId: stringNonEmpty("Vehicle ID"),
  plateNumber: stringNonEmpty("Plate Number").transform((v) => v.toUpperCase()),
  make: stringNonEmpty("Vehicle Make / Manufacturer"),
  model: stringNonEmpty("Vehicle Model"),
  year: numberCoerce("Manufacturing Year", 1950),
  status: z.enum(["AVAILABLE", "ON_TRIP", "MAINTENANCE", "RETIRED"]).default("AVAILABLE"),
});

export const RegisterDriverSchema = z.object({
  firstName: stringNonEmpty("Driver First Name"),
  lastName: stringNonEmpty("Driver Last Name"),
  licenseNumber: stringNonEmpty("Driving License Number").transform((v) => v.toUpperCase()),
});

export const UpdateDriverSchema = z.object({
  driverId: stringNonEmpty("Driver ID"),
  firstName: stringNonEmpty("Driver First Name"),
  lastName: stringNonEmpty("Driver Last Name"),
  licenseNumber: stringNonEmpty("Driving License Number").transform((v) => v.toUpperCase()),
  status: z.enum(["ACTIVE", "ON_LEAVE", "SUSPENDED", "TERMINATED"]).default("ACTIVE"),
});

// -------------------------------------------------------------
// Domain Schemas: HR Directory & Master Data
// -------------------------------------------------------------

export const CreateEmployeeSchema = z.object({
  employeeCode: stringNonEmpty("Employee Code"),
  firstName: stringNonEmpty("First Name"),
  lastName: stringNonEmpty("Last Name"),
  nameAmharic: optionalString,
  division: optionalString,
  department: stringNonEmpty("Department"),
  departmentAmharic: optionalString,
  position: stringNonEmpty("Job Position"),
  positionAmharic: optionalString,
  basicSalary: numberCoerce("Basic Salary (ETB)", 0).default(0),
  hireDate: optionalDateString("Hire Date"),
  dateOfBirth: optionalDateString("Date of Birth"),
  maritalStatus: optionalString,
  employmentType: z.enum(["PERMANENT", "CONTRACT", "TEMPORARY", "DAILY_LABORER"]).default("PERMANENT"),
  gender: optionalString,
  grade: optionalString,
  scale: optionalString,
  tinNumber: tinSchema,
  pensionId: optionalString,
  isPensionExempt: z.coerce.boolean().optional().default(false),
  pensionExemptReason: optionalString,
  hasOtherCompanyPension: z.coerce.boolean().optional().default(false),
  employeePensionRate: optionalNumberCoerce("Employee Pension Rate (%)", 0).default(7),
  employerPensionRate: optionalNumberCoerce("Company Pension Rate (%)", 0).default(11),
  retirementAge: z.coerce.number().int().min(50).max(75).optional().default(60),
  bankAccount: optionalString,
  educationLevel: optionalString,
  fieldOfStudy: optionalString,
  emergencyContact: optionalString,
});

export const UpdateEmployeeSchema = z.object({
  firstName: stringNonEmpty("First Name"),
  lastName: stringNonEmpty("Last Name"),
  nameAmharic: optionalString,
  division: optionalString,
  department: stringNonEmpty("Department"),
  departmentAmharic: optionalString,
  position: stringNonEmpty("Job Position"),
  positionAmharic: optionalString,
  basicSalary: numberCoerce("Basic Salary (ETB)", 0).default(0),
  hireDate: optionalDateString("Hire Date"),
  dateOfBirth: optionalDateString("Date of Birth"),
  maritalStatus: optionalString,
  employmentType: z.enum(["PERMANENT", "CONTRACT", "TEMPORARY", "DAILY_LABORER", "APPRENTICE"]).default("PERMANENT"),
  gender: optionalString,
  grade: optionalString,
  scale: optionalString,
  tinNumber: tinSchema,
  pensionId: optionalString,
  isPensionExempt: z.coerce.boolean().optional().default(false),
  pensionExemptReason: optionalString,
  hasOtherCompanyPension: z.coerce.boolean().optional().default(false),
  employeePensionRate: optionalNumberCoerce("Employee Pension Rate (%)", 0).default(7),
  employerPensionRate: optionalNumberCoerce("Company Pension Rate (%)", 0).default(11),
  retirementAge: z.coerce.number().int().min(50).max(75).optional().default(60),
  bankAccount: optionalString,
  educationLevel: optionalString,
  fieldOfStudy: optionalString,
  emergencyContact: optionalString,
  status: z.enum(["ACTIVE", "ON_LEAVE", "SUSPENDED", "TERMINATED", "TRANSFERRED"]).optional(),
});

export const CreateUserSchema = z.object({
  username: stringNonEmpty("Username").min(3, "Username must be at least 3 characters."),
  password: stringNonEmpty("Password").min(6, "Password must be at least 6 characters."),
  firstName: stringNonEmpty("First Name"),
  lastName: stringNonEmpty("Last Name"),
  roleId: stringNonEmpty("Role"),
  email: optionalString.refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
    message: "Invalid email address format.",
  }),
});

export const CreateDepartmentSchema = z.object({
  code: stringNonEmpty("Department Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Department Name"),
  nameAmharic: optionalString,
  division: optionalString,
  headOfDepartment: optionalString,
  costCenterCode: optionalString,
  description: optionalString,
});

export const CreateJobPositionSchema = z.object({
  code: stringNonEmpty("Position Code").transform((v) => v.toUpperCase()),
  title: stringNonEmpty("Position Title"),
  titleAmharic: optionalString,
  departmentId: optionalString,
  gradeLevel: optionalString,
  minSalary: optionalNumberCoerce("Minimum salary", 0),
  maxSalary: optionalNumberCoerce("Maximum salary", 0),
  educationRequirement: optionalString,
  experienceYears: numberCoerce("Experience years", 0).default(0),
  jobType: z.enum(["FULL_TIME", "PART_TIME", "CONTRACT"]).default("FULL_TIME"),
  description: optionalString,
});

export const CreateSalaryGradeSchema = z.object({
  code: stringNonEmpty("Grade Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Grade Name"),
  minBasicSalary: numberCoerce("Minimum basic salary", 0),
  midBasicSalary: numberCoerce("Mid basic salary", 0),
  maxBasicSalary: numberCoerce("Maximum basic salary", 0),
  transportAllowance: numberCoerce("Transport allowance", 0).default(2200),
  responsibilityAllowance: numberCoerce("Responsibility allowance", 0).default(0),
  description: optionalString,
});

export const CreateWorkLocationSchema = z.object({
  code: stringNonEmpty("Location Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Location Name"),
  nameAmharic: optionalString,
  region: optionalString,
  locationType: z.enum(["HEAD_OFFICE", "PROJECT_SITE", "BRANCH_OFFICE", "WORKSHOP", "STORE"]).default("PROJECT_SITE"),
  siteAllowancePercent: numberCoerce("Site Allowance %", 0).default(0),
  address: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: HR Recruitment
// -------------------------------------------------------------

export const CreateJobPostingSchema = z.object({
  title: stringNonEmpty("Job Title"),
  department: stringNonEmpty("Department"),
  location: stringNonEmpty("Job Location"),
  description: stringNonEmpty("Job Description"),
  requirements: stringNonEmpty("Job Requirements / Qualifications"),
  closingDate: optionalDateString("Closing Date"),
  status: z.enum(["OPEN", "CLOSED", "DRAFT", "ARCHIVED"]).default("OPEN"),
});

export const CreateApplicantSchema = z.object({
  jobPostingId: stringNonEmpty("Target Job Requisition"),
  firstName: stringNonEmpty("Candidate First Name"),
  lastName: stringNonEmpty("Candidate Last Name"),
  email: stringNonEmpty("Email Address").refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), {
    message: "Invalid candidate email address.",
  }),
  phone: optionalString,
  resumeUrl: optionalString,
  status: z.enum(["NEW", "SHORTLISTED", "INTERVIEW", "OFFERED", "HIRED", "REJECTED"]).default("NEW"),
});

export const UpdateJobPostingSchema = z.object({
  id: stringNonEmpty("Job Posting ID"),
  title: stringNonEmpty("Job Title"),
  department: stringNonEmpty("Department"),
  location: stringNonEmpty("Job Location"),
  description: stringNonEmpty("Job Description"),
  requirements: stringNonEmpty("Job Requirements / Qualifications"),
  closingDate: optionalDateString("Closing Date"),
  status: z.enum(["OPEN", "CLOSED", "DRAFT", "ARCHIVED"]).default("OPEN"),
});

export const HireAndOnboardApplicantSchema = z.object({
  applicantId: stringNonEmpty("Applicant ID"),
  employeeCode: stringNonEmpty("Employee Code"),
  firstName: stringNonEmpty("Candidate First Name"),
  lastName: stringNonEmpty("Candidate Last Name"),
  division: optionalString,
  department: stringNonEmpty("Department"),
  position: stringNonEmpty("Job Position"),
  basicSalary: numberCoerce("Basic Salary (ETB)", 0).default(0),
  employmentType: z.enum(["PERMANENT", "CONTRACT", "TEMPORARY", "DAILY_LABORER"]).default("PERMANENT"),
  hireDate: optionalDateString("Hire Date"),
  gender: optionalString.default("MALE"),
  grade: optionalString,
  scale: optionalString,
  tinNumber: tinSchema,
  pensionId: optionalString,
  bankAccount: optionalString,
  educationLevel: optionalString,
  fieldOfStudy: optionalString,
  emergencyContact: optionalString,
});


// -------------------------------------------------------------
// Domain Schemas: HR Payroll & Compensation
// -------------------------------------------------------------

export const UpdatePayrollRecordSchema = z.object({
  id: stringNonEmpty("Payroll Record ID"),
  basicSalary: positiveNumberCoerce("Basic Salary (ETB)"),
  allowances: numberCoerce("Allowances (ETB)", 0),
  transportAllowance: optionalNumberCoerce("Transport Allowance (ETB)", 0),
  otherAllowances: optionalNumberCoerce("Professional / Other Allowances (ETB)", 0),
  perDiemAllowance: optionalNumberCoerce("Per Diem (ETB)", 0).default(0),
  perDiemDays: z.coerce.number().int().min(0).max(31).optional().default(0),
  perDiemDailyRate: optionalNumberCoerce("Per Diem Daily Rate (ETB)", 0).default(0),
  perDiemControlMode: z.string().trim().optional().default("ETHIOPIAN_FULL_EXEMPT"),
  distanceKm: optionalNumberCoerce("Distance (km)", 0).default(30),
  accommodationProvided: z.coerce.boolean().optional().default(false),
  // POEPA Pension Controlling (Age >= 60 auto-exempt, Under-60 opt-out, separate configurable rates)
  isPensionExempt: z.coerce.boolean().optional().default(false),
  pensionExemptReason: z.string().trim().optional().nullable(),
  hasOtherCompanyPension: z.coerce.boolean().optional().default(false),
  salarySheetPensionZero: z.coerce.boolean().optional().default(false),
  forcePensionZero: z.coerce.boolean().optional().default(false),
  employeePensionRate: optionalNumberCoerce("Employee Pension Rate (%)", 0).optional(),
  employerPensionRate: optionalNumberCoerce("Company Pension Rate (%)", 0).optional(),
  syncEmployeeRates: z.coerce.boolean().optional().default(false),
});

export const UpdatePayrollStatusSchema = z.object({
  id: stringNonEmpty("Payroll Record ID"),
  status: z.enum(["DRAFT", "CHECKED", "VERIFIED", "APPROVED", "PAID"]),
});

export const BatchUpdatePayrollStatusSchema = z.object({
  month: z.coerce.number().int().min(1).max(13),
  year: z.coerce.number().int().min(1900).max(2100),
  status: z.enum(["DRAFT", "CHECKED", "VERIFIED", "APPROVED", "PAID"]),
  postGeneralLedger: z.coerce.boolean().optional().default(false),
});

// -------------------------------------------------------------
// Domain Schemas: HR Statutory Leave & Attendance
// -------------------------------------------------------------

export const SubmitLeaveRequestSchema = z.object({
  employeeId: stringNonEmpty("Employee"),
  leaveType: z.string().trim().default("ANNUAL"),
  startDate: stringNonEmpty("Leave Start Date"),
  endDate: stringNonEmpty("Leave End Date"),
  reason: optionalString,
  medicalCertNo: optionalString,
  hospitalName: optionalString,
}).refine(
  (data) => {
    const s = new Date(data.startDate);
    const e = new Date(data.endDate);
    return !isNaN(s.getTime()) && !isNaN(e.getTime()) && e >= s;
  },
  {
    message: "End date must be a valid date and cannot precede start date.",
    path: ["endDate"],
  }
);

export const ReviewLeaveRequestSchema = z.object({
  id: stringNonEmpty("Leave Request ID"),
  status: z.enum(["APPROVED", "REJECTED"]),
  remarks: optionalString,
  reviewerName: optionalString.default("HR Manager"),
});

export const UpdateLeaveRequestSchema = z.object({
  id: stringNonEmpty("Leave Request ID"),
  leaveType: z.string().trim().default("ANNUAL"),
  startDate: stringNonEmpty("Leave Start Date"),
  endDate: stringNonEmpty("Leave End Date"),
  reason: optionalString,
  medicalCertNo: optionalString,
  hospitalName: optionalString,
}).refine(
  (data) => {
    const s = new Date(data.startDate);
    const e = new Date(data.endDate);
    return !isNaN(s.getTime()) && !isNaN(e.getTime()) && e >= s;
  },
  {
    message: "End date must be a valid date and cannot precede start date.",
    path: ["endDate"],
  }
);

export const SuspendAnnualLeaveSchema = z.object({
  leaveId: stringNonEmpty("Leave Request ID"),
  hospitalizationStartDateStr: stringNonEmpty("Hospitalization Start Date"),
  hospitalizationEndDateStr: stringNonEmpty("Hospitalization End Date"),
  medicalCertNo: stringNonEmpty("Medical Certificate Number"),
  hospitalName: stringNonEmpty("Hospital / Clinic Name"),
  justificationNotes: optionalString,
});

export const CreateLeaveRosterSchema = z.object({
  employeeId: stringNonEmpty("Employee"),
  projectId: optionalString,
  calendarYear: z.coerce.number().int().min(1900).max(2100).default(new Date().getFullYear()),
  calendarYearEth: optionalString.default("2016/2017 ዓ.ም"),
  staggeredBatch: optionalString.default("BATCH_Q1"),
  scheduledStart: stringNonEmpty("Scheduled Vacation Start Date"),
  scheduledEnd: stringNonEmpty("Scheduled Vacation End Date"),
  reliefEmployeeId: optionalString,
  handoverPlan: optionalString,
  supervisorName: optionalString,
}).refine(
  (data) => {
    const s = new Date(data.scheduledStart);
    const e = new Date(data.scheduledEnd);
    return !isNaN(s.getTime()) && !isNaN(e.getTime()) && e >= s;
  },
  {
    message: "Vacation end date cannot precede start date.",
    path: ["scheduledEnd"],
  }
);

export const PostponeAnnualLeaveSchema = z.object({
  id: stringNonEmpty("Roster Entry ID"),
  postponementReason: z.enum(["OPERATIONAL_REQUIREMENT", "EMPLOYEE_REQUEST"]),
  postponedToDateStr: stringNonEmpty("Postponed Target Date"),
  postponementJustification: stringNonEmpty("Postponement Justification"),
  approvedBy: optionalString.default("Resident Engineer / HR Manager"),
});

export const EndorseRosterSchema = z.object({
  id: stringNonEmpty("Roster Entry ID"),
  status: z.enum(["SUPERVISOR_ENDORSED", "HR_APPROVED", "COMPLETED_TAKEN"]),
  endorserName: stringNonEmpty("Endorser Name"),
});

export const RecordMonthlyTimesheetSchema = z.object({
  employeeId: stringNonEmpty("Employee"),
  projectId: optionalString,
  month: z.coerce.number().int().min(1).max(13).default(new Date().getMonth() + 1),
  year: z.coerce.number().int().min(1900).max(2100).default(new Date().getFullYear()),
  periodName: optionalString,
  scheduledDays: numberCoerce("Scheduled Days", 26).default(26),
  daysPresent: numberCoerce("Days Present", 26).default(26),
  daysOnLeave: numberCoerce("Days on Leave", 0).default(0),
  daysAbsent: numberCoerce("Days Absent", 0).default(0),
  regularHours: numberCoerce("Regular Working Hours", 208).default(208),
  dayOtHours: numberCoerce("Day Overtime Hours", 0).default(0),
  nightOtHours: numberCoerce("Night Overtime Hours", 0).default(0),
  restDayOtHours: numberCoerce("Rest Day Overtime Hours", 0).default(0),
  holidayOtHours: numberCoerce("Public Holiday Overtime Hours", 0).default(0),
  workLocation: optionalString,
  dutyDescription: optionalString,
  timekeeperName: optionalString.default("Site Attendance Clerk"),
  supervisorName: optionalString.default("Resident Project Engineer"),
  remarks: optionalString,
});

export const UpdateTimesheetSchema = z.object({
  id: stringNonEmpty("Timesheet ID"),
  scheduledDays: numberCoerce("Scheduled Days", 26).default(26),
  daysPresent: numberCoerce("Days Present", 26).default(26),
  daysOnLeave: numberCoerce("Days on Leave", 0).default(0),
  daysAbsent: numberCoerce("Days Absent", 0).default(0),
  regularHours: numberCoerce("Regular Working Hours", 208).default(208),
  dayOtHours: numberCoerce("Day Overtime Hours", 0).default(0),
  nightOtHours: numberCoerce("Night Overtime Hours", 0).default(0),
  restDayOtHours: numberCoerce("Rest Day Overtime Hours", 0).default(0),
  holidayOtHours: numberCoerce("Public Holiday Overtime Hours", 0).default(0),
  workLocation: optionalString,
  dutyDescription: optionalString,
  timekeeperName: optionalString,
  supervisorName: optionalString,
  remarks: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: HR Discipline & Hearings
// -------------------------------------------------------------

export const RecordDisciplinaryHearingSchema = z.object({
  employeeId: stringNonEmpty("Employee"),
  projectId: optionalString,
  incidentDate: stringNonEmpty("Incident Date"),
  location: stringNonEmpty("Incident Location / Site"),
  offenseCategory: stringNonEmpty("Offense Classification"),
  statutoryArticle: stringNonEmpty("Statutory Article / Code Reference"),
  offenseDetails: stringNonEmpty("Detailed Offense Particulars"),
  witnesses: optionalString,
  employeeStatement: optionalString,
  plea: z.enum(["ADMITTED", "DENIED", "NO_CONTEST"]).default("DENIED"),
  sanctionType: stringNonEmpty("Sanction Type"),
  fineAmount: optionalNumberCoerce("Fine Amount (ETB)"),
  fineDays: optionalNumberCoerce("Fine in Equivalent Days"),
  suspensionDays: optionalNumberCoerce("Suspension Duration (Days)"),
  committeeChair: optionalString.default("Ato Solomon Girma"),
  unionRepName: optionalString,
  hearingDate: optionalString,
});

export const UpdateDisciplinaryHearingSchema = z.object({
  id: stringNonEmpty("Disciplinary Record ID"),
  incidentDate: stringNonEmpty("Incident Date"),
  location: stringNonEmpty("Incident Location / Site"),
  offenseCategory: stringNonEmpty("Offense Classification"),
  statutoryArticle: stringNonEmpty("Statutory Article / Code Reference"),
  offenseDetails: stringNonEmpty("Detailed Offense Particulars"),
  witnesses: optionalString,
  employeeStatement: optionalString,
  plea: z.enum(["ADMITTED", "DENIED", "NO_CONTEST"]).default("DENIED"),
  sanctionType: stringNonEmpty("Sanction Type"),
  fineAmount: optionalNumberCoerce("Fine Amount (ETB)"),
  fineDays: optionalNumberCoerce("Fine in Equivalent Days"),
  suspensionDays: optionalNumberCoerce("Suspension Duration (Days)"),
  committeeChair: optionalString,
  unionRepName: optionalString,
  hearingDate: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: HR Clearance & Terminal Benefits
// -------------------------------------------------------------

export const InitiateClearanceSchema = z.object({
  employeeId: stringNonEmpty("Employee"),
  projectId: optionalString,
  terminationDate: stringNonEmpty("Termination / Last Working Date"),
  terminationType: stringNonEmpty("Termination Type / Category"),
  reasonDescription: optionalString,
  unusedLeaveDays: optionalNumberCoerce("Unused Leave Days", 0),
  noticeDays: optionalNumberCoerce("Notice In Lieu Days", 0),
  deductions: optionalNumberCoerce("Outstanding Liabilities / Deductions (ETB)", 0),
  jobSummary: optionalString,
  conductGrade: z.enum(["EXCELLENT", "VERY_GOOD", "GOOD", "SATISFACTORY", "UNSATISFACTORY"]).default("EXCELLENT"),
  certificateNotes: optionalString,
});

export const UpdateClearanceSchema = z.object({
  id: stringNonEmpty("Clearance Record ID"),
  terminationDate: stringNonEmpty("Termination / Last Working Date"),
  terminationType: stringNonEmpty("Termination Type / Category"),
  reasonDescription: optionalString,
  unusedLeaveDays: optionalNumberCoerce("Unused Leave Days", 0),
  noticeDays: optionalNumberCoerce("Notice In Lieu Days", 0),
  deductions: optionalNumberCoerce("Outstanding Liabilities / Deductions (ETB)", 0),
  jobSummary: optionalString,
  conductGrade: z.enum(["EXCELLENT", "VERY_GOOD", "GOOD", "SATISFACTORY", "UNSATISFACTORY"]).default("EXCELLENT"),
  certificateNotes: optionalString,
});

export const ToggleDepartmentClearanceSchema = z.object({
  clearanceId: stringNonEmpty("Clearance Record ID"),
  departmentKey: z.enum(["siteTools", "store", "fleet", "finance", "it", "security"]),
  officerName: stringNonEmpty("Clearing Officer Name"),
});

// -------------------------------------------------------------
// Domain Schemas: HR Performance Appraisals
// -------------------------------------------------------------

export const CreatePerformanceAppraisalSchema = z.object({
  employeeId: stringNonEmpty("Employee"),
  reviewPeriod: stringNonEmpty("Appraisal Review Period"),
  cycleType: z.enum(["PROBATION", "ANNUAL", "MID_YEAR", "PROJECT_CLOSURE"]).default("ANNUAL"),
  qualityScore: numberCoerce("Quality Score", 4.0),
  timelinessScore: numberCoerce("Timeliness Score", 4.0),
  safetyScore: numberCoerce("Safety Score", 4.0),
  leadershipScore: numberCoerce("Leadership Score", 4.0),
  resourceScore: numberCoerce("Resource Score", 4.0),
  feedback: stringNonEmpty("Qualitative Evaluator Feedback"),
  strengths: optionalString,
  improvements: optionalString,
  recommendedAction: z.enum([
    "SALARY_INCREMENT",
    "MERIT_PROMOTION",
    "PERFORMANCE_BONUS",
    "TRAINING_INTERVENTION",
    "PROBATION_EXTENSION",
    "PERFORMANCE_IMPROVEMENT_PLAN",
    "DEMOTION_OR_TERMINATION",
  ]).default("SALARY_INCREMENT"),
  incrementPercent: optionalNumberCoerce("Recommended Increment %"),
  bonusAmount: optionalNumberCoerce("Bonus Amount (ETB)"),
  proposedGrade: optionalString,
  evaluatorName: optionalString.default("Resident Project Engineer"),
  evaluatorTitle: optionalString.default("Site Supervisor"),
  reviewerId: optionalString.default("REV-ADMIN"),
});

export const UpdatePerformanceAppraisalSchema = z.object({
  id: stringNonEmpty("Appraisal ID"),
  reviewPeriod: stringNonEmpty("Appraisal Review Period"),
  cycleType: z.enum(["PROBATION", "ANNUAL", "MID_YEAR", "PROJECT_CLOSURE"]).default("ANNUAL"),
  qualityScore: numberCoerce("Quality Score", 4.0),
  timelinessScore: numberCoerce("Timeliness Score", 4.0),
  safetyScore: numberCoerce("Safety Score", 4.0),
  leadershipScore: numberCoerce("Leadership Score", 4.0),
  resourceScore: numberCoerce("Resource Score", 4.0),
  feedback: stringNonEmpty("Qualitative Evaluator Feedback"),
  strengths: optionalString,
  improvements: optionalString,
  recommendedAction: z.enum([
    "SALARY_INCREMENT",
    "MERIT_PROMOTION",
    "PERFORMANCE_BONUS",
    "TRAINING_INTERVENTION",
    "PROBATION_EXTENSION",
    "PERFORMANCE_IMPROVEMENT_PLAN",
    "DEMOTION_OR_TERMINATION",
  ]).default("SALARY_INCREMENT"),
  incrementPercent: optionalNumberCoerce("Recommended Increment %"),
  bonusAmount: optionalNumberCoerce("Bonus Amount (ETB)"),
  proposedGrade: optionalString,
  evaluatorName: optionalString,
  evaluatorTitle: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: HR Official Letters
// -------------------------------------------------------------

export const CreateOfficialLetterSchema = z.object({
  referenceNo: stringNonEmpty("Reference Number"),
  employeeId: optionalString,
  recipientName: stringNonEmpty("Recipient Name"),
  recipientAddress: optionalString,
  letterType: stringNonEmpty("Letter Type"),
  subject: stringNonEmpty("Letter Subject"),
  bodyText: stringNonEmpty("Letter Body"),
  signatoryName: stringNonEmpty("Signatory Name"),
  signatoryTitle: stringNonEmpty("Signatory Title"),
  ccRecipients: z.array(z.string()).optional().nullable(),
  dateEt: optionalString,
  status: optionalString.default("ISSUED"),
});

export const UpdateOfficialLetterSchema = z.object({
  recipientName: optionalString,
  recipientAddress: optionalString,
  letterType: optionalString,
  subject: optionalString,
  bodyText: optionalString,
  signatoryName: optionalString,
  signatoryTitle: optionalString,
  ccRecipients: z.array(z.string()).optional().nullable(),
  dateEt: optionalString,
  status: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: HR Master Data
// -------------------------------------------------------------

export const CreateEmployeeGroupSchema = z.object({
  code: stringNonEmpty("Group Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Group Name"),
  nameAmharic: optionalString,
  pensionApplicable: z.coerce.boolean().default(true),
  overtimeApplicable: z.coerce.boolean().default(true),
  leaveAccrualApplicable: z.coerce.boolean().default(true),
  noticePeriodDays: numberCoerce("Notice Period (Days)", 30).default(30),
});

export const CreateEmployeeDocTypeSchema = z.object({
  code: stringNonEmpty("Doc Type Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Document Type Name"),
  nameAmharic: optionalString,
  category: z.enum(["IDENTIFICATION", "EDUCATIONAL", "EXPERIENCE", "CONTRACT", "MEDICAL", "OTHER"]).default("IDENTIFICATION"),
  isMandatory: z.coerce.boolean().default(false),
  hasExpiry: z.coerce.boolean().default(false),
});

export const CreateDisciplinaryTypeSchema = z.object({
  code: stringNonEmpty("Disciplinary Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Disciplinary Violation Name"),
  nameAmharic: optionalString,
  severity: z.enum(["LOW", "MEDIUM", "HIGH", "CRITICAL"]).default("MEDIUM"),
  labourLawArticle: optionalString,
  description: optionalString,
});

export const CreateMasterSkillSchema = z.object({
  code: stringNonEmpty("Skill Code").transform((v) => v.toUpperCase()),
  name: stringNonEmpty("Skill Name"),
  category: z.enum(["TECHNICAL", "OPERATIONAL", "SAFETY", "LEADERSHIP", "TRADES"]).default("TECHNICAL"),
  description: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: Procurement & Requisitions
// -------------------------------------------------------------

export const CreatePurchaseRequisitionSchema = z.object({
  materialRequestId: optionalString,
  projectId: optionalString,
  department: optionalString.default("SITE_OPERATIONS"),
  purpose: optionalString,
  urgency: optionalString.default("NORMAL"),
  requiredDate: optionalDateString("Required Date"),
  itemsJson: stringNonEmpty("Line items JSON"),
});

export const UpdatePurchaseRequisitionSchema = z.object({
  id: stringNonEmpty("Purchase Requisition ID"),
  projectId: optionalString,
  department: optionalString.default("SITE_OPERATIONS"),
  purpose: optionalString,
  urgency: optionalString.default("NORMAL"),
  requiredDate: optionalDateString("Required Date"),
  itemsJson: optionalString,
});

export const ApprovePurchaseRequisitionSchema = z.object({
  id: stringNonEmpty("Purchase Requisition ID"),
  remarks: optionalString,
});

export const RejectPurchaseRequisitionSchema = z.object({
  id: stringNonEmpty("Purchase Requisition ID"),
  reason: stringNonEmpty("Rejection reason"),
});

export const CreateQuotationSchema = z.object({
  prId: stringNonEmpty("Purchase Requisition ID"),
  supplierId: stringNonEmpty("Supplier ID"),
  quotationNo: optionalString,
  deliveryTimeDays: optionalNumberCoerce("Delivery Time (Days)", 1).default(7),
  paymentTerms: optionalString.default("30_DAYS_CREDIT"),
  warrantyPeriod: optionalString,
  taxConfigId: optionalString,
  itemsJson: stringNonEmpty("Quoted items JSON"),
});

export const UpdateQuotationSchema = z.object({
  id: stringNonEmpty("Quotation ID"),
  quotationNo: optionalString,
  supplierId: optionalString,
  deliveryTimeDays: optionalNumberCoerce("Delivery Time (Days)", 1),
  paymentTerms: optionalString,
  warrantyPeriod: optionalString,
  taxConfigId: optionalString,
  itemsJson: optionalString,
});

export const EvaluateAndAwardQuotationSchema = z.object({
  quotationId: stringNonEmpty("Quotation ID"),
  technicalScore: numberCoerce("Technical Score", 0),
  commercialScore: numberCoerce("Commercial Score", 0),
  deliveryScore: numberCoerce("Delivery Score", 0),
  remarks: optionalString.default("Awarded based on weighted evaluation"),
});

// -------------------------------------------------------------
// Domain Schemas: Materials Inventory & Depot Transactions
// -------------------------------------------------------------

export const ReceiveGoodsNoteSchema = z.object({
  materialId: stringNonEmpty("Material"),
  storeId: stringNonEmpty("Store"),
  quantity: positiveNumberCoerce("Received Quantity"),
  unitPrice: optionalNumberCoerce("Unit Price"),
  remarks: optionalString,
  supplierInvoice: optionalString,
});

export const ReceiveGoodsFromPOSchema = z.object({
  poId: stringNonEmpty("Purchase Order"),
  storeId: stringNonEmpty("Store"),
  deliveryNoteNo: optionalString,
  inspectionStatus: optionalString.default("PASSED"),
  inspectedBy: optionalString.default("Quality Inspector"),
  remarks: optionalString,
  itemsJson: stringNonEmpty("Line items JSON"),
});

export const IssueStoreVoucherSchema = z.object({
  materialId: stringNonEmpty("Material"),
  storeId: stringNonEmpty("Store"),
  projectId: optionalString,
  quantity: positiveNumberCoerce("Issue Quantity"),
  remarks: optionalString,
});

export const TransferStoreVoucherSchema = z.object({
  materialId: stringNonEmpty("Material"),
  sourceStoreId: stringNonEmpty("Source Store"),
  destinationStoreId: stringNonEmpty("Destination Store"),
  quantity: positiveNumberCoerce("Transfer Quantity"),
  remarks: optionalString,
}).refine((data) => data.sourceStoreId !== data.destinationStoreId, {
  message: "Source store and destination store cannot be identical.",
  path: ["destinationStoreId"],
});

export const ReturnMaterialVoucherSchema = z.object({
  materialId: stringNonEmpty("Material"),
  storeId: stringNonEmpty("Store"),
  projectId: optionalString,
  quantity: positiveNumberCoerce("Return Quantity"),
  remarks: optionalString,
});

export const ReconcileStockBalanceSchema = z.object({
  materialId: stringNonEmpty("Material"),
  storeId: stringNonEmpty("Store"),
  countedQuantity: numberCoerce("Counted physical quantity", 0),
  reason: optionalString.default("PHYSICAL_AUDIT_ADJUSTMENT"),
  auditedBy: optionalString.default("Store Controller / Inventory Auditor"),
  remarks: optionalString,
});

export const UpdateInventoryTransactionSchema = z.object({
  id: stringNonEmpty("Transaction ID"),
  quantity: positiveNumberCoerce("Transaction Quantity"),
  unitPrice: optionalNumberCoerce("Unit Price"),
  date: optionalDateString("Transaction Date"),
  remarks: optionalString,
  projectId: optionalString,
  status: optionalString.default("APPROVED"),
});

// -------------------------------------------------------------
// Domain Schemas: Project Progress, Subcontractors, WBS & Closure
// -------------------------------------------------------------

export const CreateProgressReportSchema = z.object({
  projectId: stringNonEmpty("Project"),
  reportType: z.preprocess((v) => (!v ? "DAILY" : String(v)), z.string()).default("DAILY"),
  reportDate: optionalDateString("Report Date"),
  completionLevel: numberCoerce("Completion Level (%)", 0).refine((n) => n >= 0 && n <= 100, "Completion must be between 0 and 100%"),
  activitiesDone: stringNonEmpty("Activities Performed"),
});

export const CreateQualityInspectionSchema = z.object({
  projectId: stringNonEmpty("Project"),
  inspectionType: stringNonEmpty("Inspection Type"),
  date: optionalDateString("Inspection Date"),
  dateEth: optionalString,
  inspector: optionalString.default("Lead QA/QC Materials Engineer"),
  result: z.preprocess((v) => (!v ? "PASS" : String(v)), z.string()).default("PASS"),
  rfiNumber: optionalString,
  chainageLocation: optionalString,
  structureElement: optionalString.default("General Structural Works"),
  targetSpecification: optionalString,
  measuredValue: optionalNumberCoerce("Measured Value"),
  slumpMm: optionalNumberCoerce("Slump (mm)"),
  sampleAgeDays: optionalNumberCoerce("Sample Age (Days)"),
  supervisingConsultant: optionalString,
  consultantEngineerName: optionalString,
  ncrIssued: z.preprocess((val) => val === "true" || val === true, z.boolean()).default(false),
  ncrNumber: optionalString,
  remarks: optionalString,
});

export const UpdateProgressReportSchema = z.object({
  id: stringNonEmpty("Report ID"),
  projectId: stringNonEmpty("Project"),
  reportType: z.preprocess((v) => (!v ? "DAILY" : String(v)), z.string()).default("DAILY"),
  reportDate: optionalDateString("Report Date"),
  completionLevel: numberCoerce("Completion Level (%)", 0).refine((n) => n >= 0 && n <= 100, "Completion must be between 0 and 100%"),
  activitiesDone: stringNonEmpty("Activities Performed"),
});

export const UpdateQualityInspectionSchema = z.object({
  id: stringNonEmpty("Inspection ID"),
  projectId: stringNonEmpty("Project"),
  inspectionType: stringNonEmpty("Inspection Type"),
  date: optionalDateString("Inspection Date"),
  dateEth: optionalString,
  inspector: optionalString.default("Lead QA/QC Materials Engineer"),
  result: z.preprocess((v) => (!v ? "PASS" : String(v)), z.string()).default("PASS"),
  rfiNumber: optionalString,
  chainageLocation: optionalString,
  structureElement: optionalString.default("General Structural Works"),
  targetSpecification: optionalString,
  measuredValue: optionalNumberCoerce("Measured Value"),
  slumpMm: optionalNumberCoerce("Slump (mm)"),
  sampleAgeDays: optionalNumberCoerce("Sample Age (Days)"),
  supervisingConsultant: optionalString,
  consultantEngineerName: optionalString,
  ncrIssued: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(false),
  ncrNumber: optionalString,
  remarks: optionalString,
});

export const UpdateSiteDailyDiarySchema = z.object({
  id: stringNonEmpty("Diary ID"),
  projectId: stringNonEmpty("Project"),
  logDate: optionalDateString("Log Date"),
  weather: optionalString.default("CLEAR_SUNNY"),
  siteCondition: optionalString.default("DRY"),
  workHaltedRain: z.preprocess((v) => v === "true" || v === true || v === "on", z.boolean()).default(false),
  rainHoursLost: optionalNumberCoerce("Rain Hours Lost", 0).default(0),
  temperatureCelsius: optionalNumberCoerce("Temperature (°C)", 24).default(24),
  shiftType: optionalString.default("DAY_SHIFT"),
  workingHours: optionalNumberCoerce("Working Hours", 8).default(8),
  engineersCount: optionalNumberCoerce("Engineers Count", 0).default(0),
  foremenCount: optionalNumberCoerce("Foremen Count", 0).default(0),
  operatorsCount: optionalNumberCoerce("Operators Count", 0).default(0),
  driversCount: optionalNumberCoerce("Drivers Count", 0).default(0),
  skilledTradesCount: optionalNumberCoerce("Skilled Trades Count", 0).default(0),
  unskilledLaborCount: optionalNumberCoerce("Unskilled Labor Count", 0).default(0),
  manpowerLog: optionalString,
  totalEquipments: optionalNumberCoerce("Total Equipments", 0).default(0),
  activeEquipments: optionalNumberCoerce("Active Equipments", 0).default(0),
  standbyEquipments: optionalNumberCoerce("Standby Equipments", 0).default(0),
  breakdownEquipments: optionalNumberCoerce("Breakdown Equipments", 0).default(0),
  equipmentLog: optionalString,
  materialsLog: optionalString,
  chainageLocation: optionalString,
  activitiesDone: stringNonEmpty("Activities Performed"),
  boqOutputLog: optionalString,
  safetyIncidents: optionalString,
  qaTestsConducted: optionalString,
  instructionsReceived: optionalString,
  siteVisitors: optionalString,
  preparedBy: optionalString,
  consultantRepresentative: optionalString,
  status: optionalString.default("APPROVED"),
});

export const RegisterSubContractorSchema = z.object({
  projectId: stringNonEmpty("Project"),
  name: stringNonEmpty("Subcontractor Name"),
  trade: stringNonEmpty("Trade Specialization"),
  agreementNo: optionalString,
  agreementDate: optionalDateString("Agreement Date"),
  contractSum: optionalNumberCoerce("Contract Sum", 0),
  tinNumber: optionalString,
  vatNumber: optionalString,
  advancePayment: optionalNumberCoerce("Advance Payment", 0).default(0),
  advanceRecoveryRate: optionalNumberCoerce("Advance Recovery Rate (%)", 0).default(20.0),
  retentionRate: optionalNumberCoerce("Retention Rate (%)", 0).default(5.0),
  contactPerson: optionalString,
  contactPhone: optionalString,
  status: z.preprocess((v) => (!v ? "ACTIVE" : String(v)), z.string()).default("ACTIVE"),
  performanceRating: optionalNumberCoerce("Performance Rating", 1).default(4),
  adequateManpower: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
  qualityOfWork: optionalString.default("GOOD"),
  evaluationNotes: optionalString,
});

export const UpdateSubContractorAgreementSchema = z.object({
  subContractorId: stringNonEmpty("Subcontractor ID"),
  projectId: optionalString,
  name: stringNonEmpty("Subcontractor Name"),
  trade: stringNonEmpty("Trade Specialization"),
  agreementNo: optionalString,
  tinNumber: optionalString,
  vatNumber: optionalString,
  contractSum: optionalNumberCoerce("Contract Sum", 0),
  advancePayment: optionalNumberCoerce("Advance Payment", 0).default(0),
  advanceRecoveryRate: optionalNumberCoerce("Advance Recovery Rate (%)", 0).default(20.0),
  retentionRate: optionalNumberCoerce("Retention Rate (%)", 0).default(5.0),
  contactPerson: optionalString,
  contactPhone: optionalString,
  status: optionalString.default("ACTIVE"),
});

export const RateSubContractorPerformanceSchema = z.object({
  subContractorId: stringNonEmpty("Subcontractor ID"),
  performanceRating: numberCoerce("Performance Rating (1-5)", 1).refine((r) => r >= 1 && r <= 5, "Rating must be between 1 and 5"),
  adequateManpower: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
  qualityOfWork: optionalString.default("GOOD"),
  evaluationNotes: optionalString,
});

export const CreateSubContractorCertificateSchema = z.object({
  subContractorId: stringNonEmpty("Subcontractor"),
  certificateNo: stringNonEmpty("Certificate No"),
  description: stringNonEmpty("Work Description"),
  unit: optionalString.default("LS"),
  rate: optionalNumberCoerce("Unit Rate", 0).default(0),
  previousQty: optionalNumberCoerce("Previous Quantity", 0).default(0),
  currentQty: positiveNumberCoerce("Current Quantity"),
  materialFuelDeduction: optionalNumberCoerce("Material / Fuel Deduction", 0).default(0),
  otherDeductions: optionalNumberCoerce("Other Deductions", 0).default(0),
});

export const InitiateProjectClosureSchema = z.object({
  projectId: stringNonEmpty("Project"),
  retentionTotalAmount: optionalNumberCoerce("Retention Total Amount", 0),
  dlpDurationMonths: optionalNumberCoerce("DLP Duration Months", 1).default(12),
  engineerSignOff: optionalString,
  clientSignOff: optionalString,
  contractorSignOff: optionalString,
  snagRemarks: optionalString,
});

export const IssueSubstantialCompletionSchema = z.object({
  projectId: stringNonEmpty("Project"),
  takingOverCertNo: stringNonEmpty("Taking Over Certificate No"),
  substantialDate: validDateString("Substantial Completion Date"),
  asBuiltDrawingUrl: optionalString,
  engineerSignOff: optionalString,
  clientSignOff: optionalString,
  releaseFirstRetention: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
});

export const AddSnagItemSchema = z.object({
  projectId: stringNonEmpty("Project"),
  description: stringNonEmpty("Defect / Snag Description"),
  location: optionalString,
  tradeCategory: optionalString.default("CIVIL"),
  severity: optionalString.default("MEDIUM"),
  deadlineDate: optionalDateString("Rectification Deadline"),
  identifiedBy: optionalString.default("Site Inspector"),
});

export const UpdateDemobilizationStatusSchema = z.object({
  projectId: stringNonEmpty("Project"),
  demobilizationStatus: optionalString.default("IN_PROGRESS"),
  notes: optionalString,
});

export const IssueFinalAcceptanceSchema = z.object({
  projectId: stringNonEmpty("Project"),
  facNo: stringNonEmpty("Final Acceptance Certificate No"),
  completionDate: validDateString("Final Acceptance Date"),
  releaseFinalRetention: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
  engineerSignOff: optionalString,
  clientSignOff: optionalString,
});

export const CreateProjectPhaseSchema = z.object({
  projectId: stringNonEmpty("Project"),
  name: stringNonEmpty("Phase Name"),
  wbsCode: optionalString,
  startDate: optionalDateString("Start Date"),
  endDate: optionalDateString("End Date"),
  allocatedBudget: optionalNumberCoerce("Allocated Budget", 0),
  weightage: optionalNumberCoerce("Weightage (%)", 0).default(10.0),
  status: optionalString.default("PENDING"),
});

export const UpdateProjectPhaseSchema = z.object({
  phaseId: stringNonEmpty("Phase ID"),
  projectId: optionalString,
  name: stringNonEmpty("Phase Name"),
  wbsCode: optionalString,
  startDate: optionalDateString("Start Date"),
  endDate: optionalDateString("End Date"),
  allocatedBudget: optionalNumberCoerce("Allocated Budget", 0),
  weightage: optionalNumberCoerce("Weightage (%)", 0),
  status: optionalString.default("PENDING"),
});

export const CreateProjectTaskSchema = z.object({
  phaseId: stringNonEmpty("Phase"),
  projectId: optionalString,
  name: stringNonEmpty("Task Name"),
  description: optionalString,
  plannedStartDate: optionalDateString("Planned Start Date"),
  plannedEndDate: optionalDateString("Planned End Date"),
  estimatedHours: optionalNumberCoerce("Estimated Hours", 0),
  assignedTo: optionalString,
  priority: optionalString.default("MEDIUM"),
});

// -------------------------------------------------------------
// Domain Schemas: HSE, Facilities & Health Services
// -------------------------------------------------------------

export const RecordSafetyIncidentSchema = z.object({
  employeeId: stringNonEmpty("Employee"),
  projectId: optionalString,
  incidentDate: validDateString("Incident Date"),
  incidentDateEth: stringNonEmpty("Ethiopian Date"),
  timeOfDay: stringNonEmpty("Time of Day"),
  exactLocation: stringNonEmpty("Exact Location"),
  shiftType: z.preprocess((v) => (!v ? "DAY" : String(v)), z.string()).default("DAY"),
  severity: stringNonEmpty("Severity"),
  injuryNature: stringNonEmpty("Injury Nature"),
  bodyPartAffected: stringNonEmpty("Body Part Affected"),
  incidentDescription: stringNonEmpty("Incident Description"),
  immediateCauses: stringNonEmpty("Immediate Causes"),
  rootCauses: stringNonEmpty("Root Causes"),
  correctiveActions: stringNonEmpty("Corrective Actions"),
  preventativeMeasures: stringNonEmpty("Preventative Measures"),
  treatingHospital: optionalString,
  attendingPhysician: optionalString,
  medicalCertificateNo: optionalString,
  disabilityPercentage: z.preprocess((v) => (v === "" || v === null || v === undefined ? 0 : Number(v)), z.number().default(0)),
  lostWorkDays: z.preprocess((v) => (v === "" || v === null || v === undefined ? 0 : Number(v)), z.number().int().default(0)),
  safetyOfficerName: stringNonEmpty("Safety Officer Name"),
  residentEngineerName: stringNonEmpty("Resident Engineer Name"),
});

export const UpdateSafetyIncidentSchema = z.object({
  id: stringNonEmpty("Incident ID"),
  exactLocation: stringNonEmpty("Exact Location"),
  shiftType: z.preprocess((v) => (!v ? "DAY" : String(v)), z.string()).default("DAY"),
  severity: stringNonEmpty("Severity"),
  injuryNature: stringNonEmpty("Injury Nature"),
  bodyPartAffected: stringNonEmpty("Body Part Affected"),
  incidentDescription: stringNonEmpty("Incident Description"),
  immediateCauses: stringNonEmpty("Immediate Causes"),
  rootCauses: stringNonEmpty("Root Causes"),
  correctiveActions: stringNonEmpty("Corrective Actions"),
  preventativeMeasures: stringNonEmpty("Preventative Measures"),
  treatingHospital: optionalString,
  attendingPhysician: optionalString,
  medicalCertificateNo: optionalString,
  disabilityPercentage: z.preprocess((v) => (v === "" || v === null || v === undefined ? 0 : Number(v)), z.number().default(0)),
  lostWorkDays: z.preprocess((v) => (v === "" || v === null || v === undefined ? 0 : Number(v)), z.number().int().default(0)),
  safetyOfficerName: stringNonEmpty("Safety Officer Name"),
  residentEngineerName: stringNonEmpty("Resident Engineer Name"),
});

export const UpdateIncidentInvestigationSchema = z.object({
  incidentId: stringNonEmpty("Incident ID"),
  investigationStatus: optionalString.default("IN_PROGRESS"),
  investigatedBy: optionalString,
  findings: optionalString,
  preventativeAction: optionalString,
});

export const LodgeMedicalClaimSchema = z.object({
  employeeId: stringNonEmpty("Employee"),
  facilityId: stringNonEmpty("Health Facility"),
  claimType: stringNonEmpty("Claim Type"),
  description: stringNonEmpty("Description"),
  amountClaimed: positiveNumberCoerce("Claim Amount (ETB)"),
  incidentDate: validDateString("Incident Date"),
});

export const AdjudicateMedicalClaimSchema = z.object({
  claimId: stringNonEmpty("Claim ID"),
  decision: z.enum(["APPROVED", "REJECTED", "PARTIALLY_APPROVED"]),
  approvedAmount: optionalNumberCoerce("Approved Amount", 0),
  remarks: optionalString,
});

export const RegisterHealthFacilitySchema = z.object({
  name: stringNonEmpty("Facility Name"),
  facilityType: optionalString.default("CLINIC"),
  tinNumber: optionalString,
  licenseNumber: optionalString,
  contactPerson: optionalString,
  phone: optionalString,
  city: optionalString,
  subCity: optionalString,
  isNetworkProvider: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
});

export const LogUtilityBillSchema = z.object({
  utilityType: stringNonEmpty("Utility Type"),
  billingPeriod: stringNonEmpty("Billing Period"),
  amount: positiveNumberCoerce("Bill Amount (ETB)"),
  dueDate: validDateString("Due Date"),
});

export const PayUtilityBillSchema = z.object({
  billId: stringNonEmpty("Bill ID"),
  paymentMethod: optionalString.default("BANK_TRANSFER"),
  paymentReference: stringNonEmpty("Payment Reference / CPO No"),
  paidDate: optionalDateString("Payment Date"),
});

export const RegisterServiceStaffSchema = z.object({
  fullName: stringNonEmpty("Full Name"),
  role: stringNonEmpty("Role / Trade"),
  phone: optionalString,
  nationalId: optionalString,
  facilityId: optionalString,
  shiftType: optionalString.default("DAY"),
});

export const AssignShiftSchema = z.object({
  staffId: stringNonEmpty("Staff"),
  facilityId: optionalString,
  shiftDate: validDateString("Shift Date"),
  shiftType: optionalString.default("DAY"),
  startTime: optionalString,
  endTime: optionalString,
  locationZone: optionalString,
  notes: optionalString,
});

export const CreateFacilityRequestSchema = z.object({
  requestType: stringNonEmpty("Request Type"),
  description: stringNonEmpty("Description"),
  facilityId: optionalString,
  priority: optionalString.default("MEDIUM"),
  requestedBy: optionalString,
});

export const UpdateUtilityBillSchema = z.object({
  billId: stringNonEmpty("Bill ID"),
  utilityType: stringNonEmpty("Utility Type"),
  billingPeriod: stringNonEmpty("Billing Period"),
  amount: positiveNumberCoerce("Bill Amount (ETB)"),
  dueDate: validDateString("Due Date"),
  isPaid: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
});

export const UpdateFacilityRequestSchema = z.object({
  requestId: stringNonEmpty("Request ID"),
  title: stringNonEmpty("Title"),
  description: stringNonEmpty("Description"),
  category: stringNonEmpty("Category"),
  status: stringNonEmpty("Status"),
});

export const OpenLetterOfCreditSchema = z.object({
  lcNumber: stringNonEmpty("L/C Number"),
  bankName: stringNonEmpty("Bank Name"),
  amount: positiveNumberCoerce("L/C Amount"),
  currency: z.preprocess((v) => (!v ? "USD" : String(v)), z.string()).default("USD"),
  issueDate: validDateString("Issue Date"),
  expiryDate: validDateString("Expiry Date"),
});

export const CreateShipmentSchema = z.object({
  shipmentNo: optionalString,
  lcId: optionalString,
  carrierName: stringNonEmpty("Carrier / Shipping Line"),
  billOfLadingNo: stringNonEmpty("Bill of Lading / Airway Bill No"),
  originPort: stringNonEmpty("Port of Loading"),
  destinationPort: optionalString.default("Modjo Dry Port"),
  departureDate: optionalDateString("ETD Date"),
  arrivalDate: optionalDateString("ETA Date"),
  customsDeclarationNo: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: Documents, Audit, Roles, Taxes & System
// -------------------------------------------------------------

export const CreateDocumentRecordSchema = z.object({
  title: stringNonEmpty("Document Title"),
  documentType: stringNonEmpty("Document Type"),
  classId: stringNonEmpty("Class ID"),
  subClassId: optionalString,
  referenceNumber: stringNonEmpty("Reference Number"),
  department: stringNonEmpty("Department"),
  tags: optionalString,
  issueDate: optionalDateString("Issue Date"),
  status: z.preprocess((v) => (!v ? "ACTIVE" : String(v)), z.string()).default("ACTIVE"),
});

export const CreateAuditPlanSchema = z.object({
  title: stringNonEmpty("Audit Title"),
  auditType: optionalString.default("INTERNAL_QUALITY"),
  fiscalYear: stringNonEmpty("Fiscal Year"),
  startDate: validDateString("Audit Start Date"),
  endDate: validDateString("Audit End Date"),
  leadAuditor: stringNonEmpty("Lead Auditor"),
  scope: stringNonEmpty("Audit Scope"),
  department: optionalString,
});

export const CreateAuditFindingSchema = z.object({
  auditPlanId: stringNonEmpty("Audit Plan"),
  findingTitle: stringNonEmpty("Finding Title"),
  severity: optionalString.default("MEDIUM"),
  findingDetails: stringNonEmpty("Finding Description"),
  rootCause: optionalString,
  correctiveAction: stringNonEmpty("Corrective Action"),
  responsiblePerson: stringNonEmpty("Responsible Person"),
  targetDate: validDateString("Target Rectification Date"),
});

export const CreateRoleSchema = z.object({
  name: stringNonEmpty("Role Name"),
  description: optionalString,
});

export const CreateTaxConfigSchema = z.object({
  name: stringNonEmpty("Tax Name"),
  nameAmharic: optionalString,
  code: stringNonEmpty("Tax Code").transform((v) => v.toUpperCase()),
  rate: numberCoerce("Tax Rate (%)", 0).refine((r) => r >= 0 && r <= 100, "Tax rate must be between 0 and 100%"),
  taxType: z.preprocess((v) => (!v ? "VAT" : String(v)), z.string()).default("VAT"),
  applicableTo: z.preprocess((v) => (!v ? "ALL" : String(v)), z.string()).default("ALL"),
  thresholdAmount: numberCoerce("Threshold Amount", 0).default(0),
  isStatutory: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(true)),
  legalArticle: optionalString,
  description: optionalString,
  isWithholding: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
  isRecoverable: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
});

export const UpdateTaxConfigSchema = z.object({
  id: stringNonEmpty("Tax Config ID"),
  name: stringNonEmpty("Tax Name"),
  code: stringNonEmpty("Tax Code").transform((v) => v.toUpperCase()),
  rate: numberCoerce("Tax Rate (%)", 0).refine((r) => r >= 0 && r <= 100, "Tax rate must be between 0 and 100%"),
  taxType: z.enum(["VAT", "WITHHOLDING", "TOT", "INCOME_TAX", "CUSTOMS", "EXCISE"]).default("VAT"),
  description: optionalString,
  isWithholding: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
  isRecoverable: z.preprocess((v) => v === "true" || v === "on" || v === true, z.boolean().default(false)),
});

export const CreateApiTokenSchema = z.object({
  name: stringNonEmpty("Token Description / App Name"),
  scopes: optionalString.default("read,write"),
  expiresInDays: optionalNumberCoerce("Expiry Days", 1).default(90),
});

export const CreateWebhookEndpointSchema = z.object({
  url: stringNonEmpty("Webhook URL").url("Valid URL required"),
  events: stringNonEmpty("Event Topics"),
  description: optionalString,
});

export const CreateSystemAlertSchema = z.object({
  title: stringNonEmpty("Alert Title"),
  message: stringNonEmpty("Alert Message"),
  type: optionalString.default("INFO"),
  userId: optionalString,
  targetRole: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: AGA EAMD Operational Maintenance Forms & Reports
// -------------------------------------------------------------

// Document OF/AGA/EAMD/030: Maintenance Report & Breakdown Tracking
export const CreateBreakdownReportSchema = z.object({
  category: z.enum(["EARTH_MOVING", "DUMP_TRUCK", "LIGHT_VEHICLE"]),
  equipmentType: stringNonEmpty("Equipment Type"),
  plateNo: stringNonEmpty("Plate / Serial No"),
  downDate: validDateString("Down Date"),
  reasonOfDown: stringNonEmpty("Reason for Breakdown"),
  actionTaken: optionalString.default("DOWN"),
  location: stringNonEmpty("Location / Site"),
  repairStatus: z.enum(["DOWN", "PROFORMA", "PURCHASE", "UNDER_MAINTENANCE", "REPAIRED"]).default("DOWN"),
  finishedDate: optionalDateString("Finished Date"),
  remarks: optionalString,
  equipmentId: optionalString,
});

export const UpdateBreakdownStatusSchema = z.object({
  id: stringNonEmpty("Report ID"),
  repairStatus: z.enum(["DOWN", "PROFORMA", "PURCHASE", "UNDER_MAINTENANCE", "REPAIRED"]),
  actionTaken: optionalString,
  finishedDate: optionalDateString("Finished Date"),
  remarks: optionalString,
});

// Daily Report 2016: Equipment Spare Parts & Maintenance Expenses
export const RecordSparePartExpenseSchema = z.object({
  equipmentType: stringNonEmpty("Equipment Type"),
  equipmentPlate: stringNonEmpty("Equipment Plate No"),
  sparePartName: stringNonEmpty("Spare Part / Service Description"),
  poNo: optionalString,
  unit: optionalString.default("PCS"),
  quantity: positiveNumberCoerce("Quantity"),
  unitCost: positiveNumberCoerce("Unit Cost"),
  totalCostWithVat: optionalNumberCoerce("Total Cost with VAT"),
  supplier: stringNonEmpty("Supplier / Vendor"),
  expenseDate: validDateString("Expense Date"),
  equipmentId: optionalString,
});

// Document OF/AGA/EAMD/018: Maintenance Requisition Form (የጥገና መጠየቂያ ፎርም)
export const CreateMaintenanceRequisitionSchema = z.object({
  workOrderNo: optionalString,
  recipient: optionalString,
  equipmentType: stringNonEmpty("Equipment Type"),
  plateOrCode: stringNonEmpty("Plate / Equipment Code"),
  meterReading: optionalNumberCoerce("Current KM / SMU Hour Reading", 0),
  requiredMaintenance: stringNonEmpty("Required Maintenance Scope"),
  driverOrOperatorName: optionalString,
  verifiedByName: optionalString,
  approvedByName: optionalString,
  dateIn: optionalDateString("Date In"),
  dateOut: optionalDateString("Date Out"),
  maintenancePerformed: optionalString,
  sparePartsReplaced: optionalString,
  additionalRemarks: optionalString,
  mechanicName: optionalString,
  handoverToName: optionalString,
  status: z.enum(["REQUESTED", "VERIFIED", "IN_REPAIR", "COMPLETED", "CANCELLED"]).default("REQUESTED"),
});

// Document OF/AGA/EAMD/022: External Repair Order (የውጪ ጥገና ማዘዣ ፎርም)
export const CreateExternalRepairOrderSchema = z.object({
  orderNo: optionalString,
  recipient: optionalString,
  makeAndModel: stringNonEmpty("Make & Model"),
  engineNo: optionalString,
  chassisNo: optionalString,
  plateNo: stringNonEmpty("Plate No"),
  maintenanceScope: stringNonEmpty("Type of Maintenance to be Carried Out"),
  outsourceGarageName: optionalString,
  requestedBy: optionalString,
  approvedBy: optionalString,
  inspectedBy: optionalString,
  authorizedBy: optionalString,
  estimatedCost: optionalNumberCoerce("Estimated Cost", 0),
});

// Document OF/AGA/EAMD/025: Tools Controlling Form (የመፍቻ መቆጣጠሪያ ፎርም)
export const WorkshopToolControlSchema = z.object({
  assignedWorkstation: stringNonEmpty("Assigned Workstation / Bay"),
  toolType: stringNonEmpty("Tool Type / Description"),
  toolCode: optionalString,
  recipientEmployee: stringNonEmpty("Recipient Employee Name"),
  borrowedDate: optionalDateString("Borrowed Date"),
  inspectionRemarks: optionalString,
});

export const ReturnWorkshopToolSchema = z.object({
  id: stringNonEmpty("Tool Record ID"),
  returnedDate: optionalDateString("Returned Date"),
  inspectionRemarks: optionalString,
  status: z.enum(["RETURNED", "DAMAGED", "LOST"]).default("RETURNED"),
});

// Document OF/AGA/EAMD/027: Cannibalization Request Form
export const CreateCannibalizationRequestSchema = z.object({
  requestNo: optionalString,
  requestDate: optionalDateString("Request Date"),
  fromEquipmentType: stringNonEmpty("Source Equipment Type"),
  fromEquipmentMake: optionalString,
  fromModel: optionalString,
  fromPlateNo: stringNonEmpty("Source Equipment Plate No"),
  fromAssignedSite: optionalString,
  fromEquipmentStatus: optionalString,
  toEquipmentType: stringNonEmpty("Target Equipment Type"),
  toEquipmentMake: optionalString,
  toModel: optionalString,
  toPlateNo: stringNonEmpty("Target Equipment Plate No"),
  toAssignedSite: optionalString,
  toEquipmentStatus: optionalString,
  partsListJson: stringNonEmpty("Parts List JSON"),
  reasonOfCannibalization: stringNonEmpty("Reason for Cannibalization"),
  requestedByName: optionalString,
  approvedByName: optionalString,
  authorizationComment: optionalString,
});

// Document OF/AGA/EAMD/074: Preventive Maintenance Schedule
export const CreatePMScheduleEntrySchema = z.object({
  scheduleCategory: optionalString.default("EARTH_MOVING_MACHINE"),
  equipmentType: stringNonEmpty("Equipment Type"),
  make: optionalString,
  model: optionalString,
  plateOrSerialNo: stringNonEmpty("Plate / Serial No"),
  serialNo: optionalString,
  location: optionalString,
  lastServiceReading: optionalNumberCoerce("Last Service Reading", 0),
  lastServiceDate: optionalDateString("Last Service Date"),
  lastServiceType: optionalString,
  nextServiceReading: optionalNumberCoerce("Next Service Reading", 0),
  nextServiceType: optionalString,
  currentReading: optionalNumberCoerce("Current Reading", 0),
  currentReadingDate: optionalDateString("Current Reading Date"),
  remarks: optionalString,
});

// Document OF/AGA/CON/035: Joint Site Measurement Sheet (Model MS-01)
export const CreateSiteMeasurementSheetSchema = z.object({
  projectId: stringNonEmpty("Project"),
  subcontractorId: optionalString,
  date: validDateString("Measurement Date"),
  dateEth: optionalString,
  chainageStation: stringNonEmpty("Chainage Stationing"),
  structureElement: stringNonEmpty("Structure Element"),
  boqItemRef: stringNonEmpty("BOQ Item Reference"),
  itemDescription: stringNonEmpty("BOQ Description"),
  unitOfMeasure: stringNonEmpty("Unit of Measure").default("m³"),
  contractRate: numberCoerce("Contract Unit Rate", 0),
  status: optionalString.default("JOINT_VERIFICATION"),
  ipcRef: optionalString,
  contractorQuantitySurveyor: optionalString.default("Lead Site QS Engineer"),
  consultantEngineerName: optionalString,
  consultantFirm: optionalString,
  subcontractorRepresentative: optionalString,
  projectManager: optionalString.default("Project Manager"),
  remarks: optionalString,
});

// Document OF/AGA/CON/068: FIDIC Cl. 13.8 Price Adjustment Certificate (Model PA-01)
export const CreatePriceAdjustmentSchema = z.object({
  contractId: stringNonEmpty("Contract"),
  projectId: optionalString,
  ipcRef: stringNonEmpty("IPC Reference"),
  billingMonth: stringNonEmpty("Billing Month"),
  billingMonthEth: optionalString,
  issueDate: optionalDateString("Issue Date"),
  executedWorkValuation: numberCoerce("Executed Work Valuation (Vn)", 0).refine((n) => n > 0, "Executed valuation must be greater than zero"),
  weightFixed: numberCoerce("Fixed Weighting (a)", 0.15),
  weightLabor: numberCoerce("Labor Weighting (b)", 0.20),
  weightFuel: numberCoerce("Fuel Weighting (c)", 0.25),
  weightCement: numberCoerce("Cement Weighting (d)", 0.15),
  weightBitumen: numberCoerce("Bitumen Weighting (e)", 0.10),
  weightSteel: numberCoerce("Steel Weighting (f)", 0.10),
  weightEquipment: numberCoerce("Equipment Weighting (g)", 0.05),
  baseIndexLabor: numberCoerce("Base Labor Index (Lo)", 100),
  baseIndexFuel: numberCoerce("Base Fuel Index (Fo)", 100),
  baseIndexCement: numberCoerce("Base Cement Index (Co)", 100),
  baseIndexBitumen: numberCoerce("Base Bitumen Index (Bo)", 100),
  baseIndexSteel: numberCoerce("Base Steel Index (So)", 100),
  baseIndexEquipment: numberCoerce("Base Equipment Index (Eo)", 100),
  currentIndexLabor: numberCoerce("Current Labor Index (Ln)", 100),
  currentIndexFuel: numberCoerce("Current Fuel Index (Fn)", 100),
  currentIndexCement: numberCoerce("Current Cement Index (Cn)", 100),
  currentIndexBitumen: numberCoerce("Current Bitumen Index (Bn)", 100),
  currentIndexSteel: numberCoerce("Current Steel Index (Sn)", 100),
  currentIndexEquipment: numberCoerce("Current Equipment Index (En)", 100),
  cumulativePrevious: optionalNumberCoerce("Previous Cumulative Escalation", 0).default(0),
  status: optionalString.default("SUBMITTED"),
  engineerRemarks: optionalString,
  contractorQS: optionalString.default("Eng. Dawit Tadesse (Lead Commercial QS)"),
  residentEngineer: optionalString.default("Eng. Fikru Haile (Resident Engineer)"),
  employerRep: optionalString.default("Ato Getachew Molla (ERA / AACRA Director)"),
});

// National Cost Index Bulletin (ESS / CSA)
export const CreatePriceIndexBulletinSchema = z.object({
  periodMonth: stringNonEmpty("Period Month"),
  periodYear: numberCoerce("Period Year", 2026),
  sourceAgency: optionalString.default("Ethiopian Statistics Service (ESS / CSA)"),
  indexLabor: numberCoerce("Labor Index", 100),
  indexFuel: numberCoerce("Fuel Index", 100),
  indexCement: numberCoerce("Cement Index", 100),
  indexBitumen: numberCoerce("Bitumen Index", 100),
  indexSteel: numberCoerce("Steel Index", 100),
  indexEquipment: numberCoerce("Equipment Index", 100),
  consumerPriceIndex: optionalNumberCoerce("CPI", 100),
  remarks: optionalString,
});

// Document OF/AGA/CON/070: Taking-Over Certificate & Substantial Completion Handover (Model TOC-01)
export const CreateTakingOverCertificateSchema = z.object({
  contractId: stringNonEmpty("Contract"),
  projectId: optionalString,
  takingOverScope: stringNonEmpty("Taking-Over Scope").default("WHOLE_WORKS"),
  scopeDescription: stringNonEmpty("Scope Description"),
  sectionChainage: optionalString,
  substantialCompletionDate: validDateString("Substantial Completion Date"),
  completionDateEth: optionalString,
  dnpDays: numberCoerce("DNP Duration in Days", 365).default(365),
  totalCertifiedContractValue: numberCoerce("Total Certified Contract Value", 0).refine((n) => n > 0, "Certified value must be greater than zero"),
  retentionTotalWithheld: numberCoerce("Total Retention Withheld", 0),
  retention50ReleaseSum: numberCoerce("Retention 50% Release Sum", 0),
  status: optionalString.default("COMMITTEE_INSPECTED"),
  handoverNotes: optionalString,
  contractorRepresentative: optionalString.default("Eng. Dawit Tadesse (Project Manager)"),
  supervisingConsultant: optionalString.default("Eng. Fikru Haile (Resident Engineer)"),
  employerRepresentative: optionalString.default("Ato Getachew Molla (ERA / AACRA Director)"),
  authorityRepresentative: optionalString.default("Eng. Mesfin Assefa (Regional Infrastructure Bureau)"),
});

export const CreateSnagItemSchema = z.object({
  takingOverCertificateId: stringNonEmpty("Taking-Over Certificate"),
  itemNo: numberCoerce("Item Number", 1),
  description: stringNonEmpty("Defect / Snag Description"),
  location: stringNonEmpty("Location / Chainage"),
  responsibleTrade: stringNonEmpty("Responsible Trade").default("STRUCTURAL"),
  targetRectificationDate: validDateString("Target Rectification Date"),
  status: optionalString.default("PENDING"),
  remarks: optionalString,
});

// Document OF/AGA/CON/071: Performance Certificate & Final Handover (Model FPC-01 / FIDIC Cl. 11.9)
export const CreatePerformanceCertificateSchema = z.object({
  contractId: stringNonEmpty("Contract"),
  projectId: optionalString,
  takingOverCertificateId: optionalString,
  scopeOfWorks: stringNonEmpty("Scope of Works"),
  takingOverCertNo: optionalString,
  takingOverDate: optionalString,
  dnpExpiryDate: validDateString("DNP Expiry Date"),
  performanceCertDate: validDateString("Performance Certificate Date"),
  performanceCertDateEth: optionalString,
  dnpCompletionCertified: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(true),
  outstandingWorksCompleted: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(true),
  finalContractSum: numberCoerce("Final Contract Sum", 0).refine((n) => n > 0, "Final contract sum must be greater than zero"),
  retention2nd50ReleaseSum: numberCoerce("Final 50% Retention Release Sum", 0),
  cumulativeRetentionReleased: numberCoerce("Total Cumulative Retention Released", 0),
  performanceSecuritySum: numberCoerce("Performance Security Face Value", 0),
  performanceSecurityBank: optionalString.default("Commercial Bank of Ethiopia (CBE)"),
  performanceSecurityRef: optionalString,
  performanceSecurityReleased: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(true),
  claimsDischargeConfirmed: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(true),
  status: optionalString.default("ISSUED_BY_ENGINEER"),
  engineerStatement: optionalString,
  remedialWorksSummary: optionalString,
  contractorRepresentative: optionalString.default("Eng. Dawit Tadesse (Project Manager)"),
  supervisingConsultant: optionalString.default("Eng. Fikru Haile (Chief Resident Engineer)"),
  employerRepresentative: optionalString.default("Ato Getachew Molla (ERA / AACRA Director General)"),
  authorityRepresentative: optionalString.default("Eng. Mesfin Assefa (Regional Infrastructure Auditor)"),
});

// Document OF/AGA/CON/072: Final Payment Certificate & Draft Final Statement (Model FPC-02 / FIDIC Cl. 14.11 & 14.13)
export const CreateFinalPaymentCertificateSchema = z.object({
  contractId: stringNonEmpty("Contract"),
  projectId: optionalString,
  performanceCertificateId: optionalString,
  contractScope: stringNonEmpty("Contract Scope of Works"),
  takingOverCertNo: optionalString,
  performanceCertNo: optionalString,
  statementRef: optionalString.default("DFS-2026-0001"),
  submissionDate: validDateString("Draft Statement Submission Date"),
  certificationDate: validDateString("Final Payment Certification Date"),
  dateEth: optionalString,

  originalContractSum: numberCoerce("Original Contract Sum", 0).refine((n) => n > 0, "Original contract sum must be greater than zero"),
  executedWorksValuation: numberCoerce("Executed Works Valuation", 0).refine((n) => n > 0, "Executed works valuation must be greater than zero"),
  approvedVariationsValuation: numberCoerce("Approved Variations", 0),
  priceAdjustmentValuation: numberCoerce("Price Adjustment (Pn)", 0),
  approvedClaimsValuation: numberCoerce("Approved Claims", 0),
  finalGrossContractSum: numberCoerce("Final Gross Contract Sum", 0).refine((n) => n > 0, "Final gross sum must be greater than zero"),

  totalRetentionWithheld: numberCoerce("Total Retention Withheld", 0),
  retentionReleasedAtTOC: numberCoerce("Retention Released at TOC", 0),
  retentionReleasedAtFPC: numberCoerce("Retention Released at FPC", 0),
  netRetentionDueInFinal: numberCoerce("Net Retention Due in Final", 0),

  previousInterimPayments: numberCoerce("Previous Interim Payments Certified", 0).refine((n) => n >= 0, "Previous payments cannot be negative"),
  advancePaymentRecovered: numberCoerce("Advance Payment Recovered", 0),
  liquidatedDamagesDeduction: numberCoerce("Liquidated Damages", 0),
  contraChargesDeduction: numberCoerce("Contra-charges", 0),
  withholdingTaxDeduction: numberCoerce("Withholding Tax", 0),
  vatAmount: numberCoerce("VAT Amount", 0),
  totalDeductionsCredits: numberCoerce("Total Deductions & Credits", 0),

  finalBalanceDue: numberCoerce("Final Balance Due", 0),
  balancePayableTo: z.enum(["CONTRACTOR", "EMPLOYER"]).default("CONTRACTOR"),

  dischargeSigned: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(true),
  dischargeDate: optionalDateString("Discharge Execution Date"),
  dischargeRef: optionalString.default("DIS-AGA-2026-001"),

  status: optionalString.default("ENGINEER_CERTIFIED"),
  engineerRemarks: optionalString,
  commercialSummary: optionalString,

  contractorRepresentative: optionalString.default("Eng. Dawit Tadesse (Senior Commercial Director)"),
  supervisingConsultant: optionalString.default("Eng. Fikru Haile (Chief Resident Engineer)"),
  employerRepresentative: optionalString.default("Ato Getachew Molla (ERA / AACRA Director General)"),
  auditorRepresentative: optionalString.default("Eng. Mesfin Assefa (Ministry of Infrastructure Auditor)"),
});

// Document OF/AGA/CON/073: Dispute Adjudication Board Referral & Decision (Model DAB-01 / FIDIC Cl. 20.2 - 20.8)
export const CreateDisputeAdjudicationSchema = z.object({
  contractId: stringNonEmpty("Contract"),
  projectId: optionalString,
  claimId: optionalString,

  title: stringNonEmpty("Dispute Subject/Title"),
  disputeType: z.enum([
    "TECHNICAL_VARIATION",
    "TIME_EXTENSION_EOT",
    "FINANCIAL_COMPENSATION",
    "TERMINATION_DEFAULT",
    "ADVERSE_PHYSICAL_CONDITIONS",
    "PRICE_ESCALATION",
  ]).default("ADVERSE_PHYSICAL_CONDITIONS"),
  referralParty: z.enum(["CONTRACTOR", "EMPLOYER"]).default("CONTRACTOR"),

  referralDate: validDateString("Referral Date"),
  referralDateEth: optionalString,
  statutoryDeadline84: optionalDateString("84-Day Statutory Decision Deadline"),

  dabBoardType: z.enum(["SOLE_ADJUDICATOR", "THREE_PERSON_BOARD"]).default("THREE_PERSON_BOARD"),
  chairmanName: stringNonEmpty("DAB Chairman / Sole Adjudicator Name"),
  contractorMember: optionalString,
  employerMember: optionalString,
  adjudicatorFeePerDay: numberCoerce("Adjudicator Fee Per Day", 0),

  claimedAmount: numberCoerce("Claimed Disputed Amount", 0),
  claimedEotDays: numberCoerce("Claimed EOT Days", 0),
  engineerDeterminationAmount: numberCoerce("Engineer Determination Amount", 0),
  engineerDeterminationEot: numberCoerce("Engineer Determination EOT Days", 0),

  hearingDate: optionalDateString("Hearing Date"),
  hearingLocation: optionalString.default("Addis Ababa (AACCSA / Site Office)"),
  dabDecisionDate: optionalDateString("DAB Decision Date"),
  awardedAmount: numberCoerce("DAB Awarded Amount", 0),
  awardedEotDays: numberCoerce("DAB Awarded EOT Days", 0),
  dabDecisionSummary: optionalString,
  interestRate: numberCoerce("Award Interest Rate %", 0),

  nodSubmitted: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(false),
  nodDate: optionalDateString("NOD Date"),
  nodParty: optionalString,
  nodRef: optionalString,
  statutoryNodDeadline28: optionalDateString("28-Day NOD Deadline"),
  amicableSettlementExpiry: optionalDateString("56-Day Amicable Settlement Expiry"),

  arbitrationForum: optionalString,
  arbitrationRef: optionalString,
  arbitrationTribunal: optionalString,
  arbitrationAwardAmount: numberCoerce("Arbitration Award Amount", 0),
  arbitrationAwardEotDays: numberCoerce("Arbitration Award EOT Days", 0),

  status: optionalString.default("IN_ADJUDICATION"),

  contractorRepresentative: optionalString.default("Eng. Dawit Tadesse (Senior Commercial Director)"),
  supervisingConsultant: optionalString.default("Eng. Fikru Haile (Chief Resident Engineer)"),
  employerRepresentative: optionalString.default("Ato Getachew Molla (ERA / AACRA Director General)"),
  adjudicatorSignatory: optionalString.default("Eng. Zewdu Mekonnen (DAB Board Chairman / Chartered Arbitrator)"),
});

// -------------------------------------------------------------
// Domain Schemas: Site Instructions & Directives (FIDIC Cl. 3.3 / SI-01)
// -------------------------------------------------------------
export const CreateSiteInstructionSchema = z.object({
  projectId: stringNonEmpty("Project ID"),
  contractId: optionalString,

  instructionNo: optionalString,
  formCode: optionalString.default("MODEL SI-01"),
  docRef: optionalString.default("OF/AGA/CON/048"),
  issueNo: optionalString.default("01 • 2026"),

  title: stringNonEmpty("Instruction Subject / Title"),
  instructionType: z.enum([
    "TECHNICAL_MODIFICATION",
    "WORK_SUSPENSION",
    "VARIATION_DIRECTIVE",
    "DEFECT_RECTIFICATION",
    "URGENT_SAFETY_HSE",
    "METHOD_STATEMENT_REVISION",
  ]).default("TECHNICAL_MODIFICATION"),
  priority: z.enum(["NORMAL", "HIGH", "URGENT_IMMEDIATE"]).default("NORMAL"),

  issuanceDate: validDateString("Issuance Date"),
  issuanceDateEth: optionalString,
  complianceDeadline: optionalDateString("Compliance Target Date"),
  statutoryConfirmation2Day: optionalDateString("2-Day Confirmation Deadline"),
  isOralConfirmation: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(false),

  locationChainage: stringNonEmpty("Location / Chainage Station"),
  structureElement: stringNonEmpty("Structure Element / Work Item"),
  drawingReferences: optionalString,
  instructionDetails: stringNonEmpty("Instruction Details / Scope of Directive"),

  costImpactType: z.enum([
    "NO_COST_IMPACT",
    "POTENTIAL_ADDITIONAL_COST",
    "POTENTIAL_COST_SAVINGS",
    "ASSESSMENT_PENDING",
  ]).default("ASSESSMENT_PENDING"),
  estimatedCostImpact: numberCoerce("Estimated Cost Impact (ETB)", 0),

  timeImpactType: z.enum([
    "NO_TIME_IMPACT",
    "CRITICAL_PATH_DELAY",
    "TIME_SAVINGS",
    "ASSESSMENT_PENDING",
  ]).default("ASSESSMENT_PENDING"),
  estimatedDelayDays: numberCoerce("Estimated Delay Days", 0),

  status: optionalString.default("ISSUED"),
  linkedVariationOrderRef: optionalString,
  linkedClaimRef: optionalString,

  issuingEngineer: optionalString.default("Eng. Fikru Haile (Resident Engineer / Consultant)"),
  supervisingFirm: optionalString.default("Associated Engineering Consultants (AEC)"),
  contractorRepresentative: optionalString.default("Eng. Dawit Tadesse (Project Manager)"),
  qaQcInspector: optionalString.default("Eng. Yared Tesfaye (Lead QA/QC Engineer)"),
  commercialQsReviewer: optionalString.default("Ato Solomon Kebede (Senior Commercial QS)"),

  acknowledgmentRemarks: optionalString,
  completionNotes: optionalString,
});

export const UpdateSiteInstructionSchema = z.object({
  id: stringNonEmpty("Instruction ID"),
  projectId: stringNonEmpty("Project ID"),
  contractId: optionalString,
  title: stringNonEmpty("Instruction Subject / Title"),
  instructionType: z.enum([
    "TECHNICAL_MODIFICATION",
    "WORK_SUSPENSION",
    "VARIATION_DIRECTIVE",
    "DEFECT_RECTIFICATION",
    "URGENT_SAFETY_HSE",
    "METHOD_STATEMENT_REVISION",
  ]).default("TECHNICAL_MODIFICATION"),
  priority: z.enum(["NORMAL", "HIGH", "URGENT_IMMEDIATE"]).default("NORMAL"),
  issuanceDate: validDateString("Issuance Date"),
  issuanceDateEth: optionalString,
  complianceDeadline: optionalDateString("Compliance Target Date"),
  statutoryConfirmation2Day: optionalDateString("2-Day Confirmation Deadline"),
  isOralConfirmation: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(false),
  locationChainage: stringNonEmpty("Location / Chainage Station"),
  structureElement: stringNonEmpty("Structure Element / Work Item"),
  drawingReferences: optionalString,
  instructionDetails: stringNonEmpty("Instruction Details / Scope of Directive"),
  costImpactType: z.enum([
    "NO_COST_IMPACT",
    "POTENTIAL_ADDITIONAL_COST",
    "POTENTIAL_COST_SAVINGS",
    "ASSESSMENT_PENDING",
  ]).default("ASSESSMENT_PENDING"),
  estimatedCostImpact: numberCoerce("Estimated Cost Impact (ETB)", 0),
  timeImpactType: z.enum([
    "NO_TIME_IMPACT",
    "CRITICAL_PATH_DELAY",
    "TIME_SAVINGS",
    "ASSESSMENT_PENDING",
  ]).default("ASSESSMENT_PENDING"),
  estimatedDelayDays: numberCoerce("Estimated Delay Days", 0),
  status: optionalString.default("ISSUED"),
  linkedVariationOrderRef: optionalString,
  linkedClaimRef: optionalString,
  issuingEngineer: optionalString,
  supervisingFirm: optionalString,
  contractorRepresentative: optionalString,
  qaQcInspector: optionalString,
  commercialQsReviewer: optionalString,
  acknowledgmentRemarks: optionalString,
  completionNotes: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: Subcontract Agreements (Model SUB-01 / OF/AGA/CON/065)
// Fulfills PA-SQA-001 through PA-SQA-006 & CA-CA-015
// -------------------------------------------------------------

export const CreateSubcontractAgreementSchema = z.object({
  projectId: stringNonEmpty("Associated Project"),
  subContractorId: stringNonEmpty("Selected Subcontractor"),
  contractId: optionalString,
  agreementNo: optionalString,
  title: stringNonEmpty("Subcontract Scope & Title"),
  tradeCategory: z.enum([
    "EARTHWORKS_EXCAVATION",
    "REINFORCED_CONCRETE",
    "ASPHALT_SURFACING",
    "STRUCTURAL_STEEL",
    "ELECTRICAL_MEP",
    "FINISHING_MASONRY",
  ]).default("REINFORCED_CONCRETE"),
  scopeOfWork: stringNonEmpty("Detailed Scope of Subcontract Works"),
  locationChainage: optionalString,
  agreementDate: validDateString("Agreement Date"),
  commencedDate: optionalDateString("Commencement Date"),
  completionDeadline: validDateString("Completion Deadline"),
  contractSum: positiveNumberCoerce("Agreed Contract Sum (ETB)"),
  advancePaymentPercent: numberCoerce("Advance Payment %", 15).default(15.0),
  advancePaymentSum: optionalNumberCoerce("Advance Payment Amount (ETB)", 0).default(0),
  advanceGuaranteeRef: optionalString,
  retentionPercent: numberCoerce("Retention Guarantee %", 5).default(5.0),
  defectsLiabilityMonths: numberCoerce("Defects Liability (Months)", 12).default(12),
  performanceBondPercent: numberCoerce("Performance Bond %", 10).default(10.0),
  liquidatedDamagesPerDay: numberCoerce("Daily Delay Penalty (ETB)", 5000).default(5000),
  disputeResolutionMode: z.enum(["DAB_FIDIC_SUB", "ARBITRATION_EIC", "AMICABLE_SETTLEMENT"]).default("DAB_FIDIC_SUB"),
  managingDirectorSign: optionalString.default("Ato Tibebe Zerihun (Managing Director)"),
  commercialDirectorSign: optionalString.default("Eng. Dawit Tadesse (Commercial Director)"),
  subcontractorDirectorSign: optionalString.default("Authorized Subcontractor Managing Director"),
  residentEngineerWitness: optionalString.default("Eng. Fikru Haile (Resident Engineer Witness)"),
  remarks: optionalString,
});

export const UpdateSubcontractAgreementSchema = z.object({
  id: stringNonEmpty("Subcontract Agreement ID"),
  title: stringNonEmpty("Subcontract Scope & Title"),
  tradeCategory: z.enum([
    "EARTHWORKS_EXCAVATION",
    "REINFORCED_CONCRETE",
    "ASPHALT_SURFACING",
    "STRUCTURAL_STEEL",
    "ELECTRICAL_MEP",
    "FINISHING_MASONRY",
  ]).default("REINFORCED_CONCRETE"),
  scopeOfWork: stringNonEmpty("Detailed Scope of Subcontract Works"),
  locationChainage: optionalString,
  agreementDate: validDateString("Agreement Date"),
  commencedDate: optionalDateString("Commencement Date"),
  completionDeadline: validDateString("Completion Deadline"),
  contractSum: positiveNumberCoerce("Agreed Contract Sum (ETB)"),
  advancePaymentPercent: numberCoerce("Advance Payment %", 15).default(15.0),
  advancePaymentSum: optionalNumberCoerce("Advance Payment Amount (ETB)", 0).default(0),
  advanceGuaranteeRef: optionalString,
  retentionPercent: numberCoerce("Retention Guarantee %", 5).default(5.0),
  defectsLiabilityMonths: numberCoerce("Defects Liability (Months)", 12).default(12),
  performanceBondPercent: numberCoerce("Performance Bond %", 10).default(10.0),
  liquidatedDamagesPerDay: numberCoerce("Daily Delay Penalty (ETB)", 5000).default(5000),
  disputeResolutionMode: z.enum(["DAB_FIDIC_SUB", "ARBITRATION_EIC", "AMICABLE_SETTLEMENT"]).default("DAB_FIDIC_SUB"),
  remarks: optionalString,
});

export const CreateSubcontractRateScheduleSchema = z.object({
  agreementId: stringNonEmpty("Subcontract Agreement ID"),
  itemNo: stringNonEmpty("Item / Sr. No"),
  workDescription: stringNonEmpty("Work Description"),
  scopeOfWork: optionalString,
  unit: stringNonEmpty("Unit of Measure"),
  unitRate: positiveNumberCoerce("Unit Rate in ETB"),
  estimatedQuantity: positiveNumberCoerce("Estimated Quantity"),
  remarks: optionalString,
});

export const CreateSubcontractTakeOffSchema = z.object({
  agreementId: stringNonEmpty("Subcontract Agreement ID"),
  sheetNo: stringNonEmpty("Take-off Sheet No"),
  description: stringNonEmpty("Measurement Item Description"),
  locationChainage: optionalString,
  structureElement: optionalString,
  length: positiveNumberCoerce("Length (L) in meters"),
  width: positiveNumberCoerce("Width (W) in meters"),
  height: positiveNumberCoerce("Height (H) in meters"),
  unit: optionalString.default("m3"),
  boqRef: optionalString,
  verifiedBy: optionalString.default("Eng. Yared Tesfaye (Field Quantity Surveyor)"),
});

export const CreateSubcontractEvaluationSchema = z.object({
  agreementId: stringNonEmpty("Subcontract Agreement ID"),
  evalPeriod: stringNonEmpty("Evaluation Period"),
  outputRating: numberCoerce("Output Rating (1-5)", 4).default(4),
  qualityRating: numberCoerce("Quality Rating (1-5)", 4).default(4),
  manpowerAdequacy: z.preprocess((val) => val === "true" || val === true || val === "on", z.boolean()).default(true),
  manpowerRating: numberCoerce("Manpower Rating (1-5)", 4).default(4),
  honestyRating: numberCoerce("Honesty Rating (1-5)", 5).default(5),
  supervisionRating: numberCoerce("Supervision Rating (1-5)", 4).default(4),
  taxComplianceType: z.enum(["VAT_REGISTERED", "TOT_2_PERCENT", "TOT_10_PERCENT", "EXEMPT"]).default("VAT_REGISTERED"),
  evaluatedBy: optionalString.default("Eng. Dawit Tadesse (Project Manager)"),
  approvedBy: optionalString.default("Eng. Fikru Haile (Supervising Engineer)"),
  remarks: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: Material & Asset Disposal (Model MD-01 / OF/AGA/MAT/035)
// Fulfills MM-MD-001 through MM-MD-012, EA-EDP-001 to EA-EDP-003, FA-AD-001 to FA-AD-004
// -------------------------------------------------------------

export const CreateDisposalRecordSchema = z.object({
  itemCategory: z.enum(["CONSUMABLE_MATERIAL", "FIXED_ASSET", "HEAVY_MACHINERY", "FLEET_VEHICLE"]).default("CONSUMABLE_MATERIAL"),
  itemName: stringNonEmpty("Item Name / Description"),
  serialOrPlateNo: optionalString,
  materialItemId: optionalString,
  fixedAssetId: optionalString,
  equipmentId: optionalString,
  vehicleId: optionalString,
  storeId: optionalString,
  projectId: optionalString,
  quantity: positiveNumberCoerce("Quantity for Disposal"),
  uom: optionalString.default("pcs"),
  acquisitionCost: numberCoerce("Acquisition Cost (ETB)", 0).default(0),
  bookValue: numberCoerce("Current Net Book Value (ETB)", 0).default(0),
  conditionReason: z.enum([
    "DAMAGED_BEYOND_REPAIR",
    "OBSOLETE_SURPLUS",
    "UNECONOMICAL_OPERATION",
    "FAILED_INSPECTION",
    "STOLEN_LOST",
    "SCRAP_OFFCUTS",
  ]).default("OBSOLETE_SURPLUS"),
  disposalMethod: z.enum([
    "PUBLIC_AUCTION_SALE",
    "PROJECT_TRANSFER",
    "DISCARD_SCRAP_DESTRUCTION",
    "DONATION",
  ]).default("PUBLIC_AUCTION_SALE"),
  committeeRecommendation: stringNonEmpty("Disposal Committee Recommendation"),
  committeeChairperson: optionalString.default("Ato Dereje Alemu (Disposal Committee Chair)"),
  technicalInspector: optionalString.default("Eng. Yared Tesfaye (Chief Technical Inspector)"),
  financeRepresentative: optionalString.default("Ato Solomon Kebede (Finance Representative)"),
  internalAuditWitness: optionalString.default("W/ro Bethlehem Girma (Internal Audit Witness)"),
  reservePrice: optionalNumberCoerce("Auction Reserve Price (ETB)", 0).default(0),
  realizedSalePrice: optionalNumberCoerce("Realized Sale Price (ETB)", 0).default(0),
  buyerName: optionalString,
  buyerTin: optionalString,
  remarks: optionalString,
});

export const UpdateDisposalRecordSchema = z.object({
  id: stringNonEmpty("Disposal Record ID"),
  conditionReason: optionalString,
  disposalMethod: optionalString,
  committeeRecommendation: stringNonEmpty("Disposal Recommendation"),
  committeeChairperson: optionalString,
  technicalInspector: optionalString,
  financeRepresentative: optionalString,
  internalAuditWitness: optionalString,
  boardApprovalStatus: optionalString,
  reservePrice: optionalNumberCoerce("Reserve Price (ETB)", 0).default(0),
  realizedSalePrice: optionalNumberCoerce("Realized Sale Price (ETB)", 0).default(0),
  buyerName: optionalString,
  buyerTin: optionalString,
  remarks: optionalString,
});

export const UpdateDeliveryLogSchema = z.object({
  id: stringNonEmpty("Delivery Log ID"),
  projectName: optionalString,
  category: optionalString,
  itemDescription: stringNonEmpty("Item Description"),
  unit: stringNonEmpty("Unit"),
  quantity: positiveNumberCoerce("Delivered Quantity"),
  fromSource: optionalString,
  plateNo: optionalString,
  damagedQty: optionalNumberCoerce("Damaged Quantity", 0).default(0),
  shortageQty: optionalNumberCoerce("Shortage Quantity", 0).default(0),
  remarks: optionalString,
  authorizationTier: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: Organizational Hierarchy & Salary Scales (Model OM-01 / OM-02)
// Fulfills HR-OM-001 through HR-OM-017
// -------------------------------------------------------------

export const CreateOrganizationUnitSchema = z.object({
  code: stringNonEmpty("Unit Code"),
  name: stringNonEmpty("Unit English Name"),
  nameAmharic: stringNonEmpty("Unit Amharic Name"),
  unitType: z.enum(["BOARD", "EXECUTIVE_OFFICE", "DIVISION", "DEPARTMENT", "PROJECT_SITE", "SECTION"]).default("DEPARTMENT"),
  parentId: optionalString,
  headPosition: stringNonEmpty("Head Position / Title"),
  headEmployeeName: optionalString,
  totalStaffCount: optionalNumberCoerce("Staff Count", 0).default(0),
  description: optionalString,
});

export const CreateSalaryGradeScaleSchema = z.object({
  gradeCode: stringNonEmpty("Grade Code"),
  gradeName: stringNonEmpty("Grade Name"),
  gradeNameAmharic: stringNonEmpty("Grade Amharic Name"),
  minimumSalary: positiveNumberCoerce("Minimum Salary (ETB)"),
  midpointSalary: positiveNumberCoerce("Midpoint Salary (ETB)"),
  maximumSalary: positiveNumberCoerce("Maximum Salary (ETB)"),
  transportAllowance: optionalNumberCoerce("Transport Allowance (ETB)", 0).default(0),
  housingAllowance: optionalNumberCoerce("Housing Allowance (ETB)", 0).default(0),
  communicationAllowance: optionalNumberCoerce("Communication Allowance (ETB)", 0).default(0),
  minExperienceYears: optionalNumberCoerce("Minimum Years Experience", 0).default(0),
  minimumEducation: stringNonEmpty("Minimum Education Required"),
  competencyProfile: optionalString,
});

// -------------------------------------------------------------
// Domain Schemas: Petty Cash & Site Imprest Floats (Form OF-042 / OF-043)
// -------------------------------------------------------------

export const CreatePettyCashVoucherSchema = z.object({
  imprestFloatId: stringNonEmpty("Site Imprest Float"),
  payeeName: stringNonEmpty("Payee Name"),
  category: z.string().min(1, "Category is required"),
  description: stringNonEmpty("Expense Description"),
  amount: positiveNumberCoerce("Voucher Amount"),
  receiptRef: optionalString,
  paidBy: stringNonEmpty("Paid By (Cashier)"),
  verifiedBy: optionalString,
  approvedBy: optionalString,
});

export const UpdatePettyCashVoucherSchema = z.object({
  payeeName: stringNonEmpty("Payee Name"),
  category: z.string().min(1, "Category is required"),
  description: stringNonEmpty("Expense Description"),
  amount: positiveNumberCoerce("Voucher Amount"),
  receiptRef: optionalString,
  paidBy: optionalString,
  verifiedBy: optionalString,
  approvedBy: optionalString,
});

export const CreateSiteImprestFloatSchema = z.object({
  floatCode: stringNonEmpty("Float Code"),
  projectId: stringNonEmpty("Project Site"),
  custodianName: stringNonEmpty("Custodian Name"),
  custodianPhone: optionalString,
  location: stringNonEmpty("Safe Location"),
  authorizedCeiling: positiveNumberCoerce("Authorized Ceiling (ETB)"),
  lowFloatThreshold: optionalNumberCoerce("Low Float Warning Threshold (ETB)"),
  bankAccountRef: optionalString,
});

export const UpdateSiteImprestFloatSchema = z.object({
  custodianName: stringNonEmpty("Custodian Name"),
  custodianPhone: optionalString,
  location: stringNonEmpty("Safe Location"),
  authorizedCeiling: positiveNumberCoerce("Authorized Ceiling (ETB)"),
  lowFloatThreshold: optionalNumberCoerce("Low Float Warning Threshold (ETB)"),
  bankAccountRef: optionalString,
  status: z.enum(["ACTIVE", "FROZEN", "CLOSED"]).default("ACTIVE"),
});





