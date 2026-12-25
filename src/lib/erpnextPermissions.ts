/**
 * ERPNext-Style Role Permissions Manager, User Data Scopes, Role Profiles
 * & Advanced Workflow States / Safe Condition Evaluator
 */

export const ERPNEXT_PERMISSION_FLAGS = [
  { key: "canSelect", label: "Select", short: "SEL", group: "Core", desc: "Allowed to pick record in link/dropdown fields" },
  { key: "canRead", label: "Read", short: "READ", group: "Core", desc: "View documents & list views" },
  { key: "canWrite", label: "Write", short: "WRIT", group: "Core", desc: "Edit existing draft or permitted fields" },
  { key: "canCreate", label: "Create", short: "CREA", group: "Core", desc: "Create new documents" },
  { key: "canDelete", label: "Delete", short: "DEL", group: "Core", desc: "Delete draft/unlocked records" },
  { key: "canSubmit", label: "Submit", short: "SUB", group: "Lifecycle", desc: "Transition DocStatus 0 (Draft) -> 1 (Submitted)" },
  { key: "canCancel", label: "Cancel", short: "CANC", group: "Lifecycle", desc: "Transition DocStatus 1 (Submitted) -> 2 (Cancelled)" },
  { key: "canAmend", label: "Amend", short: "AMND", group: "Lifecycle", desc: "Clone a cancelled document as a new revision" },
  { key: "canApprove", label: "Approve", short: "APPR", group: "Lifecycle", desc: "Sign off workflow approval steps" },
  { key: "canReport", label: "Report", short: "RPT", group: "Output", desc: "Run analytical reports & summaries" },
  { key: "canExport", label: "Export", short: "EXP", group: "Output", desc: "Export records to Excel / CSV / PDF" },
  { key: "canImport", label: "Import", short: "IMP", group: "Output", desc: "Bulk import records from Excel / CSV" },
  { key: "canPrint", label: "Print", short: "PRNT", group: "Output", desc: "Print official ISO / MoF forms" },
  { key: "canEmail", label: "Email", short: "MAIL", group: "Output", desc: "Email document PDFs externally" },
  { key: "canShare", label: "Share", short: "SHR", group: "Scope", desc: "Share document access with other users" },
  { key: "ifOwner", label: "If Owner", short: "OWN", group: "Scope", desc: "Restrict rule strictly to documents created by user" },
] as const;

export type ErpNextPermFlagKey = (typeof ERPNEXT_PERMISSION_FLAGS)[number]["key"];

export interface ErpDocTypeMeta {
  docType: string;
  label: string;
  amharic: string;
  module: string;
  isSubmittable: boolean;
  sensitiveLevel1?: string;
  executiveLevel2?: string;
  isCustom?: boolean;
}

export const ERP_MODULES = [
  "FINANCE",
  "PROCUREMENT",
  "WAREHOUSE",
  "CONTRACTS",
  "PROJECTS",
  "HR",
  "EQUIPMENT",
  "FLEET",
  "FIXED_ASSETS",
  "GENERAL_SERVICE",
  "HSE",
  "ICT",
  "AUDIT",
  "DOCUMENTS",
  "SYSTEM",
  "CUSTOM",
] as const;

