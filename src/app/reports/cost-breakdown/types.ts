export interface LabourBreakdownItem {
  trade: string;
  no: number | null;
  hours: number | null;
  wage: number | null;
  amount: number | null;
}

export interface MaterialBreakdownItem {
  desc: string;
  unit: string | null;
  qty: number | null;
  rate: number | null;
  amount: number | null;
}

export interface EquipmentBreakdownItem {
  desc: string;
  days: number | null;
  no: number | null;
  hours: number | null;
  rate: number | null;
  amount: number | null;
}

export interface CostBreakdownLineItem {
  id: string;
  category: string;
  itemNo: string;
  description: string;
  unit: string;
  rate: number;
  qty: number;
  revenue: number;
  duration: number | null;
  startDate: string | null;
  endDate: string | null;
  labour: LabourBreakdownItem[];
  material: MaterialBreakdownItem[];
  equipment: EquipmentBreakdownItem[];
  totalBudget: number;
  pl: number;
  marginPercent: number;
  status: "PROFIT" | "LOSS";
  projectId?: string;
  projectName?: string;
}

export interface CategoryGroup {
  id: string;
  title: string;
  totalRevenue: number;
  totalBudget: number;
  totalPl: number;
  marginPercent: number;
  items: CostBreakdownLineItem[];
}

export interface CostBreakdownSummary {
  totalRevenue: number;
  totalBudget: number;
  totalPl: number;
  marginPercent: number;
  status: "PROFIT" | "LOSS";
  categoryCount: number;
  itemCount: number;
  profitCount: number;
  lossCount: number;
}
