"use client";

import { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Wrench,
  Trash2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Package,
  Activity,
  Calendar,
  ShieldCheck,
  Truck,
  Cpu,
  ArrowLeft,
  Settings2,
  Search,
  Filter,
  Download,
  Printer,
  Sparkles,
  Zap,
  Gauge,
  Layers,
  Check,
  UserCheck,
  FileSpreadsheet,
  Flame,
  ShieldAlert,
  Fuel,
  Droplets,
  HardHat,
  FileText,
} from "lucide-react";
import {
  OpenJobCardButton,
  JobCardActions,
  ViewJobCardModal,
  EditJobCardModal,
  DeleteJobCardButton,
} from "./MaintenanceModals";
import {
  LogBreakdownButton,
  ResolveBreakdownModal,
  LogSparePartExpenseButton,
  CreateMaintenanceRequisitionButton,
  CheckoutToolButton,
  ReturnToolButton,
  CreateExternalRepairOrderButton,
  CreateCannibalizationRequestButton,
  CreatePMScheduleEntryButton,
} from "./EAMDModals";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { parsePartsList, formatPartsListSummary, computeTotalEstPrice } from "@/lib/cannibalizationUtils";
import {
  updateMaintenanceRequisitionStatus,
  deleteMaintenanceRequisition,
  updateExternalRepairOrderStatus,
  deleteExternalRepairOrder,
} from "./eamd-actions";
import { JobCardModal, JobCardData } from "@/components/common/JobCardModal";
import { ApprovalStatusBadge } from "@/components/common/ApprovalStatusBadge";
import { useCompanySettings } from "@/components/common/useCompanySettings";
import {
  buildStyledExcelXml,
  downloadStyledExcelFile,
  ExcelColumnDef,
} from "@/lib/styledExcelExport";

export interface SerializedJobCard {
  id: string;
  jobNumber: string;
  equipmentId: string | null;
  vehicleId: string | null;
  issueDate: string;
  complaint: string;
  serviceType: string;
  mechanicName: string | null;
  status: string;
  completionDate: string | null;
  partsCost?: number | null;
  laborCost?: number | null;
  outsourcedCost?: number | null;
  totalCost?: number | null;
  paymentStatus?: string | null;
  paymentReference?: string | null;
  paymentMethod?: string | null;
  equipment: {
    id: string;
    equipmentCode: string;
    name: string;
    category: string;
    plateNumber: string | null;
    status: string;
    ownershipRole?: "OWNED" | "HIRED_IN" | "HIRED_OUT";
    activeRentalAgreement?: {
      id: string;
      agreementNo: string;
      agreementType: "HIRED_IN" | "HIRED_OUT";
      vendorOrCustomerName: string;
      vendorOrCustomerTin?: string | null;
      agreedHourlyRate: number;
      fuelMode: string;
    } | null;
  } | null;
  vehicle: {
    id: string;
    plateNumber: string;
    make: string;
    model: string;
    status: string;
  } | null;
  serviceInputs: Array<{
    id: string;
    description: string;
    quantityUsed: number;
    materialId: string | null;
    material: {
      id: string;
      code: string;
      name: string;
      category: string;
      uom: string;
      unitCost: number;
    } | null;
  }>;
}

export interface SerializedBreakdownReport {
  id: string;
  reportNo: string;
  category: string;
  equipmentType: string;
  plateNo: string;
  downDate: string;
  downDateStr?: string | null;
  reasonOfDown: string;
  actionTaken: string;
  location: string;
  repairStatus: string;
  finishedDate?: string | null;
  remarks?: string | null;
}

export interface SerializedSparePartExpense {
  id: string;
  reportName: string;
  equipmentType: string;
  equipmentPlate: string;
  sparePartName: string;
  poNo?: string | null;
  unit: string;
  quantity: number;
  unitCost: number;
  totalCostWithVat: number;
  supplier: string;
  expenseDate: string;
  expenseDateEth?: string | null;
}

export interface SerializedPMSchedule {
  id: string;
  formDocNo: string;
  scheduleCategory: string;
  itemNo: number;
  equipmentType: string;
  make?: string | null;
  model?: string | null;
  plateOrSerialNo: string;
  serialNo?: string | null;
  location?: string | null;
  lastServiceReading: number;
  lastServiceDate?: string | null;
  lastServiceType?: string | null;
  nextServiceReading: number;
  nextServiceType?: string | null;
  currentReading: number;
  currentReadingDate?: string | null;
  remainingReading: number;
  serviceStatus: string;
  remarks?: string | null;
}

export interface SerializedMaintenanceReq {
  id: string;
  formDocNo: string;
  workOrderNo: string;
  requisitionDate: string;
  recipient?: string | null;
  equipmentType: string;
  plateOrCode: string;
  meterReading: number;
  requiredMaintenance: string;
  driverOrOperatorName?: string | null;
  verifiedByName?: string | null;
  approvedByName?: string | null;
  dateIn?: string | null;
  dateOut?: string | null;
  maintenancePerformed?: string | null;
  sparePartsReplaced?: string | null;
  additionalRemarks?: string | null;
  mechanicName?: string | null;
  handoverToName?: string | null;
  status: string;
}

export interface SerializedExternalOrder {
  id: string;
  formDocNo: string;
  orderNo: string;
  orderDate: string;
  recipient?: string | null;
  makeAndModel?: string | null;
  engineNo?: string | null;
  chassisNo?: string | null;
  plateNo: string;
  maintenanceScope: string;
  outsourceGarageName?: string | null;
  requestedBy?: string | null;
  approvedBy?: string | null;
  inspectedBy?: string | null;
  authorizedBy?: string | null;
  estimatedCost: number;
  actualCost: number;
  status: string;
}

export interface SerializedToolControl {
  id: string;
  formDocNo: string;
  assignedWorkstation: string;
  toolType: string;
  toolCode?: string | null;
  recipientEmployee: string;
  borrowedDate: string;
  returnedDate?: string | null;
  inspectionRemarks?: string | null;
  status: string;
}

export interface SerializedCannibalization {
  id: string;
  formDocNo: string;
  requestNo: string;
  requestDate: string;
  fromEquipmentType: string;
  fromEquipmentMake?: string | null;
  fromModel?: string | null;
  fromPlateNo: string;
  fromAssignedSite?: string | null;
  fromEquipmentStatus?: string | null;
  toEquipmentType: string;
  toEquipmentMake?: string | null;
  toModel?: string | null;
  toPlateNo: string;
  toAssignedSite?: string | null;
  toEquipmentStatus?: string | null;
  partsListJson?: string | null;
  reasonOfCannibalization: string;
  requestedByName?: string | null;
  approvedByName?: string | null;
  authorizationComment?: string | null;
  status: string;
}

export interface EquipmentOption {
  id: string;
  name: string;
  code: string;
  plateNumber?: string | null;
  category?: string;
  status?: string;
  ownershipRole?: "OWNED" | "HIRED_IN" | "HIRED_OUT";
  activeAgreementNo?: string | null;
  vendorOrCustomerName?: string | null;
}

export interface VehicleOption {
  id: string;
  plateNumber: string;
  model: string;
  make?: string;
  status?: string;
}

export interface MaterialOption {
  id: string;
  code?: string;
  name: string;
  category?: string;
  unit: string;
  unitCost?: number;
  partNumber?: string | null;
  quantityOnHand: number;
}

export interface MaintenanceClientViewProps {
  initialJobCards: SerializedJobCard[];
  equipmentList: EquipmentOption[];
  vehicleList: VehicleOption[];
  materialList: MaterialOption[];
  totalEquipmentCount: number;
  totalVehicleCount: number;
  breakdownReports: SerializedBreakdownReport[];
  sparePartExpenses: SerializedSparePartExpense[];
  pmSchedules: SerializedPMSchedule[];
  maintenanceReqs: SerializedMaintenanceReq[];
  externalOrders: SerializedExternalOrder[];
  toolControls: SerializedToolControl[];
  cannibalizationRecords: SerializedCannibalization[];
}

