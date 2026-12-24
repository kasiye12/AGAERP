export interface DumpSlabItem {
  id?: string;
  serNo: number;
  fromKm: number;
  toKm: number;
  ratePerM3Km: number;
}

export interface SerializedOpMgtAgreement {
  id: string;
  agreementNo: string;
  manualRefNo: string | null;
  agreementDate: string;
  agreementDateEth: string;
  agreementType: string;
  vendorOrCustomerName: string;
  ownerNameAmharic: string | null;
  vendorOrCustomerTin: string | null;
  licenceType: "VAT" | "TOT" | "None" | string;
  location: string | null;
  contactPhone: string | null;
  contactPerson: string | null;
  projectId: string | null;
  projectName: string | null;
  projectCode: string | null;
  equipmentId: string | null;
  equipmentName: string;
  plateNumber: string;
  category: string;
  mfgYear: number | null;
  makeModel: string | null;
  kmHrReading: number;
  capacityM3Hp: string | null;
  fuelFilledLiters: number;
  contractDuration: string | null;
  status: string;
  minHourPerDay: number;
  fuelMode: string;
  operatorName: string | null;
  agreedHourlyRate: number;
  idleHourlyRate: number;
  agreedDailyRate: number;
  nightDailyRate: number;
  gasOilRate: number;
  gasOilSubsidyUnitAmt: number;
  termsAndConditions: string | null;
  preparedBy: string;
  checkedBy: string | null;
  isVoid: boolean;
  isLocked: boolean;
  isChecked: boolean;
  dumpTruckSlabs: DumpSlabItem[];
  createdAt: string;
}

export interface SerializedTimeRegisterLine {
  id?: string;
  rowOrder: number;
  agreementId: string | null;
  equipmentId: string | null;
  equipType: string;
  plateNo: string;
  firstHalfStart: string;
  firstHalfEnd: string;
  secondHalfStart: string;
  secondHalfEnd: string;
  workedHrs: number;
  idleHrs: number;
  idleReason: string;
  downHrs: number;
  downReason: string;
  engineInitial: number;
  engineFinal: number;
  engineDiff: number;
  fuelLtrs: number;
  hrKmReading: number;
  operator1stHalf: string;
  operator2ndHalf: string;
  typeOfWork: string;
  remarks: string;
}

export interface SerializedTimeRegister {
  id: string;
  refNo: string;
  projectId: string | null;
  projectName: string | null;
  gcDate: string;
  ethDate: string;
  shift: "Day" | "Night" | string;
  timeFormat: "ETH_12" | "HR_24" | string;
  isVoid: boolean;
  isLocked: boolean;
  isChecked: boolean;
  preparedBy: string | null;
  checkedBy: string | null;
  approvedBy: string | null;
  remarks: string | null;
  lines: SerializedTimeRegisterLine[];
  createdAt: string;
}

export interface SerializedLessorAdvance {
  id: string;
  refNo: string;
  issueDate: string;
  issueDateEth: string;
  agreementId: string | null;
  lessorName: string;
  equipType: string;
  plateNo: string;
  projectId: string | null;
  projectName: string | null;
  advanceAmount: number;
  returnDate: string | null;
  returnDateEth: string | null;
  isVoid: boolean;
  isLocked: boolean;
  isChecked: boolean;
  remark: string | null;
  preparedBy: string | null;
  checkedBy: string | null;
  approvedBy: string | null;
  receivedBy: string | null;
  createdAt: string;
}

export interface SerializedIssuedMaterial {
  id?: string;
  issueDate: string;
  issueDateEth: string;
  sivOrVoucherNo: string;
  itemDescription: string;
  unit: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  costCategory: "MATERIAL" | "MISCELLANEOUS" | string;
  remarks: string;
}

export interface SerializedMonthlyPaymentRequest {
  id: string;
  requestNo: string;
  contractNo: string | null;
  manualRefNo: string | null;
  contractDateEth: string | null;
  cpvNo: string | null;
  agreementId: string | null;
  projectId: string | null;
  projectName: string | null;
  lessorName: string;
  tinNo: string | null;
  licenceType: "VAT" | "TOT" | "None" | string;
  plateNo: string;
  equipType: string;
  dateFrom: string;
  dateFromEth: string;
  dateTo: string;
  dateToEth: string;
  opHrs: number;
  idleHrs: number;
  downHrs: number;
  opRate: number;
  idleRate: number;
  amountOpHrs: number;
  amountIdleHrs: number;
  workExecutedTotal: number;
  advanceTaken: number;
  totalLessAdvance: number;
  taxRatePercent: number;
  vatOrTotAmount: number;
  invoiceFromCustomer: number;
  applyWht: boolean;
  whtRatePercent: number;
  withholdingTax: number;
  issuedMaterialsCost: number;
  miscellaneousCosts: number;
  netPayment: number;
  invoiceToCustomer: number;
  remark: string | null;
  checkedBy: string | null;
  approvedBy: string | null;
  authorizedBy: string | null;
  status: string;
  isVoid: boolean;
  isLocked: boolean;
  issuedMaterials: SerializedIssuedMaterial[];
  createdAt: string;
}

export interface SimpleProjectOption {
  id: string;
  code: string;
  name: string;
  location: string | null;
}

export interface SimpleEmployeeOption {
  id: string;
  employeeCode: string;
  fullName: string;
  position: string | null;
}