export const ERP_DOCTYPES: ErpDocTypeMeta[] = [
  // ================= FINANCE & TREASURY =================
  { docType: "PaymentVoucher", label: "Payment Voucher (PV)", amharic: "የክፍያ ማዘዣ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Bank Account & Net Payable", executiveLevel2: "GL Posting Override" },
  { docType: "BankCheck", label: "Bank Check & Print", amharic: "የባንክ ቼክ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Cheque Leaf & Reprint Auth", executiveLevel2: "Authorized Signatory" },
  { docType: "ChequeBook", label: "Cheque Book Register", amharic: "የቼክ ደብተር", module: "FINANCE", isSubmittable: false, sensitiveLevel1: "Leaf Range & Custody" },
  { docType: "CheckPrintTemplate", label: "Check Print Template", amharic: "የቼክ ህትመት ቅጽ", module: "FINANCE", isSubmittable: false, sensitiveLevel1: "Field Coordinates" },
  { docType: "CheckReprintRequest", label: "Check Reprint Request", amharic: "የቼክ ዳግም ህትመት ጥያቄ", module: "FINANCE", isSubmittable: true, executiveLevel2: "Approve Reprint" },
  { docType: "JournalEntry", label: "Journal Entry (JV)", amharic: "የሂሳብ መዝገብ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Account Codes & Period Override", executiveLevel2: "Approve Posting" },
  { docType: "Account", label: "Chart of Accounts (GL)", amharic: "የሂሳብ መደብ", module: "FINANCE", isSubmittable: false, sensitiveLevel1: "Control Account Mapping" },
  { docType: "NonInventoryPayment", label: "Non-Inventory Payment", amharic: "ከዕቃ ውጭ ክፍያ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "WHT & Payee TIN" },
  { docType: "WorkAdvanceSettlement", label: "Work Advance Settlement", amharic: "የስራ ቅድመ ክፍያ ማወራረጃ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Unspent Balance Recovery" },
  { docType: "ClientInvoice", label: "Client Invoice (AR)", amharic: "የደንበኛ ደረሰኝ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "VAT & Receivable Aging" },
  { docType: "CashReceiptVoucher", label: "Cash Receipt Voucher (CRV)", amharic: "የገቢ ደረሰኝ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Bank Deposit Ref" },
  { docType: "SiteImprestFloat", label: "Site Imprest Float", amharic: "የሳይት ፔቲ ካሽ ፈንድ", module: "FINANCE", isSubmittable: false, sensitiveLevel1: "Float Ceiling" },
  { docType: "PettyCashVoucher", label: "Petty Cash Voucher (PCV)", amharic: "የፔቲ ካሽ ቫውቸር", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Custodian Approval" },
  { docType: "ImprestReplenishment", label: "Imprest Replenishment", amharic: "የፔቲ ካሽ መሙያ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Audit Verification" },
  { docType: "WithholdingTaxReceipt", label: "Withholding Tax Receipt (WHT)", amharic: "የዊዝሆልዲንግ ታክስ ደረሰኝ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "ERCA TIN & Certificate" },
  { docType: "TaxConfig", label: "Tax & Statutory Config", amharic: "የታክስ እና ህግ ቅንብር", module: "FINANCE", isSubmittable: false, executiveLevel2: "Modify VAT/WHT/Pension Rates" },
  { docType: "BankAccount", label: "Bank Account Master", amharic: "የባንክ ሂሳብ", module: "FINANCE", isSubmittable: false, sensitiveLevel1: "Account Number & Signatories" },
  { docType: "ExchangeRate", label: "FX Exchange Rate", amharic: "የውጭ ምንዛሬ ተመን", module: "FINANCE", isSubmittable: false },
  { docType: "BankReconciliation", label: "Bank Reconciliation", amharic: "የባንክ ማስታረቂያ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Unreconciled Variance" },
  { docType: "Budget", label: "Project Budget", amharic: "የፕሮጀክት በጀት", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Ceiling Revisions" },
  { docType: "FiscalPeriod", label: "Fiscal Period Close", amharic: "የሂሳብ ዘመን መዝጊያ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Reopen Locked Period" },
  { docType: "StoreInventoryClose", label: "Store Inventory Period Close", amharic: "የግምጃ ቤት ዘመን መዝጊያ", module: "FINANCE", isSubmittable: true, sensitiveLevel1: "Valuation Snapshot" },

  // ================= PROCUREMENT & IMPORT/EXPORT =================
  { docType: "PurchaseRequisition", label: "Purchase Requisition (PR)", amharic: "የግዢ መጠየቂያ", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Estimated Budget" },
  { docType: "Quotation", label: "Quotation / RFQ", amharic: "የዋጋ ማወዳደሪያ", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Vendor Evaluation Score" },
  { docType: "PurchaseOrder", label: "Purchase Order (PO)", amharic: "የግዢ ትዕዛዝ", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Unit Prices & Discounts", executiveLevel2: "Above DoA Ceiling" },
  { docType: "Supplier", label: "Approved Vendor", amharic: "አቅራቢ ድርጅት", module: "PROCUREMENT", isSubmittable: false, sensitiveLevel1: "Bank & TIN Details" },
  { docType: "VendorEvaluation", label: "Vendor Evaluation", amharic: "የአቅራቢ ግምገማ", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Scorecard Weighting" },
  { docType: "LetterOfCredit", label: "Letter of Credit (LC)", amharic: "ሌተር ኦፍ ክሬዲት", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "LC Margin & Bank Terms" },
  { docType: "Shipment", label: "Import Shipment & Customs", amharic: "የማጓጓዣና ጉምሩክ", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Duty & Landed Cost" },
  { docType: "CadWeeklyReport", label: "CAD Follow-Up Weekly Report", amharic: "የካድ ሳምንታዊ ሪፖርት", module: "PROCUREMENT", isSubmittable: true, sensitiveLevel1: "Foreign Payment Schedule" },

  // ================= WAREHOUSE / INVENTORY =================
  { docType: "MaterialRequest", label: "Material Request (MR/OF-008)", amharic: "የእቃ መጠየቂያ", module: "WAREHOUSE", isSubmittable: true, sensitiveLevel1: "Cost Allocation" },
  { docType: "InventoryTransaction", label: "Store Voucher (M-19 to M-23)", amharic: "የግምጃ ቤት ቫውቸር", module: "WAREHOUSE", isSubmittable: true, sensitiveLevel1: "Moving Avg Unit Cost" },
  { docType: "DailyDeliveryLog", label: "Daily Delivery Log (OF-033)", amharic: "ዕለታዊ እቃ ርክክብ", module: "WAREHOUSE", isSubmittable: true, sensitiveLevel1: "Delivered Qty & Cost" },
  { docType: "MaterialItem", label: "Item Master", amharic: "የእቃዎች መዝገብ", module: "WAREHOUSE", isSubmittable: false, sensitiveLevel1: "Valuation Rate" },
  { docType: "MaterialCategory", label: "Item Category", amharic: "የእቃ ምድብ", module: "WAREHOUSE", isSubmittable: false },
  { docType: "Store", label: "Warehouse / Store", amharic: "መጋዘን / ግምጃ ቤት", module: "WAREHOUSE", isSubmittable: false },
  { docType: "DisposalRecord", label: "Disposal Board (MD-01)", amharic: "የማስወገጃ ሰነድ", module: "WAREHOUSE", isSubmittable: true, sensitiveLevel1: "Reserve Auction Price" },

  // ================= CONTRACTS & COMMERCIAL =================
  { docType: "Contract", label: "Main Contract Agreement", amharic: "ዋና ውል", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Contract Value & Clauses" },
  { docType: "BidProposal", label: "Bid / Tender Proposal (OF-004)", amharic: "የጨረታ ሰነድ", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Markup & Tender Price" },
  { docType: "SubContractor", label: "Subcontractor Master", amharic: "ንዑስ ተቋራጭ", module: "CONTRACTS", isSubmittable: false, sensitiveLevel1: "TIN & Bank Details" },
  { docType: "SubcontractAgreement", label: "Subcontract Agreement", amharic: "የንዑስ ተቋራጭ ውል", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Rates & Guarantees" },
  { docType: "SubcontractRateSchedule", label: "Subcontract Rate Schedule", amharic: "የንዑስ ተቋራጭ ዋጋ ዝርዝር", module: "CONTRACTS", isSubmittable: false, sensitiveLevel1: "Unit Rates" },
  { docType: "SubcontractTakeOff", label: "Subcontract Take-Off", amharic: "የንዑስ ተቋራጭ ቴክ ኦፍ", module: "CONTRACTS", isSubmittable: true },
  { docType: "SubcontractPerformanceEvaluation", label: "Subcontract Evaluation", amharic: "የንዑስ ተቋራጭ ግምገማ", module: "CONTRACTS", isSubmittable: true },
  { docType: "PaymentCertificate", label: "Subcontractor IPC (OF-042)", amharic: "የንዑስ ተቋራጭ ክፍያ", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Retention & Advance Recovery", executiveLevel2: "Final Settlement" },
  { docType: "VariationOrder", label: "Variation Order (VO)", amharic: "የስራ ለውጥ ትዕዛዝ", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Financial Impact" },
  { docType: "SubcontractorVariationOrder", label: "Subcontractor VO (OF-035)", amharic: "የንዑስ ተቋራጭ የስራ ለውጥ", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Cost Impact" },
  { docType: "BankGuarantee", label: "Bank Guarantee (OF-012)", amharic: "የባንክ ዋስትና", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Guarantee Value & Expiry" },
  { docType: "PriceAdjustmentCertificate", label: "Price Escalation Cert (OF-068)", amharic: "የዋጋ ማስተካከያ ሰርተፍኬት", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Escalation Formula" },
  { docType: "PriceIndexBulletin", label: "Price Index Bulletin", amharic: "የዋጋ መረጃ ቡሌቲን", module: "CONTRACTS", isSubmittable: false },
  { docType: "TakingOverCertificate", label: "Taking-Over Certificate (OF-054)", amharic: "ጊዜያዊ ርክክብ", module: "CONTRACTS", isSubmittable: true },
  { docType: "SnagListItem", label: "DLP Snag List Item", amharic: "የጥገና ዝርዝር", module: "CONTRACTS", isSubmittable: false },
  { docType: "PerformanceCertificate", label: "Performance Certificate (OF-066)", amharic: "የስራ አፈጻጸም ማረጋገጫ", module: "CONTRACTS", isSubmittable: true },
  { docType: "FinalPaymentCertificate", label: "Final Payment Cert (OF-072)", amharic: "የመጨረሻ ክፍያ ሰርተፍኬት", module: "CONTRACTS", isSubmittable: true, executiveLevel2: "Final Account Sign-Off" },
  { docType: "ContractClaim", label: "Contract Claim (OF-045)", amharic: "የውል ይገባኛል ጥያቄ", module: "CONTRACTS", isSubmittable: true, sensitiveLevel1: "Quantum & EOT" },
  { docType: "DisputeAdjudication", label: "Dispute Adjudication (OF-073)", amharic: "የክርክር ውሳኔ", module: "CONTRACTS", isSubmittable: true, executiveLevel2: "Arbitration Terms" },
  { docType: "SubcontractorRetentionAccount", label: "Retention Account", amharic: "የሪቴንሽን ሂሳብ", module: "CONTRACTS", isSubmittable: false, sensitiveLevel1: "Held Balance" },
  { docType: "RetentionReleaseCertificate", label: "Retention Release Cert (OF-065)", amharic: "የሪቴንሽን መልቀቂያ", module: "CONTRACTS", isSubmittable: true },
  { docType: "RetentionBankGuarantee", label: "Retention Bank Guarantee", amharic: "የሪቴንሽን ባንክ ዋስትና", module: "CONTRACTS", isSubmittable: true },
  { docType: "SubcontractorAdvanceAccount", label: "Advance Account", amharic: "የቅድመ ክፍያ ሂሳብ", module: "CONTRACTS", isSubmittable: false, sensitiveLevel1: "Unamortized Balance" },
  { docType: "AdvanceAmortizationRecovery", label: "Advance Recovery (OF-038)", amharic: "የቅድመ ክፍያ ተመላሽ", module: "CONTRACTS", isSubmittable: true },
  { docType: "AdvanceBankGuarantee", label: "Advance Bank Guarantee", amharic: "የቅድመ ክፍያ ባንክ ዋስትና", module: "CONTRACTS", isSubmittable: true },
  { docType: "SubcontractorContraCharge", label: "Contra-Charge (OF-056)", amharic: "የተቃራኒ ክፍያ", module: "CONTRACTS", isSubmittable: true },
  { docType: "SubcontractorDelayPenalty", label: "Delay Penalty (OF-058)", amharic: "የመዘግየት ቅጣት", module: "CONTRACTS", isSubmittable: true },
  { docType: "SubcontractorFinalAccount", label: "Subcontract Final Account", amharic: "የንዑስ ተቋራጭ የመጨረሻ ሂሳብ", module: "CONTRACTS", isSubmittable: true, executiveLevel2: "Final Settlement" },

  // ================= PROJECTS & ENGINEERING =================
  { docType: "Project", label: "Project Master", amharic: "የፕሮጀክት መዝገብ", module: "PROJECTS", isSubmittable: false, sensitiveLevel1: "Contract Value & Margin" },
  { docType: "ProjectPhase", label: "Project Phase / WBS", amharic: "የፕሮጀክት ምዕራፍ", module: "PROJECTS", isSubmittable: false },
  { docType: "ProjectAssignment", label: "Project Team Assignment", amharic: "የፕሮጀክት ቡድን ምደባ", module: "PROJECTS", isSubmittable: false },
  { docType: "Task", label: "Project Task / Milestone", amharic: "የፕሮጀክት ስራ", module: "PROJECTS", isSubmittable: false },
  { docType: "BoqItem", label: "BOQ & Cost Breakdown", amharic: "ቢኦኪው እና ዋጋ", module: "PROJECTS", isSubmittable: false, sensitiveLevel1: "Unit Rate & Markup" },
  { docType: "CostCategory", label: "Cost Category", amharic: "የወጪ ምድብ", module: "PROJECTS", isSubmittable: false },
  { docType: "ActualCost", label: "Actual Project Cost", amharic: "እውነተኛ የፕሮጀክት ወጪ", module: "PROJECTS", isSubmittable: false, sensitiveLevel1: "Variance Exposure" },
  { docType: "LaborResource", label: "Labor Cost Resource", amharic: "የሰው ሃይል ወጪ", module: "PROJECTS", isSubmittable: false },
  { docType: "MaterialResource", label: "Material Cost Resource", amharic: "የእቃ ወጪ", module: "PROJECTS", isSubmittable: false },
  { docType: "EquipmentResource", label: "Equipment Cost Resource", amharic: "የማሽነሪ ወጪ", module: "PROJECTS", isSubmittable: false },
  { docType: "SiteMeasurementSheet", label: "Measurement Sheet (OF-035)", amharic: "የመለኪያ ወረቀት", module: "PROJECTS", isSubmittable: true, sensitiveLevel1: "Certified Quantity" },
  { docType: "SiteDailyDiary", label: "Site Daily Diary (OF-005)", amharic: "ዕለታዊ የሳይት ማስታወሻ", module: "PROJECTS", isSubmittable: true },
  { docType: "SiteInstruction", label: "Site Instruction (OF-028)", amharic: "የሳይት መመሪያ", module: "PROJECTS", isSubmittable: true },
  { docType: "ProgressReport", label: "Progress Report", amharic: "የስራ እድገት ሪፖርት", module: "PROJECTS", isSubmittable: true },
  { docType: "QualityInspection", label: "Quality / Lab Test (OF-014/019)", amharic: "የጥራት ምርመራ", module: "PROJECTS", isSubmittable: true },
  { docType: "ProjectClosure", label: "Project Closure", amharic: "የፕሮጀክት መዝጊያ", module: "PROJECTS", isSubmittable: true, executiveLevel2: "Closure Sign-Off" },
  { docType: "SnagItem", label: "Project Snag Item", amharic: "የጥገና ነጥብ", module: "PROJECTS", isSubmittable: false },

  // ================= HR & PAYROLL =================
  { docType: "Employee", label: "Employee Master", amharic: "የሰራተኞች መዝገብ", module: "HR", isSubmittable: false, sensitiveLevel1: "Basic Salary & Pension Settings", executiveLevel2: "TIN / Bank / Disciplinary" },
  { docType: "PayrollRecord", label: "Payroll Run & Sheet (OF-014)", amharic: "የደመወዝ ዝርዝር", module: "HR", isSubmittable: true, sensitiveLevel1: "Gross, OT, Tax, Pension & Net", executiveLevel2: "Approve & Lock Payroll" },
  { docType: "TimeSheet", label: "Monthly Timesheet & OT (OF-015)", amharic: "ወርሃዊ ሰዓትና ትርፍ ሰዓት", module: "HR", isSubmittable: true, sensitiveLevel1: "Overtime Multipliers" },
  { docType: "PerDiemClaim", label: "Per Diem / Allowance Claim", amharic: "የውሎ አበል ጥያቄ", module: "HR", isSubmittable: true, sensitiveLevel1: "Allowance Rate" },
  { docType: "PersonnelAction", label: "Personnel Action / Rehire", amharic: "የሰራተኛ እርምጃ", module: "HR", isSubmittable: true, sensitiveLevel1: "Salary Adjustment" },
  { docType: "OfficialLetter", label: "Official HR Letter", amharic: "ይፋዊ የሰው ሃይል ደብዳቤ", module: "HR", isSubmittable: true },
  { docType: "LeaveRequest", label: "Leave Request (OF-017)", amharic: "የእረፍት ጥያቄ", module: "HR", isSubmittable: true },
  { docType: "AnnualLeaveRoster", label: "Annual Leave Roster (AL-01)", amharic: "ዓመታዊ እረፍት መርሃግብር", module: "HR", isSubmittable: true },
  { docType: "EmployeeLoan", label: "Employee Loan (OF-016)", amharic: "የሰራተኛ ብድር", module: "HR", isSubmittable: true, sensitiveLevel1: "Installment Schedule" },
  { docType: "EmployeeLoanRepayment", label: "Loan Repayment Entry", amharic: "የብድር ክፍያ መመዝገቢያ", module: "HR", isSubmittable: true },
  { docType: "DisciplinaryRecord", label: "Disciplinary Case (OF-018)", amharic: "የዲሲፕሊን እርምጃ", module: "HR", isSubmittable: true, sensitiveLevel1: "Penalty Details" },
  { docType: "ClearanceRecord", label: "Exit & Clearance (EC-01/OF-019)", amharic: "የመውጫ ክሊራንስ", module: "HR", isSubmittable: true },
  { docType: "DailyWorker", label: "Daily Manpower Registry", amharic: "የቀን ሰራተኛ", module: "HR", isSubmittable: false, sensitiveLevel1: "Daily Wage Rate" },
  { docType: "DailyManpowerReport", label: "Daily Manpower Report (DMR-01)", amharic: "የቀን ሰራተኞች ሪፖርት", module: "HR", isSubmittable: true },
  { docType: "DailyWorkerAttendance", label: "Daily Worker Attendance", amharic: "የቀን ሰራተኛ መገኘት", module: "HR", isSubmittable: true },
  { docType: "JobPosting", label: "Recruitment Job Posting", amharic: "የስራ ማስታወቂያ", module: "HR", isSubmittable: true },
  { docType: "Applicant", label: "Job Applicant", amharic: "አመልካች", module: "HR", isSubmittable: false, sensitiveLevel1: "Interview Score" },
  { docType: "TrainingSession", label: "Training Session", amharic: "የስልጠና መርሃግብር", module: "HR", isSubmittable: false },
  { docType: "PerformanceReview", label: "Performance Review", amharic: "የስራ አፈጻጸም ግምገማ", module: "HR", isSubmittable: true, sensitiveLevel1: "Appraisal Rating" },
  { docType: "PassportRecord", label: "Passport & Travel Docs", amharic: "ፓስፖርት መዝገብ", module: "HR", isSubmittable: false, sensitiveLevel1: "ID / Passport Number" },
  { docType: "ReimbursementRequest", label: "Staff Reimbursement", amharic: "የወጪ መተኪያ ጥያቄ", module: "HR", isSubmittable: true },
  { docType: "AirlineTicket", label: "Airline Ticket Booking", amharic: "የአየር ትኬት", module: "HR", isSubmittable: true },
  { docType: "Department", label: "Department Master", amharic: "መምሪያ", module: "HR", isSubmittable: false },
  { docType: "Division", label: "Division Master", amharic: "ክፍል", module: "HR", isSubmittable: false },
  { docType: "JobPosition", label: "Job Position Master", amharic: "የስራ መደብ", module: "HR", isSubmittable: false },
  { docType: "SalaryGrade", label: "Salary Grade & Scale", amharic: "የደመወዝ እርከን", module: "HR", isSubmittable: false, sensitiveLevel1: "Pay Scale Ranges" },
  { docType: "WorkLocation", label: "Branch / Work Location", amharic: "የስራ ቦታ", module: "HR", isSubmittable: false },
  { docType: "EmployeeGroup", label: "Employee Group", amharic: "የሰራተኛ ቡድን", module: "HR", isSubmittable: false },
  { docType: "EmployeeDocType", label: "Employee Document Type", amharic: "የሰራተኛ ሰነድ አይነት", module: "HR", isSubmittable: false },
  { docType: "DisciplinaryType", label: "Disciplinary Category", amharic: "የዲሲፕሊን አይነት", module: "HR", isSubmittable: false },

  // ================= HEAVY EQUIPMENT & MAINTENANCE =================
  { docType: "Equipment", label: "Equipment Master Register", amharic: "የማሽነሪዎች መዝገብ", module: "EQUIPMENT", isSubmittable: false, sensitiveLevel1: "Book Value & Status" },
  { docType: "EquipmentDeployment", label: "Equipment Deployment (OF-002)", amharic: "የማሽነሪ ስምሪት", module: "EQUIPMENT", isSubmittable: true },
  { docType: "EquipmentShiftLog", label: "Equipment Shift Log", amharic: "የማሽነሪ ፈረቃ መዝገብ", module: "EQUIPMENT", isSubmittable: true },
  { docType: "EquipmentRentalAgreement", label: "Rented Machineries Agreement", amharic: "የማሽነሪ ኪራይ ውል", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Agreed Op/Idle/Slab Rates" },
  { docType: "MachineryTimeRegister", label: "Daily Time Utilization", amharic: "ዕለታዊ የስራ ሰዓት", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Lock & Void Register" },
  { docType: "LessorAdvancePayment", label: "Lessor Advance Payment", amharic: "የአከራይ ቅድመ ክፍያ", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Recovery Terms" },
  { docType: "RentedMachineryPaymentRequest", label: "Monthly Rental Payment", amharic: "ወርሃዊ የኪራይ ክፍያ", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "VAT/TOT, WHT & CPV Post" },
  { docType: "EquipmentPaymentCertificate", label: "Equipment Payment Cert (EPC/OF-016)", amharic: "የማሽነሪ ክፍያ ሰርተፍኬት", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Certified Hours & Amount" },
  { docType: "JobCard", label: "Maintenance Job Card (OF-018)", amharic: "የጥገና ስራ ካርድ", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Parts & Outsourced Cost" },
  { docType: "MaintenanceLog", label: "Maintenance History Log", amharic: "የጥገና ታሪክ", module: "EQUIPMENT", isSubmittable: false },
  { docType: "EquipmentBreakdownReport", label: "Breakdown Report (OF-012)", amharic: "የብልሽት ሪፖርት", module: "EQUIPMENT", isSubmittable: true },
  { docType: "SparePartDailyExpense", label: "Spare Part Expense (OF-025)", amharic: "የመለዋወጫ ዕለታዊ ወጪ", module: "EQUIPMENT", isSubmittable: true },
  { docType: "MaintenanceRequisition", label: "Maintenance Requisition (OF-022)", amharic: "የጥገና መጠየቂያ", module: "EQUIPMENT", isSubmittable: true },
  { docType: "ExternalRepairOrder", label: "External Repair Order (OF-027)", amharic: "የውጭ ጥገና ትዕዛዝ", module: "EQUIPMENT", isSubmittable: true, sensitiveLevel1: "Vendor Cost" },
  { docType: "WorkshopToolControl", label: "Workshop Tool Control", amharic: "የወርክሾፕ መሳሪያ ቁጥጥር", module: "EQUIPMENT", isSubmittable: false },
  { docType: "CannibalizationRecord", label: "Cannibalization Record (OF-030)", amharic: "የመለዋወጫ ዝውውር", module: "EQUIPMENT", isSubmittable: true },
  { docType: "PreventiveMaintenanceSchedule", label: "PM Schedule (OF-074)", amharic: "መከላከያ ጥገና መርሃግብር", module: "EQUIPMENT", isSubmittable: false },
  { docType: "EquipmentAccident", label: "Equipment Accident (OF-077)", amharic: "የማሽነሪ አደጋ", module: "EQUIPMENT", isSubmittable: true },
  { docType: "EquipmentTireLog", label: "Equipment Tire Log", amharic: "የጎማ መዝገብ", module: "EQUIPMENT", isSubmittable: false },
  { docType: "EquipmentAuxiliaryRental", label: "Auxiliary Rental", amharic: "ተጨማሪ ኪራይ", module: "EQUIPMENT", isSubmittable: true },

  // ================= FLEET & FUEL =================
  { docType: "Vehicle", label: "Fleet Vehicle Master", amharic: "የተሽከርካሪ መዝገብ", module: "FLEET", isSubmittable: false },
  { docType: "Driver", label: "Driver Master", amharic: "የሾፌር መዝገብ", module: "FLEET", isSubmittable: false },
  { docType: "TripLog", label: "Fleet Dispatch & Trip Log (OF-008)", amharic: "የጉዞ ትዕዛዝና መዝገብ", module: "FLEET", isSubmittable: true },
  { docType: "ServiceVehicleRoster", label: "Service Vehicle Roster", amharic: "የአገልግሎት መኪና ዝርዝር", module: "FLEET", isSubmittable: false },
  { docType: "FuelBowser", label: "Fuel Bowser Master", amharic: "የነዳጅ ቦውዘር", module: "FLEET", isSubmittable: false },
  { docType: "FuelIntakeRecord", label: "Fuel Intake Record", amharic: "የነዳጅ ገቢ", module: "FLEET", isSubmittable: true },
  { docType: "FuelDispenseLog", label: "Fuel Dispense Log (OF-025)", amharic: "የነዳጅ ስርጭት", module: "FLEET", isSubmittable: true, sensitiveLevel1: "Dipstick Reconciliation" },
  { docType: "FuelDipstickReconciliation", label: "Fuel Dipstick Reconciliation", amharic: "የነዳጅ ልኬት ማስታረቂያ", module: "FLEET", isSubmittable: true },

  // ================= FIXED ASSETS =================
  { docType: "FixedAsset", label: "Fixed Asset Register (OF-032)", amharic: "ቋሚ ንብረት መዝገብ", module: "FIXED_ASSETS", isSubmittable: false, sensitiveLevel1: "Acquisition & Depreciation" },
  { docType: "FixedAssetTransfer", label: "Fixed Asset Transfer", amharic: "የቋሚ ንብረት ዝውውር", module: "FIXED_ASSETS", isSubmittable: true },
  { docType: "FixedAssetMaintenance", label: "Fixed Asset Maintenance", amharic: "የቋሚ ንብረት ጥገና", module: "FIXED_ASSETS", isSubmittable: true },

  // ================= GENERAL SERVICE & FACILITIES =================
  { docType: "FacilityRequest", label: "Facility Service Request (OF-001)", amharic: "የፋሲሊቲ ጥያቄ", module: "GENERAL_SERVICE", isSubmittable: true },
  { docType: "UtilityBill", label: "Utility Bill Record", amharic: "የአገልግሎት ክፍያ", module: "GENERAL_SERVICE", isSubmittable: true },
  { docType: "ServiceStaff", label: "General Service Staff", amharic: "የአጠቃላይ አገልግሎት ሰራተኛ", module: "GENERAL_SERVICE", isSubmittable: false },
  { docType: "ShiftAssignment", label: "Guard / Service Shift Assignment", amharic: "የፈረቃ ምደባ", module: "GENERAL_SERVICE", isSubmittable: false },

  // ================= HSE & HEALTH =================
  { docType: "SafetyIncident", label: "HSE Incident Report (OF-071)", amharic: "የደህንነት አደጋ ሪፖርት", module: "HSE", isSubmittable: true },
  { docType: "ToolboxTalkRecord", label: "Toolbox Talk Record", amharic: "የደህንነት ውይይት", module: "HSE", isSubmittable: true },
  { docType: "HazardObservationCard", label: "Hazard Observation Card", amharic: "የአደጋ ምልከታ ካርድ", module: "HSE", isSubmittable: true },
  { docType: "DailyPpeAudit", label: "Daily PPE Audit", amharic: "ዕለታዊ የPPE ኦዲት", module: "HSE", isSubmittable: true },
  { docType: "HealthFacility", label: "Health Facility Master", amharic: "የጤና ተቋም", module: "HSE", isSubmittable: false },
  { docType: "MedicalClaim", label: "Medical Claim (OF-002)", amharic: "የህክምና ወጪ ጥያቄ", module: "HSE", isSubmittable: true, sensitiveLevel1: "Reimbursement Cap" },

  // ================= ICT OPERATIONS =================
  { docType: "IctTicket", label: "ICT Helpdesk Ticket (OF-001)", amharic: "የአይቲ ድጋፍ ቲኬት", module: "ICT", isSubmittable: true },
  { docType: "IctAsset", label: "ICT Asset Register", amharic: "የአይቲ ንብረት", module: "ICT", isSubmittable: false },
  { docType: "IctMaintenanceJob", label: "ICT Maintenance Job", amharic: "የአይቲ ጥገና", module: "ICT", isSubmittable: true },
  { docType: "IctInventoryItem", label: "ICT Inventory Item", amharic: "የአይቲ እቃ", module: "ICT", isSubmittable: false },
  { docType: "IctStockReceipt", label: "ICT Stock Receipt", amharic: "የአይቲ እቃ ገቢ", module: "ICT", isSubmittable: true },
  { docType: "IctStockIssue", label: "ICT Stock Issue", amharic: "የአይቲ እቃ ወጪ", module: "ICT", isSubmittable: true },
  { docType: "IctInstallation", label: "ICT Installation Record", amharic: "የአይቲ ዝርጋታ", module: "ICT", isSubmittable: true },

  // ================= AUDIT & DOCUMENTS =================
  { docType: "AuditPlan", label: "Internal Audit Plan", amharic: "የውስጥ ኦዲት እቅድ", module: "AUDIT", isSubmittable: true },
  { docType: "AuditFinding", label: "Internal Audit / NCR (OF-014)", amharic: "የኦዲት ግኝት", module: "AUDIT", isSubmittable: true },
  { docType: "DocumentRecord", label: "Controlled Document Vault", amharic: "የሰነድ ማህደር", module: "DOCUMENTS", isSubmittable: true },
  { docType: "Document", label: "Project / General Attachment", amharic: "ተያያዥ ሰነድ", module: "DOCUMENTS", isSubmittable: false },

  // ================= SYSTEM & GOVERNANCE =================
  { docType: "User", label: "User Account Management", amharic: "የተጠቃሚ መለያ", module: "SYSTEM", isSubmittable: false, executiveLevel2: "Password Reset & Deactivate" },
  { docType: "Role", label: "Role & Permission Manager", amharic: "ሚናዎችና ፈቃዶች", module: "SYSTEM", isSubmittable: false, executiveLevel2: "System Governance Override" },
  { docType: "Permission", label: "Custom Permission Keys", amharic: "ብጁ ፈቃድ ቁልፎች", module: "SYSTEM", isSubmittable: false, executiveLevel2: "Define Custom Action Keys" },
  { docType: "DocTypePermissionRule", label: "DocType Permission Matrix", amharic: "የሰነድ ፈቃድ ማትሪክስ", module: "SYSTEM", isSubmittable: false, executiveLevel2: "Matrix Governance" },
  { docType: "UserDataScope", label: "User Data Scopes", amharic: "የውሂብ ገደብ", module: "SYSTEM", isSubmittable: false, executiveLevel2: "Row-Level Security" },
  { docType: "RoleProfile", label: "Role Profiles (Bundles)", amharic: "የሚና ጥቅሎች", module: "SYSTEM", isSubmittable: false },
  { docType: "ApprovalWorkflowDefinition", label: "Workflow Definitions", amharic: "የፍቃድ ሂደት", module: "SYSTEM", isSubmittable: false, executiveLevel2: "Publish Active Versions" },
  { docType: "ApprovalWorkflowInstance", label: "Approval Queue Instances", amharic: "የፍቃድ ጥያቄዎች", module: "SYSTEM", isSubmittable: false },
  { docType: "ApprovalDelegation", label: "Approval Delegations", amharic: "የውክልና ስምምነት", module: "SYSTEM", isSubmittable: true },
  { docType: "CompanySetting", label: "Company & Print Settings", amharic: "የድርጅት ቅንብር", module: "SYSTEM", isSubmittable: false, executiveLevel2: "TIN / Letterhead / DB Config" },
  { docType: "AuditLog", label: "Immutable Audit Logs", amharic: "የኦዲት መዝገብ", module: "SYSTEM", isSubmittable: false },
  { docType: "SystemAlert", label: "System Alerts & Notifications", amharic: "የሲስተም ማስጠንቀቂያዎች", module: "SYSTEM", isSubmittable: false },
  { docType: "ApiToken", label: "API Tokens", amharic: "የኤፒአይ ቶከን", module: "SYSTEM", isSubmittable: false, executiveLevel2: "Revoke / Mint Keys" },
  { docType: "WebhookEndpoint", label: "Webhook Endpoints", amharic: "ዌብሁክ", module: "SYSTEM", isSubmittable: false },
];

/**
 * Merges built-in ERP_DOCTYPES with any custom DocTypes saved by System Admin in DB rules.
 */
export function mergeDocTypesWithCustom(
  existingRules: Array<{ docType: string; module: string }>
): ErpDocTypeMeta[] {
  const known = new Set(ERP_DOCTYPES.map((d) => d.docType));
  const custom: ErpDocTypeMeta[] = [];
  const seenCustom = new Set<string>();
  for (const r of existingRules) {
    if (!known.has(r.docType) && !seenCustom.has(r.docType)) {
      seenCustom.add(r.docType);
      custom.push({
        docType: r.docType,
        label: r.docType.replace(/([a-z])([A-Z])/g, "$1 $2"),
        amharic: "ብጁ ሰነድ",
        module: r.module || "CUSTOM",
        isSubmittable: true,
        isCustom: true,
      });
    }
  }
  return [...ERP_DOCTYPES, ...custom];
}

export const ALLOW_SCOPE_DOCTYPES = [
  { value: "Project", label: "Project (Site Restriction)" },
  { value: "Department", label: "Department" },
  { value: "WorkLocation", label: "Branch / Work Location" },
  { value: "Store", label: "Warehouse / Store" },
  { value: "CostCategory", label: "Cost Category" },
] as const;

export interface WorkflowStateNode {
  state: string;
  docStatus: 0 | 1 | 2; // 0 = Draft, 1 = Submitted, 2 = Cancelled
  style: "slate" | "blue" | "amber" | "purple" | "emerald" | "rose";
  allowEditRole: string;
  isFinal?: boolean;
  isReject?: boolean;
}

export interface WorkflowTransitionRule {
  state: string;
  action: "Submit" | "Review" | "Check" | "Approve" | "Reject" | "Return" | "Cancel" | "Escalate" | "Request Info";
  nextState: string;
  allowedRole: string;
  condition: string; // e.g. "amount >= 50000" or ""
  requireComment?: boolean;
  requireAttachment?: boolean;
  selfApprovalBlock?: boolean;
}

export function getDefaultStatesFromSteps(
  steps: Array<{ stepName: string; requiredRoleCode?: string | null; stepNumber?: number }>
): WorkflowStateNode[] {
  const states: WorkflowStateNode[] = [
    { state: "Draft", docStatus: 0, style: "slate", allowEditRole: "ALL" },
  ];
  steps.forEach((s, idx) => {
    const label = idx === steps.length - 1 ? `Pending Final Approval` : `Pending ${s.stepName.slice(0, 22)}`;
    states.push({
      state: label,
      docStatus: 0,
      style: idx === steps.length - 1 ? "purple" : idx % 2 === 0 ? "amber" : "blue",
      allowEditRole: s.requiredRoleCode || "ROLE_SYS_ADMIN",
    });
  });
  states.push({ state: "Approved", docStatus: 1, style: "emerald", allowEditRole: "ROLE_SYS_ADMIN", isFinal: true });
  states.push({ state: "Returned", docStatus: 0, style: "amber", allowEditRole: "ALL" });
  states.push({ state: "Rejected", docStatus: 2, style: "rose", allowEditRole: "ROLE_SYS_ADMIN", isFinal: true, isReject: true });
  return states;
}

export function getDefaultTransitionsFromSteps(
  steps: Array<{ stepName: string; requiredRoleCode?: string | null; minAmount?: number | null; maxAmount?: number | null }>
): WorkflowTransitionRule[] {
  const states = getDefaultStatesFromSteps(steps);
  const pendingStates = states.slice(1, 1 + steps.length);
  const rules: WorkflowTransitionRule[] = [];

  if (pendingStates.length === 0) {
    return [
      { state: "Draft", action: "Submit", nextState: "Approved", allowedRole: "ROLE_SYS_ADMIN", condition: "", selfApprovalBlock: true },
    ];
  }

  rules.push({
    state: "Draft",
    action: "Submit",
    nextState: pendingStates[0].state,
    allowedRole: "ALL",
    condition: "",
  });

  pendingStates.forEach((ps, idx) => {
    const step = steps[idx];
    const nextState = idx === pendingStates.length - 1 ? "Approved" : pendingStates[idx + 1].state;
    const condParts: string[] = [];
    if (step.minAmount && step.minAmount > 0) condParts.push(`amount >= ${step.minAmount}`);
    if (step.maxAmount && step.maxAmount > 0) condParts.push(`amount <= ${step.maxAmount}`);

    rules.push({
      state: ps.state,
      action: idx === pendingStates.length - 1 ? "Approve" : "Check",
      nextState,
      allowedRole: step.requiredRoleCode || "ROLE_SYS_ADMIN",
      condition: condParts.join(" AND "),
      selfApprovalBlock: true,
    });
    rules.push({
      state: ps.state,
      action: "Return",
      nextState: "Returned",
      allowedRole: step.requiredRoleCode || "ROLE_SYS_ADMIN",
      condition: "",
      requireComment: true,
    });
    rules.push({
      state: ps.state,
      action: "Reject",
      nextState: "Rejected",
      allowedRole: step.requiredRoleCode || "ROLE_SYS_ADMIN",
      condition: "",
      requireComment: true,
    });
  });

  rules.push({
    state: "Returned",
    action: "Submit",
    nextState: pendingStates[0].state,
    allowedRole: "ALL",
    condition: "",
  });

  return rules;
}

export function safeParseStatesJson(
  raw: string | null | undefined,
  fallbackSteps: Array<{ stepName: string; requiredRoleCode?: string | null; stepNumber: number }>
): WorkflowStateNode[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }
  return getDefaultStatesFromSteps(fallbackSteps);
}

export function safeParseTransitionsJson(
  raw: string | null | undefined,
  fallbackSteps: Array<{ stepName: string; requiredRoleCode?: string | null; minAmount?: number | null; maxAmount?: number | null }>
): WorkflowTransitionRule[] {
  if (raw) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    } catch {}
  }
  return getDefaultTransitionsFromSteps(fallbackSteps);
}

/**
 * Safe deterministic condition evaluator — NEVER uses eval() or new Function().
 * Supports clauses joined by AND / OR:
 *   amount >= 50000 AND department == 'FINANCE'
 *   category IN ['FUEL', 'MAINTENANCE']
 */
export function evaluateConditionExpression(
  expression: string | null | undefined,
  ctx: Record<string, string | number | boolean | null | undefined>
): { matched: boolean; reason: string } {
  const expr = (expression || "").trim();
  if (!expr) return { matched: true, reason: "Always applies (no condition)" };

  const orGroups = expr.split(/\s+OR\s+/i);
  for (const orGroup of orGroups) {
    const andClauses = orGroup.split(/\s+AND\s+/i);
    let allPassed = true;
    const reasons: string[] = [];

    for (const rawClause of andClauses) {
      const clause = rawClause.trim().replace(/^\(|\)$/g, "");
      if (!clause) continue;

      // IN operator: field IN ['A', 'B']
      const inMatch = clause.match(/^([a-zA-Z0-9_]+)\s+IN\s+\[(.+)\]$/i);
      if (inMatch) {
        const field = inMatch[1];
        const items = inMatch[2].split(",").map((s) => s.trim().replace(/^['"]|['"]$/g, "").toLowerCase());
        const actual = String(ctx[field] ?? "").toLowerCase();
        const ok = items.includes(actual);
        if (!ok) allPassed = false;
        reasons.push(`${field}("${actual}") IN [${items.join(",")}] => ${ok ? "TRUE" : "FALSE"}`);
        continue;
      }

      // Comparison: field op value
      const cmpMatch = clause.match(/^([a-zA-Z0-9_]+)\s*(>=|<=|!=|==|>|<|=)\s*(.+)$/);
      if (cmpMatch) {
        const field = cmpMatch[1];
        const op = cmpMatch[2];
        const rhsRaw = cmpMatch[3].trim().replace(/^['"]|['"]$/g, "");
        const lhsVal = ctx[field];
        const rhsNum = Number(rhsRaw);
        const lhsNum = Number(lhsVal);
        const numericMode = !isNaN(rhsNum) && !isNaN(lhsNum) && rhsRaw !== "" && lhsVal !== "" && lhsVal !== null && lhsVal !== undefined;

        let ok = false;
        if (numericMode) {
          if (op === ">=") ok = lhsNum >= rhsNum;
          else if (op === "<=") ok = lhsNum <= rhsNum;
          else if (op === ">") ok = lhsNum > rhsNum;
          else if (op === "<") ok = lhsNum < rhsNum;
          else if (op === "==" || op === "=") ok = lhsNum === rhsNum;
          else if (op === "!=") ok = lhsNum !== rhsNum;
        } else {
          const lStr = String(lhsVal ?? "").toLowerCase();
          const rStr = rhsRaw.toLowerCase();
          if (op === "==" || op === "=") ok = lStr === rStr;
          else if (op === "!=") ok = lStr !== rStr;
        }

        if (!ok) allPassed = false;
        reasons.push(`${field}(${lhsVal ?? "null"}) ${op} ${rhsRaw} => ${ok ? "TRUE" : "FALSE"}`);
      } else {
        reasons.push(`Unrecognized clause "${clause}" (ignored)`);
      }
    }

    if (allPassed) {
      return { matched: true, reason: reasons.join(" AND ") || "Matched" };
    }
  }

  return { matched: false, reason: `Did not satisfy: ${expr}` };
}

export const DEFAULT_ROLE_PROFILE_SPECS = [
  {
    code: "PROF_EXEC_BOARD",
    name: "Executive Leadership Profile",
    category: "EXECUTIVE",
    description: "Executive oversight and L4–L5 authorization across Finance, Commercial, Contracts, and Operations.",
    roleCodes: ["ROLE_FIN_DIR", "ROLE_COMM_DIR"],
  },
  {
    code: "PROF_FINANCE_CTRL",
    name: "Finance & Treasury Controller",
    category: "MANAGEMENT",
    description: "Accounts payable, bank checks, GL journals, VAT/WHT declarations, budgets, and payroll disbursement.",
    roleCodes: ["ROLE_FIN_DIR", "ROLE_FIN_ACC"],
  },
  {
    code: "PROF_COMMERCIAL",
    name: "Commercial & Contracts Profile",
    category: "MANAGEMENT",
    description: "Subcontractor IPCs, variations, claims, guarantees, and commercial contract administration.",
    roleCodes: ["ROLE_COMM_DIR", "ROLE_CON_MGR"],
  },
  {
    code: "PROF_PROJECT_OPS",
    name: "Site Project Operations Profile",
    category: "OPERATIONAL",
    description: "Project management, site measurements, daily diaries, material requisitions, and equipment deployment.",
    roleCodes: ["ROLE_PMO_MGR", "ROLE_ENG_RES"],
  },
  {
    code: "PROF_PROCUREMENT_SC",
    name: "Procurement & Supply Chain Profile",
    category: "OPERATIONAL",
    description: "Purchase requisitions, RFQ comparison, purchase orders, vendor management, and MoF 19–23 store controls.",
    roleCodes: ["ROLE_PRC_MGR", "ROLE_PRC_OFF", "ROLE_SCM_MGR", "ROLE_SCM_STR"],
  },
  {
    code: "PROF_EQP_FLEET",
    name: "Equipment & Fleet Operations Profile",
    category: "OPERATIONAL",
    description: "Machinery master, rented agreements, daily time utilization, maintenance job cards, and fuel bowsers.",
    roleCodes: ["ROLE_EQP_DIR", "ROLE_EQP_WRK", "ROLE_FLT_DSP"],
  },
  {
    code: "PROF_HR_PAYROLL",
    name: "HR & Payroll Administration Profile",
    category: "MANAGEMENT",
    description: "Employee master, attendance, daily manpower, personnel actions, flexible pension, and monthly payroll.",
    roleCodes: ["ROLE_HRM_DIR"],
  },
  {
    code: "PROF_HSE_COMPLIANCE",
    name: "HSE & Environmental Safety Profile",
    category: "COMPLIANCE",
    description: "Safety incidents (OF-071), toolbox talks, PPE audits, and occupational medical claims.",
    roleCodes: ["ROLE_HSE_MGR"],
  },
  {
    code: "PROF_AUDIT_COMP",
    name: "Internal Audit & Compliance Profile",
    category: "COMPLIANCE",
    description: "Read-only enterprise audit access, SoD inspection, NCR findings, and controlled document vault.",
    roleCodes: ["ROLE_AUD_INT"],
  },
] as const;

export function buildDefaultMatrixRuleForRole(role: {
  id: string;
  code: string | null;
  category: string;
  approvalLevel: number;
  canApprove: boolean;
}, doc: ErpDocTypeMeta) {
  const code = (role.code || "").toUpperCase();
  const isSysAdmin = code === "ROLE_SYS_ADMIN" || role.category === "SYSTEM";
  const isAuditor = code === "ROLE_AUD_INT" || code.includes("AUDITOR");
  const isExec = role.approvalLevel >= 4 || role.category === "EXECUTIVE";

  const moduleOwnerMatch =
    (code === "ROLE_FIN_DIR" && (doc.module === "FINANCE" || doc.module === "FIXED_ASSETS")) ||
    (code === "ROLE_FIN_ACC" && (doc.module === "FINANCE" || doc.module === "FIXED_ASSETS") && !["TaxConfig", "FiscalPeriod"].includes(doc.docType)) ||
    (code === "ROLE_PRC_MGR" && (doc.module === "PROCUREMENT" || doc.docType === "MaterialRequest")) ||
    (code === "ROLE_PRC_OFF" && doc.module === "PROCUREMENT" && !["Supplier", "VendorEvaluation", "LetterOfCredit"].includes(doc.docType)) ||
    (code === "ROLE_SCM_MGR" && (doc.module === "WAREHOUSE" || doc.module === "FIXED_ASSETS" || doc.docType === "PurchaseRequisition")) ||
    (code === "ROLE_SCM_STR" && doc.module === "WAREHOUSE" && doc.docType !== "DisposalRecord") ||
    (code === "ROLE_EQP_DIR" && (doc.module === "EQUIPMENT" || doc.module === "FLEET" || doc.docType === "FixedAsset")) ||
    (code === "ROLE_EQP_WRK" && ["JobCard", "Equipment", "MaintenanceLog", "EquipmentBreakdownReport", "SparePartDailyExpense", "MaintenanceRequisition", "WorkshopToolControl", "PreventiveMaintenanceSchedule", "EquipmentTireLog", "MachineryTimeRegister"].includes(doc.docType)) ||
    (code === "ROLE_FLT_DSP" && (doc.module === "FLEET" || doc.docType === "MachineryTimeRegister" || doc.docType === "EquipmentDeployment")) ||
    (code === "ROLE_HRM_DIR" && (doc.module === "HR" || doc.module === "GENERAL_SERVICE")) ||
    (code === "ROLE_HSE_MGR" && doc.module === "HSE") ||
    (code === "ROLE_COMM_DIR" && doc.module === "CONTRACTS") ||
    (code === "ROLE_CON_MGR" && doc.module === "CONTRACTS") ||
    (code === "ROLE_PMO_MGR" && (doc.module === "PROJECTS" || doc.docType === "MaterialRequest" || doc.docType === "PurchaseRequisition" || doc.docType === "DailyManpowerReport")) ||
    (code === "ROLE_ENG_RES" && (doc.module === "PROJECTS" || doc.docType === "MaterialRequest" || doc.docType === "MachineryTimeRegister" || doc.docType === "DailyDeliveryLog"));

  if (isSysAdmin) {
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: true,
      canCreate: true,
      canDelete: true,
      canSubmit: doc.isSubmittable,
      canCancel: doc.isSubmittable,
      canAmend: doc.isSubmittable,
      canApprove: true,
      canReport: true,
      canExport: true,
      canImport: true,
      canPrint: true,
      canEmail: true,
      canShare: true,
      ifOwner: false,
    };
  }

  if (isAuditor) {
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: doc.module === "AUDIT",
      canCreate: doc.module === "AUDIT",
      canDelete: false,
      canSubmit: doc.module === "AUDIT",
      canCancel: false,
      canAmend: false,
      canApprove: doc.module === "AUDIT",
      canReport: true,
      canExport: true,
      canImport: false,
      canPrint: true,
      canEmail: false,
      canShare: false,
      ifOwner: false,
    };
  }

  if (moduleOwnerMatch) {
    const isApproverRole = doc.isSubmittable && role.canApprove;
    const isSodApproverOnly =
      (code === "ROLE_PRC_MGR" && doc.docType === "PurchaseOrder") ||
      (code === "ROLE_FIN_DIR" && doc.docType === "JournalEntry");
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: isSodApproverOnly ? false : true,
      canCreate: isSodApproverOnly ? false : true,
      canDelete: isSodApproverOnly ? false : role.approvalLevel >= 3,
      canSubmit: isSodApproverOnly ? false : doc.isSubmittable,
      canCancel: doc.isSubmittable && role.approvalLevel >= 4,
      canAmend: isSodApproverOnly ? false : doc.isSubmittable,
      canApprove: isApproverRole,
      canReport: true,
      canExport: role.approvalLevel >= 2,
      canImport: isSodApproverOnly ? false : role.approvalLevel >= 3,
      canPrint: true,
      canEmail: role.approvalLevel >= 2,
      canShare: role.approvalLevel >= 3,
      ifOwner: role.approvalLevel === 1 && !["ROLE_SCM_STR", "ROLE_FLT_DSP"].includes(code),
    };
  }

  if (isExec) {
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: false,
      canCreate: false,
      canDelete: false,
      canSubmit: false,
      canCancel: doc.isSubmittable && role.approvalLevel >= 5,
      canAmend: false,
      canApprove: doc.isSubmittable && role.canApprove,
      canReport: true,
      canExport: true,
      canImport: false,
      canPrint: true,
      canEmail: true,
      canShare: true,
      ifOwner: false,
    };
  }

  // Operational roles always get Read + Select on Documents vault
  if (doc.docType === "DocumentRecord") {
    return {
      roleId: role.id,
      docType: doc.docType,
      module: doc.module,
      permLevel: 0,
      canSelect: true,
      canRead: true,
      canWrite: false,
      canCreate: false,
      canDelete: false,
      canSubmit: false,
      canCancel: false,
      canAmend: false,
      canApprove: false,
      canReport: false,
      canExport: false,
      canImport: false,
      canPrint: true,
      canEmail: false,
      canShare: false,
      ifOwner: false,
    };
  }

  return null;
}