export default function MaintenanceClientView({
  initialJobCards,
  equipmentList,
  vehicleList,
  materialList,
  totalEquipmentCount,
  totalVehicleCount,
  breakdownReports = [],
  sparePartExpenses = [],
  pmSchedules = [],
  maintenanceReqs = [],
  externalOrders = [],
  toolControls = [],
  cannibalizationRecords = [],
}: MaintenanceClientViewProps) {
  const settings = useCompanySettings();
  const router = useRouter();
  const [isMutating, startMutation] = useTransition();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [serviceTypeFilter, setServiceTypeFilter] = useState("ALL");
  const [assetTypeFilter, setAssetTypeFilter] = useState("ALL");
  const [ownershipRoleFilter, setOwnershipRoleFilter] = useState("ALL");
  const [mechanicFilter, setMechanicFilter] = useState("ALL");
  const [breakdownCategoryFilter, setBreakdownCategoryFilter] = useState("ALL");
  const [resolvingReport, setResolvingReport] = useState<SerializedBreakdownReport | null>(null);
  const [activeTab, setActiveTab] = useState<
    | "orders"
    | "breakdowns"
    | "spare_parts"
    | "pm_schedule"
    | "requisitions"
    | "external_orders"
    | "cannibalization"
    | "tools"
    | "intervals"
    | "parts"
    | "crew"
  >("orders");
  const [selectedJobCard, setSelectedJobCard] = useState<JobCardData | null>(null);

  const openJobCardDocument = (card: SerializedJobCard) => {
    const jobCardData: JobCardData = {
      id: card.id,
      jobNumber: card.jobNumber,
      issueDate: card.issueDate,
      completionDate: card.completionDate,
      serviceType: card.serviceType,
      complaint: card.complaint,
      mechanicName: card.mechanicName,
      status: card.status,
      equipment: card.equipment
        ? {
            id: card.equipment.id,
            equipmentCode: card.equipment.equipmentCode,
            name: card.equipment.name,
            category: card.equipment.category,
            plateNumber: card.equipment.plateNumber,
          }
        : null,
      vehicle: card.vehicle
        ? {
            id: card.vehicle.id,
            plateNumber: card.vehicle.plateNumber,
            make: card.vehicle.make,
            model: card.vehicle.model,
          }
        : null,
      serviceInputs: (card.serviceInputs || []).map((input) => ({
        id: input.id,
        description: input.description,
        quantityUsed: Number(input.quantityUsed),
        material: input.material
          ? {
              id: input.material.id,
              code: input.material.code,
              name: input.material.name,
              category: input.material.category,
              uom: input.material.uom,
              unitCost: Number(input.material.unitCost),
            }
          : null,
      })),
      workshopLocation: "Kality Central Heavy Equipment Workshop (Depot-01)",
      partsCost: card.partsCost,
      laborCost: card.laborCost,
      outsourcedCost: card.outsourcedCost,
      totalCost: card.totalCost,
      paymentStatus: card.paymentStatus,
      paymentReference: card.paymentReference,
      paymentMethod: card.paymentMethod,
      preparedBy: {
        name: "Yared Tolessa",
        title: "Senior Workshop Superintendent",
        date: card.issueDate ? String(card.issueDate).substring(0, 10) : undefined,
      },
      storekeeper: {
        name: "Biruk Hailu",
        title: "Central Spare Parts Storekeeper",
        date: card.issueDate ? String(card.issueDate).substring(0, 10) : undefined,
      },
      operator: {
        name: card.mechanicName || "Assigned Heavy Duty Mechanic",
        title: "Lead Mechanic / Diagnostician",
        date: card.completionDate ? String(card.completionDate).substring(0, 10) : undefined,
      },
      approvedBy: {
        name: "Eng. Dawit Haile",
        title: "Chief Plant & Fleet Logistics Manager",
        date: card.completionDate ? String(card.completionDate).substring(0, 10) : undefined,
      },
    };
    setSelectedJobCard(jobCardData);
  };

  // Filtering
  const filteredJobCards = useMemo(() => {
    return initialJobCards.filter((card) => {
      // Search term
      const assetName = card.equipment?.name || (card.vehicle ? `${card.vehicle.make} ${card.vehicle.model}` : "");
      const assetCode = card.equipment?.equipmentCode || card.vehicle?.plateNumber || "";
      const matchesSearch =
        card.jobNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
        card.complaint.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        assetCode.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.mechanicName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.equipment?.ownershipRole || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.equipment?.activeRentalAgreement?.agreementNo || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.equipment?.activeRentalAgreement?.vendorOrCustomerName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (card.equipment?.activeRentalAgreement?.vendorOrCustomerTin || "").toLowerCase().includes(searchTerm.toLowerCase());

      // Status
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && (card.status === "OPEN" || card.status === "IN_PROGRESS")) ||
        card.status === statusFilter;

      // Service Type
      const matchesServiceType =
        serviceTypeFilter === "ALL" || card.serviceType === serviceTypeFilter;

      // Asset Type
      const isEquipment = !!card.equipmentId;
      const matchesAssetType =
        assetTypeFilter === "ALL" ||
        (assetTypeFilter === "EQUIPMENT" && isEquipment) ||
        (assetTypeFilter === "VEHICLE" && !isEquipment);

      // Ownership Role
      const matchesOwnershipRole =
        ownershipRoleFilter === "ALL" ||
        card.equipment?.ownershipRole === ownershipRoleFilter ||
        (ownershipRoleFilter === "LEASED" &&
          (card.equipment?.ownershipRole === "HIRED_IN" ||
            card.equipment?.ownershipRole === "HIRED_OUT"));

      // Mechanic
      const matchesMechanic =
        mechanicFilter === "ALL" ||
        (card.mechanicName || "").toLowerCase().includes(mechanicFilter.toLowerCase());

      return (
        matchesSearch &&
        matchesStatus &&
        matchesServiceType &&
        matchesAssetType &&
        matchesOwnershipRole &&
        matchesMechanic
      );
    });
  }, [
    initialJobCards,
    searchTerm,
    statusFilter,
    serviceTypeFilter,
    assetTypeFilter,
    ownershipRoleFilter,
    mechanicFilter,
  ]);

  // Executive KPI Calculations
  const totalCards = initialJobCards.length;
  const openCards = useMemo(
    () => initialJobCards.filter((j) => j.status === "OPEN" || j.status === "IN_PROGRESS"),
    [initialJobCards]
  );
  const completedCards = useMemo(
    () => initialJobCards.filter((j) => j.status === "COMPLETED" || j.status === "CLOSED"),
    [initialJobCards]
  );

  const openCount = openCards.length;
  const completedCount = completedCards.length;
  const completionRate = totalCards > 0 ? Math.round((completedCount / totalCards) * 100) : 0;

  // Total Fleet Assets in Maintenance
  const totalFleetSize = totalEquipmentCount + totalVehicleCount;
  const underMaintenanceCount = openCount;
  const mechanicalAvailability =
    totalFleetSize > 0
      ? Math.round(((totalFleetSize - underMaintenanceCount) / totalFleetSize) * 100)
      : 100;

  // Mean Time to Repair (MTTR) calculation
  const mttrHours = useMemo(() => {
    const times = completedCards
      .filter((c) => c.completionDate && c.issueDate)
      .map((c) => {
        const diff =
          new Date(c.completionDate!).getTime() - new Date(c.issueDate).getTime();
        return Math.max(1, Math.round(diff / (1000 * 3600)));
      });
    if (times.length === 0) return 18; // Default benchmark
    return Math.round(times.reduce((a, b) => a + b, 0) / times.length);
  }, [completedCards]);

  // Total Spare Parts Value consumed
  const totalPartsValue = useMemo(() => {
    let sum = 0;
    initialJobCards.forEach((c) => {
      c.serviceInputs.forEach((inp) => {
        const cost = inp.material?.unitCost ? Number(inp.material.unitCost) : 500;
        sum += Number(inp.quantityUsed) * cost;
      });
    });
    return sum;
  }, [initialJobCards]);

  // Mechanics List
  const mechanics = useMemo(() => {
    const set = new Set<string>();
    initialJobCards.forEach((c) => {
      if (c.mechanicName) set.add(c.mechanicName);
    });
    return Array.from(set);
  }, [initialJobCards]);

  // Export CSV
  const handleExportCSV = () => {
    const headers = [
      "Job Card Number",
      "Asset Type",
      "Asset Code / Plate",
      "Asset Description",
      "Service Classification",
      "Issue Date",
      "Completion Date",
      "Status",
      "Lead Mechanic",
      "Complaint Description",
      "Parts Count",
      "Total Cost (ETB)",
    ];

    const rows = filteredJobCards.map((c) => {
      const assetType = c.equipmentId ? "Heavy Equipment" : "Fleet Vehicle";
      const assetCode = c.equipment?.equipmentCode || c.vehicle?.plateNumber || "N/A";
      const assetName = c.equipment?.name || (c.vehicle ? `${c.vehicle.make} ${c.vehicle.model}` : "N/A");
      const cost = c.serviceInputs.reduce((sum, inp) => {
        const uCost = inp.material?.unitCost ? Number(inp.material.unitCost) : 500;
        return sum + Number(inp.quantityUsed) * uCost;
      }, 0);

      return [
        c.jobNumber,
        assetType,
        assetCode,
        `"${assetName}"`,
        c.serviceType,
        formatDeterministicDate(c.issueDate),
        c.completionDate ? formatDeterministicDate(c.completionDate) : "",
        c.status,
        `"${c.mechanicName || "Unassigned"}"`,
        `"${c.complaint.replace(/"/g, '""')}"`,
        c.serviceInputs.length,
        cost,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    const today = new Date().toISOString().split("T")[0].replace(/-/g, "");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_MAINTENANCE_JOBCARDS_${today}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Designed Excel for Job Cards
  const handleExportStyledExcel = () => {
    if (!filteredJobCards || filteredJobCards.length === 0) {
      alert("No job cards available to export.");
      return;
    }
    const timestamp = new Date().toISOString().split("T")[0];
    const columns: ExcelColumnDef[] = [
      { header: "Job Card №", subHeader: "የካርድ ቁጥር", align: "center", width: "120px" },
      { header: "Asset Type", subHeader: "የንብረት ዓይነት", align: "center", width: "130px" },
      { header: "Plate / Code", subHeader: "ሰሌዳ / መለያ", align: "center", width: "120px" },
      { header: "Asset Name", subHeader: "የመሣሪያው ስም", align: "left", width: "200px" },
      { header: "Service Type", subHeader: "የጥገና ዓይነት", align: "center", width: "120px" },
      { header: "Issue Date", subHeader: "የተሰጠበት ቀን", align: "center", width: "100px" },
      { header: "Completion Date", subHeader: "የተጠናቀቀበት ቀን", align: "center", width: "100px" },
      { header: "Status", subHeader: "ሁኔታ", align: "center", width: "95px" },
      { header: "Lead Mechanic", subHeader: "ኃላፊ መካኒክ", align: "left", width: "150px" },
      { header: "Complaint / Fault", subHeader: "የብልሽት ዝርዝር", align: "left", width: "220px" },
      { header: "Parts Count", subHeader: "የዕቃዎች ብዛት", align: "center", format: "number", width: "85px" },
      { header: "Total Cost (ETB)", subHeader: "ጠቅላላ ወጪ", align: "right", format: "currency", width: "130px" },
    ];

    let totalExpense = 0;
    let totalParts = 0;

    const rows = filteredJobCards.map((c) => {
      const assetType = c.equipmentId ? "Heavy Equipment" : "Fleet Vehicle";
      const assetCode = c.equipment?.equipmentCode || c.vehicle?.plateNumber || "N/A";
      const assetName = c.equipment?.name || (c.vehicle ? `${c.vehicle.make} ${c.vehicle.model}` : "N/A");
      const cost = c.serviceInputs.reduce((sum, inp) => {
        const uCost = inp.material?.unitCost ? Number(inp.material.unitCost) : 500;
        return sum + Number(inp.quantityUsed) * uCost;
      }, 0);
      totalExpense += cost;
      totalParts += c.serviceInputs.length;

      return [
        c.jobNumber,
        assetType,
        assetCode,
        assetName,
        c.serviceType,
        formatDeterministicDate(c.issueDate),
        c.completionDate ? formatDeterministicDate(c.completionDate) : "-",
        c.status,
        c.mechanicName || "Unassigned",
        c.complaint || "-",
        c.serviceInputs.length,
        cost,
      ];
    });

    const xml = buildStyledExcelXml({
      filename: `AGA_MAINTENANCE_JOBCARDS_${timestamp}.xls`,
      sheetName: "Work Orders",
      companySettings: settings,
      documentNo: "OF/AGA/EAMD/002",
      issueNo: "1",
      securityProtocol: "CONTROLLED MAINTENANCE DOSSIER",
      title: "EQUIPMENT & VEHICLE MAINTENANCE WORK ORDER REGISTRY (የጥገና ሥራዎች መዝገብ)",
      subtitle: "EAMD Maintenance Division • Corrective & Preventive Service Orders",
      filterSummary: `Total Orders: ${filteredJobCards.length} • Filter: Active Work Orders`,
      columns,
      rows,
      totals: {
        labelColumnSpan: 10,
        values: [totalParts, totalExpense],
      },
      signOffs: [
        { title: "Prepared By", amharicTitle: "አዘጋጅ", name: "Chief Workshop Inspector", date: timestamp },
        { title: "Reviewed By", amharicTitle: "ተቆጣጣሪ", name: "Maintenance Superintendent", date: timestamp },
        { title: "Approved By", amharicTitle: "አጽዳቂ", name: "Head, EAMD Division", date: timestamp },
      ],
      printOrientation: "Landscape",
    });

    downloadStyledExcelFile(xml, `AGA_MAINTENANCE_JOBCARDS_${timestamp}.xls`);
  };

  // Export Daily Spare Parts 2016 CSV
  const handleExportSparePartsCSV = () => {
    const headers = [
      "S/No",
      "Equipment Type",
      "Plate Number / SN",
      "Spare Part / Maintenance Name",
      "PO Number",
      "Unit",
      "Quantity",
      "Unit Cost (ETB)",
      "Total Cost with VAT (ETB)",
      "Supplier / Workshop",
      "Date",
    ];

    const rows = sparePartExpenses.map((s, idx) => [
      idx + 1,
      `"${s.equipmentType}"`,
      `"${s.equipmentPlate}"`,
      `"${s.sparePartName.replace(/"/g, '""')}"`,
      `"${s.poNo || ""}"`,
      `"${s.unit}"`,
      s.quantity,
      s.unitCost,
      s.totalCostWithVat,
      `"${(s.supplier || "").replace(/"/g, '""')}"`,
      `"${s.expenseDate || ""}"`,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `AGA_DAILY_SPARE_PARTS_2026.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Designed Excel for Daily Spare Parts Ledger
  const handleExportSparePartsStyledExcel = () => {
    if (!sparePartExpenses || sparePartExpenses.length === 0) {
      alert("No spare parts expense records to export.");
      return;
    }
    const timestamp = new Date().toISOString().split("T")[0];
    const columns: ExcelColumnDef[] = [
      { header: "№", subHeader: "ተ.ቁ", align: "center", width: "45px" },
      { header: "Equipment Type", subHeader: "የመሣሪያ ዓይነት", align: "left", width: "140px" },
      { header: "Plate / Serial №", subHeader: "ሰሌዳ ቁጥር", align: "center", width: "120px" },
      { header: "Spare Part / Item Description", subHeader: "የመለዋወጫ ዕቃ ዝርዝር", align: "left", width: "240px" },
      { header: "PO / Ref №", subHeader: "የትዕዛዝ ቁጥር", align: "center", width: "120px" },
      { header: "Unit", subHeader: "መለኪያ", align: "center", width: "60px" },
      { header: "Qty", subHeader: "ብዛት", align: "center", format: "number", width: "60px" },
      { header: "Unit Cost (ETB)", subHeader: "የአንዱ ዋጋ", align: "right", format: "currency", width: "120px" },
      { header: "Total Cost Inc. 15% VAT (ETB)", subHeader: "ጠቅላላ ወጪ ከቫት ጋር", align: "right", format: "currency", width: "160px" },
      { header: "Supplier / Workshop", subHeader: "አቅራቢ ድርጅት", align: "left", width: "170px" },
      { header: "Expense Date", subHeader: "የወጪ ቀን", align: "center", width: "100px" },
    ];

    let totalQty = 0;
    let totalCostWithVat = 0;

    const rows = sparePartExpenses.map((s, idx) => {
      totalQty += Number(s.quantity) || 0;
      totalCostWithVat += Number(s.totalCostWithVat) || 0;
      return [
        idx + 1,
        s.equipmentType,
        s.equipmentPlate,
        s.sparePartName,
        s.poNo || "-",
        s.unit,
        s.quantity,
        Number(s.unitCost) || 0,
        Number(s.totalCostWithVat) || 0,
        s.supplier || "-",
        s.expenseDate || "-",
      ];
    });

    const xml = buildStyledExcelXml({
      filename: `AGA_SPARE_PARTS_EXPENSE_LEDGER_${timestamp}.xls`,
      sheetName: "Daily Spare Parts",
      companySettings: settings,
      documentNo: "OF/AGA/EAMD/003",
      issueNo: "1",
      securityProtocol: "CONTROLLED EXPENDITURE LEDGER",
      title: "EQUIPMENT SPARE PARTS & WORKSHOP EXPENSE LEDGER (የዕቃ መለዋወጫዎችና የጥገና ወጪ መዝገብ)",
      subtitle: "EAMD Maintenance Division • Certified Spare Part Consumption & VAT Ledger",
      filterSummary: `All Procurement Records (${sparePartExpenses.length} records) • Currency: Ethiopian Birr (ETB)`,
      columns,
      rows,
      totals: {
        labelColumnSpan: 6,
        values: [totalQty, "-", totalCostWithVat, "-", "-"],
      },
      signOffs: [
        { title: "Recorded By", amharicTitle: "መዝጋቢ", name: "Spare Parts Storekeeper", date: timestamp },
        { title: "Verified By", amharicTitle: "ያረጋገጠው", name: "Mechanical Inspector", date: timestamp },
        { title: "Authorized By", amharicTitle: "አጽዳቂ", name: "Head, EAMD Division", date: timestamp },
      ],
      printOrientation: "Landscape",
    });

    downloadStyledExcelFile(xml, `AGA_SPARE_PARTS_EXPENSE_LEDGER_${timestamp}.xls`);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <Link
            href="/equipment"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Equipment Master
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              MaiM-JCM &bull; ISO 55001 Asset Maintenance &amp; Work Orders Hub
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Plant Maintenance, Heavy Machinery Job Cards &amp; Spare Parts
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Preventive 250h/500h maintenance intervals, emergency breakdown overhaul, and inventory spare part deductions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/equipment/maintenance/reports/of-012"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-bold text-xs shadow-sm transition"
            title="Weekly Equipment & Machinery Utilization, Fuel & Productivity Summary Report (OF/TNT/ECD/012)"
          >
            <FileText className="w-4 h-4" />
            Weekly Summary (OF-012)
          </Link>
          <Link
            href="/equipment/maintenance/reports/of-030"
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shadow-sm transition"
          >
            <FileText className="w-4 h-4" />
            Official OF-030 Report
          </Link>
          <OpenJobCardButton
            equipmentList={equipmentList}
            vehicleList={vehicleList}
          />
          <button
            onClick={() => window.print()}
            className="p-3 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl transition border border-gray-200 dark:border-slate-700"
            title="Print Work Order Summary"
          >
            <Printer className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleExportStyledExcel}
            className="p-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-sm transition cursor-pointer"
            title="Export official designed Excel Maintenance Registry (OF/AGA/EAMD/002) with formatting and print layout"
          >
            <FileSpreadsheet className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="p-3 bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-gray-300 rounded-xl transition border border-gray-200 dark:border-slate-700 cursor-pointer"
            title="Export CSV Maintenance Registry"
          >
            <Download className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Active Work Orders */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Active Job Backlog
            </span>
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900">
              <Wrench className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-blue-600 dark:text-blue-400">
            {openCount} <span className="text-sm font-semibold text-gray-500">In Workshop</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Completed Orders:</span>
            <span className="font-bold text-gray-900 dark:text-white">{completedCount} of {totalCards} ({completionRate}%)</span>
          </div>
          <div className="w-full bg-gray-100 dark:bg-slate-800 rounded-full h-1.5 mt-2 overflow-hidden">
            <div
              className="bg-blue-600 h-1.5 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(completionRate, 100)}%` }}
            />
          </div>
        </div>

        {/* KPI 2: Fleet Mechanical Availability */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Mechanical Availability
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-100 dark:border-emerald-900">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-emerald-600 dark:text-emerald-400">
            {mechanicalAvailability}% <span className="text-sm font-semibold text-gray-500">Fleet Ready</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>ERA Minimum Benchmark:</span>
            <span className="font-bold text-gray-900 dark:text-white">&ge; 85% Target</span>
          </div>
          <div className="mt-2 text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" /> Compliant with ERA TS Div 1200
          </div>
        </div>

        {/* KPI 3: MTTR (Mean Time to Repair) */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Mean Time to Repair
            </span>
            <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border border-amber-100 dark:border-amber-900">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black text-amber-600 dark:text-amber-400">
            {mttrHours} <span className="text-sm font-semibold text-gray-500">Hours Avg</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Turnaround Target:</span>
            <span className="font-bold text-gray-900 dark:text-white">&le; 24h for PM</span>
          </div>
          <div className="mt-2 text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1 font-medium">
            <Zap className="w-3.5 h-3.5" /> Rapid mobile field team dispatch
          </div>
        </div>

        {/* KPI 4: Spare Parts Consumption */}
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Parts Investment
            </span>
            <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900">
              <Package className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3 text-3xl font-black font-mono text-indigo-600 dark:text-indigo-400">
            {Math.round(totalPartsValue / 1000).toLocaleString()}k <span className="text-sm font-semibold text-gray-500">ETB</span>
          </div>
          <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Parts Cataloged:</span>
            <span className="font-bold text-gray-900 dark:text-white">{materialList.length} SKU items</span>
          </div>
          <div className="mt-2 text-[11px] text-indigo-600 dark:text-indigo-400 flex items-center gap-1 font-medium">
            <ShieldCheck className="w-3.5 h-3.5" /> Automated Kality store deduction
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-gray-200 dark:border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab("orders")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "orders"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>Work Orders ({totalCards})</span>
        </button>

        <button
          onClick={() => setActiveTab("breakdowns")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "breakdowns"
              ? "bg-red-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>OF/030 Breakdowns ({breakdownReports.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("spare_parts")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "spare_parts"
              ? "bg-emerald-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          <span>Spare Parts 2016 ({sparePartExpenses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("pm_schedule")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "pm_schedule"
              ? "bg-teal-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>OF/074 PM Schedule ({pmSchedules.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("requisitions")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "requisitions"
              ? "bg-indigo-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>OF/018 Requisitions ({maintenanceReqs.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("external_orders")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "external_orders"
              ? "bg-purple-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Truck className="w-3.5 h-3.5" />
          <span>OF/022 External Orders ({externalOrders.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("cannibalization")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "cannibalization"
              ? "bg-rose-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>OF/027 Cannibalization ({cannibalizationRecords.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("tools")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "tools"
              ? "bg-amber-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>OF/025 Tools Crib ({toolControls.length})</span>
        </button>

        <button
          onClick={() => setActiveTab("intervals")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "intervals"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <Gauge className="w-3.5 h-3.5" />
          <span>CAT &amp; Komatsu OEM PM</span>
        </button>

        <button
          onClick={() => setActiveTab("crew")}
          className={`px-3.5 py-2 rounded-xl font-bold text-xs uppercase tracking-wider transition flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === "crew"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-700"
          }`}
        >
          <HardHat className="w-3.5 h-3.5" />
          <span>Mechanic Crew</span>
        </button>
      </div>

      {/* Filter and Search Bar (Active for Orders Tab) */}
      {activeTab === "orders" && (
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-xs flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search job card, machine, complaint, mechanic..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Backlog (Open &amp; In-Progress)</option>
              <option value="OPEN">Open Only</option>
              <option value="IN_PROGRESS">In Progress Only</option>
              <option value="COMPLETED">Completed</option>
            </select>

            {/* Service Type Filter */}
            <select
              value={serviceTypeFilter}
              onChange={(e) => setServiceTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Service Types</option>
              <option value="PREVENTIVE">PREVENTIVE (Scheduled PM)</option>
              <option value="BREAKDOWN">BREAKDOWN (Emergency)</option>
              <option value="REGULAR">REGULAR (Tune-up)</option>
              <option value="OVERHAUL">OVERHAUL (Major)</option>
            </select>

            {/* Asset Class Filter */}
            <select
              value={assetTypeFilter}
              onChange={(e) => setAssetTypeFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Asset Classes</option>
              <option value="EQUIPMENT">Heavy Plant Machinery</option>
              <option value="VEHICLE">Fleet Commercial Vehicles</option>
            </select>

            {/* Ownership Role Filter */}
            <select
              value={ownershipRoleFilter}
              onChange={(e) => setOwnershipRoleFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Ownership Roles</option>
              <option value="OWNED">Company Owned (Internal Assets)</option>
              <option value="HIRED_IN">Hired-In Leased (External Lessor)</option>
              <option value="HIRED_OUT">Hired-Out Commercial (Client Lease)</option>
              <option value="LEASED">Any Commercial Lease</option>
            </select>

            {/* Mechanic Filter */}
            <select
              value={mechanicFilter}
              onChange={(e) => setMechanicFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            >
              <option value="ALL">All Mechanics</option>
              {mechanics.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>

            {(searchTerm ||
              statusFilter !== "ALL" ||
              serviceTypeFilter !== "ALL" ||
              assetTypeFilter !== "ALL" ||
              ownershipRoleFilter !== "ALL" ||
              mechanicFilter !== "ALL") && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setStatusFilter("ALL");
                  setServiceTypeFilter("ALL");
                  setAssetTypeFilter("ALL");
                  setOwnershipRoleFilter("ALL");
                  setMechanicFilter("ALL");
                }}
                className="px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
        </div>
      )}

      {/* TAB 1: WORK ORDERS & SERVICE CONSOLE */}
      {activeTab === "orders" && (
        <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
          <div className="p-5 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center">
            <div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Wrench className="w-5 h-5 text-blue-600" />
                Maintenance Work Orders Queue
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Live service queue tracking defects, lead technicians, spare part deductions, and completion signoffs
              </p>
            </div>
            <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
              {filteredJobCards.length} Work Orders
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Job Order &amp; Date</th>
                  <th className="py-3 px-4">Target Asset</th>
                  <th className="py-3 px-4 text-center">Service Type</th>
                  <th className="py-3 px-4">Scope of Work / Complaint</th>
                  <th className="py-3 px-4">Lead Mechanic</th>
                  <th className="py-3 px-4 text-center">Service Inputs</th>
                  <th className="py-3 px-4 text-right">Cost &amp; Settlement</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredJobCards.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-gray-500 dark:text-gray-400 italic">
                      No maintenance work orders found matching your filters. Click &ldquo;Open Job Card&rdquo; to log a service.
                    </td>
                  </tr>
                ) : (
                  filteredJobCards.map((card) => {
                    const isClosed = card.status === "COMPLETED" || card.status === "CLOSED";
                    const isEquipment = !!card.equipmentId;

                    return (
                      <tr
                        key={card.id}
                        className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                      >
                        {/* Job Number & Date */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openJobCardDocument(card)}
                            className="font-mono font-bold text-blue-600 dark:text-blue-400 text-xs hover:underline flex items-center gap-1 group text-left"
                            title="Click to view & print Model JC-02 Job Card"
                          >
                            <FileText className="w-3 h-3 text-blue-500 group-hover:text-blue-700" />
                            <span>{card.jobNumber}</span>
                          </button>
                          <div className="text-[10px] text-gray-500 dark:text-gray-400 mt-0.5">
                            {formatDeterministicDate(card.issueDate)}
                          </div>
                          {card.completionDate && (
                            <div className="text-[9px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                              Done: {formatDeterministicDate(card.completionDate)}
                            </div>
                          )}
                        </td>

                        {/* Target Asset */}
                        <td className="py-3.5 px-4">
                          {isEquipment && card.equipment ? (
                            <div>
                              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1">
                                <Truck className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                                <span>{card.equipment.name}</span>
                              </div>
                              <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                {card.equipment.equipmentCode} &bull; Plate: {card.equipment.plateNumber || "NO-PLATE"}
                              </div>
                              {card.equipment.ownershipRole && (
                                <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider ${
                                      card.equipment.ownershipRole === "OWNED"
                                        ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"
                                        : card.equipment.ownershipRole === "HIRED_IN"
                                        ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300 border border-purple-300 dark:border-purple-800"
                                        : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800"
                                    }`}
                                  >
                                    {card.equipment.ownershipRole === "OWNED"
                                      ? "Owned"
                                      : card.equipment.ownershipRole === "HIRED_IN"
                                      ? "Hired-In"
                                      : "Hired-Out"}
                                  </span>
                                  {card.equipment.activeRentalAgreement && (
                                    <Link
                                      href={`/equipment/rentals?tab=agreements&search=${encodeURIComponent(card.equipment.activeRentalAgreement.agreementNo)}`}
                                      className="font-mono text-[9px] font-bold text-blue-700 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-1 py-0.2 rounded border border-blue-200 dark:border-blue-900 hover:underline inline-flex items-center gap-0.5"
                                      title={`Agreement ${card.equipment.activeRentalAgreement.agreementNo} (${card.equipment.activeRentalAgreement.vendorOrCustomerName})`}
                                    >
                                      <span>{card.equipment.activeRentalAgreement.agreementNo}</span>
                                    </Link>
                                  )}
                                </div>
                              )}
                            </div>
                          ) : card.vehicle ? (
                            <div>
                              <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1">
                                <Truck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                                <span>{card.vehicle.make} {card.vehicle.model}</span>
                              </div>
                              <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                Plate: {card.vehicle.plateNumber}
                              </div>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">Unassigned</span>
                          )}
                        </td>

                        {/* Service Type */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              card.serviceType === "PREVENTIVE"
                                ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400 border border-blue-200 dark:border-blue-800"
                                : card.serviceType === "BREAKDOWN"
                                ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
                                : card.serviceType === "OVERHAUL"
                                ? "bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-400 border border-purple-200 dark:border-purple-800"
                                : "bg-gray-100 text-gray-700 dark:bg-slate-800 dark:text-gray-300 border border-gray-200 dark:border-slate-700"
                            }`}
                          >
                            {card.serviceType}
                          </span>
                        </td>

                        {/* Scope of Work */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <p className="line-clamp-2 text-gray-700 dark:text-gray-300 text-xs leading-relaxed">
                            {card.complaint}
                          </p>
                        </td>

                        {/* Mechanic */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {card.mechanicName ? (
                            <div className="flex items-center gap-1.5">
                              <UserCheck className="w-3.5 h-3.5 text-blue-500" />
                              <span className="font-medium text-gray-900 dark:text-white">
                                {card.mechanicName}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic">Unassigned</span>
                          )}
                        </td>

                        {/* Service Inputs */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {card.serviceInputs.length > 0 ? (
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 font-mono text-[11px] font-semibold">
                              <Package className="w-3 h-3 text-blue-500" />
                              <span>{card.serviceInputs.length} parts</span>
                            </div>
                          ) : (
                            <span className="text-gray-400 italic text-[11px]">None logged</span>
                          )}
                        </td>

                        {/* Maintenance Cost & Payment Settlement (Point 9) */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="font-mono font-bold text-gray-900 dark:text-white">
                            {(card.totalCost !== null && card.totalCost !== undefined
                              ? Number(card.totalCost)
                              : card.serviceInputs.reduce(
                                  (s, i) =>
                                    s +
                                    Number(i.quantityUsed || 0) *
                                      Number(i.material?.unitCost || 0),
                                  0
                                ) + 4500
                            ).toLocaleString(undefined, { minimumFractionDigits: 2 })} ETB
                          </div>
                          <div className="text-[10px] mt-0.5">
                            <span
                              className={`px-1.5 py-0.5 rounded font-bold uppercase text-[9px] ${
                                card.paymentStatus === "PAID"
                                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"
                                  : card.paymentStatus === "APPROVED"
                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-400"
                                  : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400"
                              }`}
                            >
                              {card.paymentStatus || "APPROVED"}
                            </span>
                          </div>
                          {card.equipment?.ownershipRole === "HIRED_IN" && (
                            <div className="text-[9px] font-bold text-purple-700 dark:text-purple-300 mt-1 flex items-center justify-end gap-1" title="Workshop repairs and parts incurred on hired-in machinery are contra-charged against the Lessor on Model EPC-01">
                              <span className="w-1.5 h-1.5 rounded-full bg-purple-500" />
                              <span>Lessor Contra-Charge (EPC Row 4.0)</span>
                            </div>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <ApprovalStatusBadge
                            entityType="JobCard"
                            entityId={card.id}
                            entityTitle={`Job Card ${card.jobNumber} - ${card.equipment?.name || (card.vehicle ? `${card.vehicle.make} ${card.vehicle.model}` : "Asset")}`}
                            currentStatus={card.status}
                            amount={card.serviceInputs.reduce((sum, inp) => {
                              const uCost = inp.material?.unitCost ? Number(inp.material.unitCost) : 500;
                              return sum + Number(inp.quantityUsed) * uCost;
                            }, 0)}
                            size="xs"
                          />
                        </td>

                        {/* Actions */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <ViewJobCardModal jobCard={card} />
                            <EditJobCardModal jobCard={card} />
                            <DeleteJobCardButton
                              jobCardId={card.id}
                              jobNumber={card.jobNumber}
                              assetName={card.equipment?.name || (card.vehicle ? `${card.vehicle.make} ${card.vehicle.model}` : "Asset")}
                              status={card.status}
                            />
                            <button
                              type="button"
                              onClick={() => openJobCardDocument(card)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100 dark:bg-blue-900/30 dark:text-blue-300 dark:hover:bg-blue-900/50 border border-blue-200 dark:border-blue-800 transition"
                              title="Print Official Workshop Job Card (Model JC-02)"
                            >
                              <FileText className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                              <span>Job Card (JC-02)</span>
                            </button>
                            <JobCardActions
                              jobCardId={card.id}
                              status={card.status}
                              materialList={materialList}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CAT & KOMATSU OEM PREVENTIVE MAINTENANCE SCHEDULE MATRIX */}
      {activeTab === "intervals" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <Gauge className="w-5 h-5 text-blue-600" />
              Heavy Machinery Periodic Maintenance Protocols (Caterpillar, Komatsu, Volvo &amp; SANY)
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
              Standardized SMU hour-meter preventive maintenance (PM) intervals ensuring zero catastrophic hydraulic and powertrain failures, optimized fuel consumption, and full compliance with Ethiopian Roads Administration (ERA) Division 1200 mechanical availability standards.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Interval 1: 250 Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-blue-200 dark:border-blue-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-400 text-xs font-black">
                    PM-1 INTERVAL
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-500">250 SMU Hours</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Basic Engine Lubrication &amp; Safety Check
                </h4>
                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Drain &amp; renew 15W-40 CI-4 engine oil</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Replace spin-on engine lube oil filter</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Drain water &amp; sediment from fuel separator</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                    <span>Grease all work tool boom &amp; stick pins (NLGI-2 EP)</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[10px] font-bold text-blue-600 dark:text-blue-400">
                  Target Turnaround: &le; 4 hours
                </div>
              </div>

              {/* Interval 2: 500 Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-emerald-200 dark:border-emerald-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-400 text-xs font-black">
                    PM-2 INTERVAL
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-500">500 SMU Hours</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Fuel System &amp; Hydraulic Filtration
                </h4>
                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>All PM-1 tasks + Primary/Secondary fuel filters</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Replace hydraulic tank return line filter element</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Check excavator track sag &amp; adjust grease cylinder</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>Clean air filter primary radial element &amp; dust cup</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  Target Turnaround: &le; 8 hours
                </div>
              </div>

              {/* Interval 3: 1,000 Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-amber-200 dark:border-amber-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400 text-xs font-black">
                    PM-3 INTERVAL
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-500">1,000 SMU Hours</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Drivetrain &amp; Final Drive Service
                </h4>
                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>All PM-2 tasks + Final drive planetary gear oil (85W-140)</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>Drain &amp; refill swing motor reduction gearbath</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>Replace air cleaner primary &amp; safety inner filter</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <span>Check alternator &amp; A/C compressor belt tensions</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  Target Turnaround: &le; 16 hours
                </div>
              </div>

              {/* Interval 4: 2,000 Hours */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-purple-200 dark:border-purple-900/50 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 rounded-lg bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-400 text-xs font-black">
                    PM-4 INTERVAL
                  </span>
                  <span className="font-mono text-xs font-bold text-gray-500">2,000 SMU Hours</span>
                </div>
                <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                  Major Hydraulic &amp; Engine Overhaul
                </h4>
                <div className="space-y-1.5 text-xs text-gray-600 dark:text-gray-300">
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>Complete hydraulic system flush &amp; refill (ISO VG 46)</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>Clean hydraulic tank suction strainer screen</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>Engine valve lash adjustment &amp; injector calibration</span>
                  </div>
                  <div className="flex items-start gap-1.5">
                    <Check className="w-3.5 h-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>Cooling system drain &amp; refill with ELC coolant</span>
                  </div>
                </div>
                <div className="pt-2 border-t border-gray-200 dark:border-slate-700 text-[10px] font-bold text-purple-600 dark:text-purple-400">
                  Target Turnaround: &le; 36 hours
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SPARE PARTS & COST ALLOCATION LEDGER */}
      {activeTab === "parts" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Package className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-gray-900 dark:text-white">
                  Spare Parts Consumption &amp; Workshop Cost Ledger
                </h3>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Direct material items, lubricants, filters, and wear components deducted from Central Kality Depot inventory
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider font-semibold">
                Total Parts Expenditure
              </div>
              <div className="text-2xl font-black font-mono text-indigo-600 dark:text-indigo-400">
                {totalPartsValue.toLocaleString()} ETB
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl border border-gray-200 dark:border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Part / Material Description</th>
                    <th className="py-3 px-4">Allocated Job Card</th>
                    <th className="py-3 px-4">Target Machine / Vehicle</th>
                    <th className="py-3 px-4 text-right">Quantity Used</th>
                    <th className="py-3 px-4 text-right">Unit Cost (ETB)</th>
                    <th className="py-3 px-4 text-right">Total Value (ETB)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {initialJobCards.flatMap((c) =>
                    c.serviceInputs.map((inp) => {
                      const unitCost = inp.material?.unitCost ? Number(inp.material.unitCost) : 500;
                      const totalCost = Number(inp.quantityUsed) * unitCost;
                      const assetName = c.equipment?.name || (c.vehicle ? `${c.vehicle.make} ${c.vehicle.model}` : "N/A");

                      return (
                        <tr
                          key={inp.id}
                          className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition"
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-gray-900 dark:text-white">
                              {inp.description}
                            </div>
                            {inp.material && (
                              <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono mt-0.5">
                                SKU: {inp.material.code} &bull; {inp.material.category}
                              </div>
                            )}
                          </td>

                          <td className="py-3.5 px-4 font-mono font-bold text-blue-600 dark:text-blue-400">
                            {c.jobNumber}
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="font-medium text-gray-900 dark:text-white">
                              {assetName}
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-gray-400 font-mono">
                              {c.equipment?.equipmentCode || c.vehicle?.plateNumber}
                            </div>
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-semibold text-gray-900 dark:text-white">
                            {Number(inp.quantityUsed).toLocaleString()} {inp.material?.uom || "units"}
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono text-gray-600 dark:text-gray-300">
                            {unitCost.toLocaleString()} ETB
                          </td>

                          <td className="py-3.5 px-4 text-right font-mono font-bold text-indigo-600 dark:text-indigo-400">
                            {totalCost.toLocaleString()} ETB
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MECHANIC CREW & OCCUPATIONAL SAFETY RADAR */}
      {activeTab === "crew" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2 flex items-center gap-2">
              <HardHat className="w-5 h-5 text-amber-500" />
              Workshop Technical Crew &amp; Safety Compliance (Labour Proclamation No. 1156/2019)
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed mb-6">
              Assigned senior technicians, diagnostic master mechanics, and workshop occupational safety compliance under Ethiopian labour legislation and ISO 45001 workplace hazard prevention mandates.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Mechanic 1: Dawit Tadesse */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    DT
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                      Dawit Tadesse
                    </h4>
                    <p className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                      Master Heavy Equipment Tech
                    </p>
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Specialty:</span>
                    <span className="font-bold text-gray-900 dark:text-white">Caterpillar / Komatsu</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Orders:</span>
                    <span className="font-mono font-bold text-blue-600">2 Jobs</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Safety Record:</span>
                    <span className="font-bold text-emerald-600">100% Incident Free</span>
                  </div>
                </div>
              </div>

              {/* Mechanic 2: Hailemariam G. */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    HG
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                      Hailemariam G.
                    </h4>
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      Lead Diagnostics Specialist
                    </p>
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Specialty:</span>
                    <span className="font-bold text-gray-900 dark:text-white">Hydraulic &amp; Electrical</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Orders:</span>
                    <span className="font-mono font-bold text-blue-600">1 Job</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Safety Record:</span>
                    <span className="font-bold text-emerald-600">100% Incident Free</span>
                  </div>
                </div>
              </div>

              {/* Mechanic 3: Yonas Bekele */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    YB
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                      Yonas Bekele
                    </h4>
                    <p className="text-[11px] text-indigo-600 dark:text-indigo-400 font-medium">
                      Concrete Equipment Specialist
                    </p>
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Specialty:</span>
                    <span className="font-bold text-gray-900 dark:text-white">Putzmeister &amp; Mixers</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Orders:</span>
                    <span className="font-mono font-bold text-blue-600">1 Job</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Safety Record:</span>
                    <span className="font-bold text-emerald-600">100% Incident Free</span>
                  </div>
                </div>
              </div>

              {/* Mechanic 4: Tariku Mengistu */}
              <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-purple-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
                    TM
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 dark:text-white">
                      Tariku Mengistu
                    </h4>
                    <p className="text-[11px] text-purple-600 dark:text-purple-400 font-medium">
                      Fleet &amp; Heavy Truck Mechanic
                    </p>
                  </div>
                </div>
                <div className="text-xs text-gray-600 dark:text-gray-300 space-y-1 pt-2 border-t border-gray-200 dark:border-slate-700">
                  <div className="flex justify-between">
                    <span>Specialty:</span>
                    <span className="font-bold text-gray-900 dark:text-white">Sinotruk / Isuzu</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Active Orders:</span>
                    <span className="font-mono font-bold text-emerald-600">Completed (0 Open)</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Safety Record:</span>
                    <span className="font-bold text-emerald-600">100% Incident Free</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: OF/AGA/EAMD/030 - EQUIPMENT BREAKDOWN REPORT */}
      {activeTab === "breakdowns" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800 font-mono">
                    Document №: OF/AGA/EAMD/030 &bull; Issue №: 1 &bull; Page 1 of 1
                  </span>
                </div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1">
                  Equipment &amp; Asset Management &bull; Maintenance Report
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Earth Moving Machine &amp; Plant, Dump Trucks, and Light Vehicles downtime tracking, breakdown diagnosis, and repair disposition.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/equipment/maintenance/reports/of-030"
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Official Printable Report (OF-030)
                </Link>
                <LogBreakdownButton equipmentList={equipmentList} vehicleList={vehicleList} />
              </div>
            </div>

            {/* Filter by Category */}
            <div className="mt-4 flex flex-wrap gap-2">
              <button
                onClick={() => setBreakdownCategoryFilter("ALL")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                  breakdownCategoryFilter === "ALL"
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                }`}
              >
                All Categories ({breakdownReports.length})
              </button>
              <button
                onClick={() => setBreakdownCategoryFilter("EARTH_MOVING")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                  breakdownCategoryFilter === "EARTH_MOVING"
                    ? "bg-amber-600 text-white"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                }`}
              >
                Earth Moving &amp; Plant ({breakdownReports.filter((b) => b.category === "EARTH_MOVING").length})
              </button>
              <button
                onClick={() => setBreakdownCategoryFilter("DUMP_TRUCK")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                  breakdownCategoryFilter === "DUMP_TRUCK"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                }`}
              >
                Dump Trucks ({breakdownReports.filter((b) => b.category === "DUMP_TRUCK").length})
              </button>
              <button
                onClick={() => setBreakdownCategoryFilter("LIGHT_VEHICLE")}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition ${
                  breakdownCategoryFilter === "LIGHT_VEHICLE"
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-300"
                }`}
              >
                Light Vehicles ({breakdownReports.filter((b) => b.category === "LIGHT_VEHICLE").length})
              </button>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3">No</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Equipment Type</th>
                    <th className="py-3 px-3">Plate / SN</th>
                    <th className="py-3 px-3">Down Date</th>
                    <th className="py-3 px-3">Reason of Down</th>
                    <th className="py-3 px-3">Action Taken</th>
                    <th className="py-3 px-3">Location / Project</th>
                    <th className="py-3 px-3 text-center">Repair Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {breakdownReports
                    .filter((b) => breakdownCategoryFilter === "ALL" || b.category === breakdownCategoryFilter)
                    .map((report, idx) => (
                      <tr key={report.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                        <td className="py-3 px-3 font-mono font-bold text-gray-500">{idx + 1}</td>
                        <td className="py-3 px-3">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300">
                            {report.category.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-bold text-gray-900 dark:text-white uppercase">
                          {report.equipmentType}
                        </td>
                        <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400 uppercase">
                          {report.plateNo}
                        </td>
                        <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                          {report.downDateStr || formatDeterministicDate(report.downDate)}
                        </td>
                        <td className="py-3 px-3 font-medium text-red-600 dark:text-red-400">
                          {report.reasonOfDown}
                        </td>
                        <td className="py-3 px-3 uppercase text-gray-700 dark:text-gray-300">
                          {report.actionTaken}
                        </td>
                        <td className="py-3 px-3 font-semibold text-gray-800 dark:text-gray-200 uppercase">
                          {report.location}
                        </td>
                        <td className="py-3 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                              report.repairStatus === "DOWN"
                                ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900"
                                : report.repairStatus === "PROFORMA"
                                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900"
                                : report.repairStatus === "PURCHASE"
                                ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900"
                                : report.repairStatus === "UNDER_MAINTENANCE"
                                ? "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-400 dark:border-blue-900"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900"
                            }`}
                          >
                            {report.repairStatus.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setResolvingReport(report)}
                            className="inline-flex items-center px-2 py-1 text-xs font-semibold text-blue-600 hover:text-blue-800 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 rounded-md transition-colors"
                          >
                            Update Status
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>

            {resolvingReport && (
              <ResolveBreakdownModal
                report={resolvingReport}
                isOpen={!!resolvingReport}
                onClose={() => setResolvingReport(null)}
              />
            )}
          </div>
        </div>
      )}

      {/* TAB: DAILY RECORD 2016 - SPARE PART & MAINTENANCE EXPENSES */}
      {activeTab === "spare_parts" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 font-mono">
                    Audit Archive &bull; Daily Report 2016
                  </span>
                </div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1">
                  Equipment Spare Parts &amp; Maintenance Daily Expense Ledger
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  17 procurement records with unit costs, standard 15% VAT calculations, verified PO references, and workshop vendor attribution.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportSparePartsStyledExcel}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs shadow-sm transition cursor-pointer"
                  title="Export official designed Excel Spare Parts Ledger (OF/AGA/EAMD/003) with formatting and print layout"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Export Designed Excel</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportSparePartsCSV}
                  className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm transition cursor-pointer"
                  title="Export raw CSV"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
                <LogSparePartExpenseButton
                  equipmentList={equipmentList}
                  vehicleList={vehicleList}
                  materialList={materialList}
                />
              </div>
            </div>

            {/* KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-bold uppercase text-slate-500">Total Spend with 15% VAT</span>
                <div className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400 mt-1">
                  ETB{" "}
                  {sparePartExpenses
                    .reduce((sum, s) => sum + s.totalCostWithVat, 0)
                    .toLocaleString("en-US", { minimumFractionDigits: 2 })}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-bold uppercase text-slate-500">Total Line Items</span>
                <div className="text-2xl font-black font-mono text-blue-600 dark:text-blue-400 mt-1">
                  {sparePartExpenses.length} Records
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <span className="text-[11px] font-bold uppercase text-slate-500">Key Vendors</span>
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mt-1 truncate">
                  KASMA ENGI, ABEBECH, JS CONST., DERE UD VSP
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3">S/No</th>
                    <th className="py-3 px-3">Equipment Type</th>
                    <th className="py-3 px-3">Equipment Plate</th>
                    <th className="py-3 px-3">Spare Part Name</th>
                    <th className="py-3 px-3">PO No</th>
                    <th className="py-3 px-3 text-center">Unit</th>
                    <th className="py-3 px-3 text-right">Qty</th>
                    <th className="py-3 px-3 text-right">Unit Cost</th>
                    <th className="py-3 px-3 text-right">Total with VAT</th>
                    <th className="py-3 px-3">Supplier</th>
                    <th className="py-3 px-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {sparePartExpenses.map((exp, idx) => (
                    <tr key={exp.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-3 font-mono font-bold text-gray-500">{idx + 1}</td>
                      <td className="py-3 px-3 font-bold uppercase text-gray-900 dark:text-white">
                        {exp.equipmentType}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400 uppercase">
                        {exp.equipmentPlate}
                      </td>
                      <td className="py-3 px-3 font-medium text-gray-800 dark:text-gray-200 uppercase">
                        {exp.sparePartName}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-gray-500 uppercase">
                        {exp.poNo || "—"}
                      </td>
                      <td className="py-3 px-3 text-center uppercase font-mono">{exp.unit}</td>
                      <td className="py-3 px-3 text-right font-mono font-bold">{exp.quantity}</td>
                      <td className="py-3 px-3 text-right font-mono text-gray-600 dark:text-gray-400">
                        {exp.unitCost.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-emerald-600 dark:text-emerald-400">
                        ETB {exp.totalCostWithVat.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 uppercase font-semibold text-gray-700 dark:text-gray-300">
                        {exp.supplier}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-gray-500">
                        {exp.expenseDateEth || formatDeterministicDate(exp.expenseDate)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: OF/AGA/EAMD/074 - PREVENTIVE MAINTENANCE SCHEDULE */}
      {activeTab === "pm_schedule" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800 font-mono">
                    Document №: OF/AGA/EAMD/074 &bull; Service Cycles A, B, C, D, A2, B2, C2, D2
                  </span>
                </div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1">
                  Preventive Maintenance Schedule &bull; Earth Moving &amp; Vehicle Fleet
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Interval countdown based on engine hours (SMU) and odometer readings for 250h, 500h, 1000h, and 2000h major services.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/equipment/maintenance/reports/of-074"
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Official PM Schedule (OF-074)
                </Link>
                <CreatePMScheduleEntryButton
                  equipmentList={equipmentList}
                  vehicleList={vehicleList}
                />
              </div>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3">Item</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Machine / Make / Model</th>
                    <th className="py-3 px-3">Plate / SN</th>
                    <th className="py-3 px-3">Location</th>
                    <th className="py-3 px-3">Last Service</th>
                    <th className="py-3 px-3">Next Service</th>
                    <th className="py-3 px-3">Current Reading</th>
                    <th className="py-3 px-3">Remaining</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {pmSchedules.map((pm) => (
                    <tr key={pm.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-3 font-mono font-bold text-gray-500">{pm.itemNo}</td>
                      <td className="py-3 px-3 font-semibold text-gray-600 dark:text-gray-400 uppercase">
                        {pm.scheduleCategory.replace(/_/g, " ")}
                      </td>
                      <td className="py-3 px-3 font-bold text-gray-900 dark:text-white uppercase">
                        {pm.equipmentType} {pm.make} {pm.model}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400 uppercase">
                        {pm.plateOrSerialNo}
                      </td>
                      <td className="py-3 px-3 font-medium uppercase text-gray-700 dark:text-gray-300">
                        {pm.location || "CENTRAL"}
                      </td>
                      <td className="py-3 px-3 font-mono">
                        {pm.lastServiceReading} hrs ({pm.lastServiceType || "A"})
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-teal-600 dark:text-teal-400">
                        {pm.nextServiceReading} hrs ({pm.nextServiceType})
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-gray-900 dark:text-white">
                        {pm.currentReading} hrs
                      </td>
                      <td className="py-3 px-3 font-mono font-bold">
                        <span
                          className={
                            pm.remainingReading <= 0
                              ? "text-red-600 dark:text-red-400"
                              : pm.remainingReading <= 50
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          }
                        >
                          {pm.remainingReading} hrs
                        </span>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            pm.serviceStatus === "OVERDUE"
                              ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/40 dark:text-red-400 dark:border-red-900"
                              : pm.serviceStatus === "DUE_SOON"
                              ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900"
                          }`}
                        >
                          {pm.serviceStatus.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-gray-500 text-[11px] truncate max-w-xs">
                        {pm.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: OF/AGA/EAMD/018 - MAINTENANCE REQUISITION */}
      {activeTab === "requisitions" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 font-mono">
                    Document №: OF/AGA/EAMD/018 &bull; Issue №: 1
                  </span>
                </div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1">
                  የጥገና መጠየቂያ ፎርም / Maintenance Requisition Form
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Formal work order request documenting observed defects, verification by inspector, resident engineer approvals, and handover.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/equipment/maintenance/reports/of-018"
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Official Requisitions (OF-018)
                </Link>
                <CreateMaintenanceRequisitionButton
                  equipmentList={equipmentList}
                  vehicleList={vehicleList}
                  materialList={materialList}
                />
              </div>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3">Order No</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Equipment</th>
                    <th className="py-3 px-3">Plate / Code</th>
                    <th className="py-3 px-3">Odometer / SMU</th>
                    <th className="py-3 px-3">Required Maintenance</th>
                    <th className="py-3 px-3">Spare Parts Replaced</th>
                    <th className="py-3 px-3">Driver / Operator</th>
                    <th className="py-3 px-3">Approved By</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {maintenanceReqs.map((req) => {
                    const parsedReqParts = parsePartsList(req.sparePartsReplaced);
                    const reqPartsCost = computeTotalEstPrice(parsedReqParts);
                    return (
                    <tr key={req.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-3 font-mono font-bold text-indigo-600 dark:text-indigo-400 uppercase">
                        {req.workOrderNo}
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                        {formatDeterministicDate(req.requisitionDate)}
                      </td>
                      <td className="py-3 px-3 font-bold uppercase text-gray-900 dark:text-white">
                        {req.equipmentType}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400 uppercase">
                        {req.plateOrCode}
                      </td>
                      <td className="py-3 px-3 font-mono font-medium">
                        {req.meterReading ? `${req.meterReading} hrs/km` : "—"}
                      </td>
                      <td className="py-3 px-3 font-medium text-gray-800 dark:text-gray-200 max-w-xs truncate" title={req.requiredMaintenance}>
                        {req.requiredMaintenance}
                      </td>
                      <td className="py-3 px-3 max-w-xs">
                        {parsedReqParts.length > 0 ? (
                          <div className="space-y-0.5">
                            {parsedReqParts.slice(0, 2).map((pt, i) => (
                              <div key={i} className="text-[11px] font-medium text-gray-800 dark:text-gray-200">
                                {pt.description}{" "}
                                <span className="text-gray-500 font-mono">
                                  ({pt.qty} {pt.unit || "PCS"})
                                </span>
                              </div>
                            ))}
                            {parsedReqParts.length > 2 && (
                              <div className="text-[10px] text-indigo-600 font-semibold">
                                +{parsedReqParts.length - 2} more parts
                              </div>
                            )}
                            {reqPartsCost > 0 && (
                              <div className="text-[10px] font-mono font-bold text-emerald-600">
                                Total: ETB {reqPartsCost.toLocaleString()}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-gray-500">
                            {req.sparePartsReplaced && !req.sparePartsReplaced.trim().startsWith("[")
                              ? req.sparePartsReplaced
                              : "Pending parts"}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-gray-700 dark:text-gray-300">
                        {req.driverOrOperatorName || "—"}
                      </td>
                      <td className="py-3 px-3 font-semibold text-gray-800 dark:text-gray-200">
                        {req.approvedByName || "Resident Engineer"}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                          req.status === "COMPLETED"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400"
                            : "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400"
                        }`}>
                          {req.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {req.status !== "COMPLETED" && (
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() =>
                                startMutation(async () => {
                                  await updateMaintenanceRequisitionStatus({ id: req.id, status: "COMPLETED" });
                                  router.refresh();
                                })
                              }
                              className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold"
                            >
                              Complete
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => {
                              if (!confirm(`Delete Work Order ${req.workOrderNo}?`)) return;
                              startMutation(async () => {
                                await deleteMaintenanceRequisition(req.id);
                                router.refresh();
                              });
                            }}
                            className="p-1 rounded hover:bg-red-50 text-red-600"
                            title="Delete Requisition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: OF/AGA/EAMD/022 - EXTERNAL REPAIR ORDER */}
      {activeTab === "external_orders" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800 font-mono">
                    Document №: OF/AGA/EAMD/022 &bull; Issue №: 1
                  </span>
                </div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1">
                  የውጪ ጥገና ማዘዣ ፎርም / External Repair Order
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Authorization of specialized off-site maintenance (hydraulic pumps, line boring, injector calibration) with 4-tier signature approvals.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/equipment/maintenance/reports/of-022"
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Official Repair Orders (OF-022)
                </Link>
                <CreateExternalRepairOrderButton
                  equipmentList={equipmentList}
                  vehicleList={vehicleList}
                />
              </div>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3">Order No</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Outsource Garage</th>
                    <th className="py-3 px-3">Make / Model</th>
                    <th className="py-3 px-3">Plate / SN</th>
                    <th className="py-3 px-3">Maintenance Scope</th>
                    <th className="py-3 px-3 text-right">Est. Cost</th>
                    <th className="py-3 px-3">Approvals</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {externalOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-3 font-mono font-bold text-purple-600 dark:text-purple-400 uppercase">
                        {ord.orderNo}
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                        {formatDeterministicDate(ord.orderDate)}
                      </td>
                      <td className="py-3 px-3 font-bold uppercase text-gray-900 dark:text-white">
                        {ord.outsourceGarageName || "Specialist Garage"}
                      </td>
                      <td className="py-3 px-3 font-semibold text-gray-700 dark:text-gray-300">
                        {ord.makeAndModel || "—"}
                      </td>
                      <td className="py-3 px-3 font-mono font-bold text-blue-600 dark:text-blue-400 uppercase">
                        {ord.plateNo}
                      </td>
                      <td className="py-3 px-3 font-medium text-gray-800 dark:text-gray-200 max-w-sm truncate">
                        {ord.maintenanceScope}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-purple-600 dark:text-purple-400">
                        ETB {ord.estimatedCost.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-[11px] text-gray-500">
                        {ord.requestedBy && `Req: ${ord.requestedBy}`}
                        {ord.approvedBy && ` | Appr: ${ord.approvedBy}`}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-400 dark:border-purple-900">
                          {ord.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {ord.status !== "COMPLETED" && (
                            <button
                              type="button"
                              disabled={isMutating}
                              onClick={() =>
                                startMutation(async () => {
                                  await updateExternalRepairOrderStatus({ id: ord.id, status: "COMPLETED" });
                                  router.refresh();
                                })
                              }
                              className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold"
                            >
                              Complete
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isMutating}
                            onClick={() => {
                              if (!confirm(`Delete External Repair Order ${ord.orderNo}?`)) return;
                              startMutation(async () => {
                                await deleteExternalRepairOrder(ord.id);
                                router.refresh();
                              });
                            }}
                            className="p-1 rounded hover:bg-red-50 text-red-600"
                            title="Delete External Repair Order"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: OF/AGA/EAMD/027 - CANNIBALIZATION REQUEST */}
      {activeTab === "cannibalization" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 font-mono">
                    Document №: OF/AGA/EAMD/027 &bull; Form PQEQ
                  </span>
                </div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1">
                  የዕቃ መለዋወጫ ማዘዋወሪያ / Cannibalization Request Form
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Inter-machine spare part extraction authorization to safeguard mission-critical site production targets during emergency supply gaps.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/equipment/maintenance/reports/of-027"
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Official Vouchers (OF-027)
                </Link>
                <CreateCannibalizationRequestButton
                  equipmentList={equipmentList}
                  vehicleList={vehicleList}
                  materialList={materialList}
                />
              </div>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3">Request No</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3">Donor Machine (From)</th>
                    <th className="py-3 px-3">Target Machine (To)</th>
                    <th className="py-3 px-3">Parts Cannibalized</th>
                    <th className="py-3 px-3">Operational Justification</th>
                    <th className="py-3 px-3">Authorized By</th>
                    <th className="py-3 px-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {cannibalizationRecords.map((rec) => (
                    <tr key={rec.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-3 font-mono font-bold text-rose-600 dark:text-rose-400 uppercase">
                        {rec.requestNo}
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                        {formatDeterministicDate(rec.requestDate)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-gray-900 dark:text-white font-mono text-red-600 dark:text-red-400">
                          {rec.fromPlateNo}
                        </div>
                        <div className="text-[10px] text-gray-500 uppercase">
                          {rec.fromEquipmentType} ({rec.fromAssignedSite || "Central"})
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-gray-900 dark:text-white font-mono text-emerald-600 dark:text-emerald-400">
                          {rec.toPlateNo}
                        </div>
                        <div className="text-[10px] text-gray-500 uppercase">
                          {rec.toEquipmentType} ({rec.toAssignedSite || "Project"})
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="space-y-1 max-w-xs">
                          {parsePartsList(rec.partsListJson).slice(0, 3).map((pt, pIdx) => (
                            <div key={pIdx} className="text-xs flex items-baseline gap-1 flex-wrap">
                              <span className="font-semibold text-gray-900 dark:text-white">
                                {pt.description}
                              </span>
                              {pt.partNumber && (
                                <span className="font-mono text-[10px] text-blue-600 dark:text-blue-400">
                                  [{pt.partNumber}]
                                </span>
                              )}
                              <span className="text-[10px] text-gray-500 font-medium">
                                &bull; {pt.qty} {pt.unit || "PCS"}
                              </span>
                            </div>
                          ))}
                          {parsePartsList(rec.partsListJson).length > 3 && (
                            <div className="text-[10px] text-blue-600 font-semibold italic">
                              +{parsePartsList(rec.partsListJson).length - 3} more parts
                            </div>
                          )}
                          {parsePartsList(rec.partsListJson).length === 0 && (
                            <span className="text-gray-400 italic text-xs">
                              {rec.partsListJson || "No components listed"}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-gray-600 dark:text-gray-400 max-w-xs truncate">
                        {rec.reasonOfCannibalization}
                      </td>
                      <td className="py-3 px-3 font-semibold text-gray-800 dark:text-gray-200">
                        {rec.approvedByName || "EAMD Head"}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-900">
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: OF/AGA/EAMD/025 - WORKSHOP TOOLS CONTROL */}
      {activeTab === "tools" && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-gray-100 dark:border-slate-800">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800 font-mono">
                    Document №: OF/AGA/EAMD/025 &bull; Issue №: 1
                  </span>
                </div>
                <h3 className="text-lg font-black text-gray-900 dark:text-white mt-1">
                  የመፍቻ መቆጣጠሪያ ፎርም / Workshop Tools Controlling Form
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Custody log for heavy workshop pneumatic tools, impact wrenches, diagnostic testers, and specialty pullers across workstation bays.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/equipment/maintenance/reports/of-025"
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-black dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 font-bold text-xs shadow-sm transition"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Official Tools Log (OF-025)
                </Link>
                <CheckoutToolButton materialList={materialList} />
              </div>
            </div>

            {/* Table */}
            <div className="mt-4 overflow-x-auto">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-gray-50 dark:bg-slate-800/70 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-3">Assigned Workstation</th>
                    <th className="py-3 px-3">Tool Type</th>
                    <th className="py-3 px-3">Tool Code</th>
                    <th className="py-3 px-3">Recipient Employee</th>
                    <th className="py-3 px-3">Borrowed Date</th>
                    <th className="py-3 px-3">Returned Date</th>
                    <th className="py-3 px-3 text-center">Status</th>
                    <th className="py-3 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                  {toolControls.map((tool) => (
                    <tr key={tool.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-3 font-semibold text-gray-800 dark:text-gray-200 uppercase">
                        {tool.assignedWorkstation}
                      </td>
                      <td className="py-3 px-3 font-bold text-gray-900 dark:text-white uppercase">
                        {tool.toolType}
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px] text-gray-500 uppercase">
                        {tool.toolCode || "—"}
                      </td>
                      <td className="py-3 px-3 font-medium text-gray-700 dark:text-gray-300">
                        {tool.recipientEmployee}
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-400">
                        {formatDeterministicDate(tool.borrowedDate)}
                      </td>
                      <td className="py-3 px-3 font-mono text-gray-500">
                        {tool.returnedDate ? formatDeterministicDate(tool.returnedDate) : "—"}
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                            tool.status === "BORROWED"
                              ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-900"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-900"
                          }`}
                        >
                          {tool.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {tool.status === "BORROWED" && <ReturnToolButton toolId={tool.id} />}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Official Heavy Duty Workshop Job Card Modal (Model JC-02) */}
      <JobCardModal
        jobCard={selectedJobCard}
        isOpen={!!selectedJobCard}
        onClose={() => setSelectedJobCard(null)}
      />
    </div>
  );
}
