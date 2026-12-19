export interface SerializedDailyWorker {
  id: string;
  workerCode: string;
  fullName: string;
  fullNameAmharic: string | null;
  phone: string | null;
  nationalId: string | null;
  trade: string;
  skillLevel: string;
  department: string;
  location: string;
  projectId: string | null;
  projectName: string | null;
  dailyWageRate: number;
  overtimeHourlyRate: number;
  hireDate: string;
  status: string;
  notes: string | null;
  totalDaysWorked?: number;
  totalEarnedWage?: number;
}

export interface SerializedDailyWorkerAttendance {
  id: string;
  workerId: string;
  workerCode: string;
  workerName: string;
  trade: string;
  workDate: string; // ISO string
  workDateKey: string; // YYYY-MM-DD
  projectId: string | null;
  projectName: string | null;
  location: string;
  department: string;
  attendanceStatus: string;
  approvedDays: number;
  regularHours: number;
  otHours: number;
  dailyRateApplied: number;
  overtimeHourlyRate: number;
  calculatedWage: number;
  approvalStatus: string;
  approvedBy: string | null;
  approvedAt: string | null;
  remarks: string | null;
}

export const DAILY_WORKER_TRADES = [
  "Daily Laborer (የቀን ሠራተኛ)",
  "Mason (ግንበኛ)",
  "Carpenter / Formwork (አናጢ)",
  "Bar Bender / Steel Fixer (ፈረጃዮ)",
  "Plasterer (ለሳኝ)",
  "Painter (ቀለም ቀቢ)",
  "Electrician Helper (የኤሌክትሪክ ረዳት)",
  "Plumber Helper (የቧንቧ ረዳት)",
  "Foreman / Gang Leader (ፎርማን)",
  "Excavation / Earthwork Crew",
  "Concrete Mixer Crew",
  "Site Guard / Cleaner",
];

export const DAILY_WORKER_DEPARTMENTS = [
  "Site Operations",
  "Civil Engineering & Structural Works",
  "Finishing & Masonry Works",
  "Earthworks & Road Construction",
  "Concrete & Batching Crew",
  "Equipment & Fleet Support",
  "Camp & Site Logistics",
];

export interface DailyWorkerExcelImportRow {
  rowNumber: number;
  workerCode?: string;
  fullName: string;
  fullNameAmharic?: string | null;
  phone?: string | null;
  nationalId?: string | null;
  trade: string;
  skillLevel: string;
  department: string;
  location: string;
  projectCodeOrName?: string | null;
  dailyWageRate: number;
  overtimeHourlyRate?: number;
  hireDate?: string | null;
  notes?: string | null;
}

