export interface EmployeeExcelImportRow {
  rowNumber: number;
  employeeCode?: string;
  firstName: string;
  lastName: string;
  nameAmharic?: string | null;
  gender?: string | null;
  dateOfBirth?: string | null;
  hireDate?: string | null;
  division?: string | null;
  department: string;
  departmentAmharic?: string | null;
  position: string;
  positionAmharic?: string | null;
  employmentType: "PERMANENT" | "TEMPORARY" | "APPRENTICE";
  basicSalary: number;
  location?: string | null;
  projectCodeOrName?: string | null;
  grade?: string | null;
  scale?: string | null;
  tinNumber?: string | null;
  pensionId?: string | null;
  bankAccount?: string | null;
  maritalStatus?: string | null;
  educationLevel?: string | null;
  fieldOfStudy?: string | null;
  emergencyContact?: string | null;
  isPensionExempt?: boolean;
  employeePensionRate?: number;
  employerPensionRate?: number;
  retirementAge?: number;
}

export interface EmployeeExcelImportResult {
  success: boolean;
  message: string;
  importedCount: number;
  updatedCount: number;
  skippedCount: number;
  errors: string[];
}
