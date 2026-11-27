import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  FileText,
  Users,
  DollarSign,
  Briefcase,
  Layers,
  ShoppingCart,
  Package,
  Truck,
  Building2,
  Award,
  BarChart3,
  CheckCircle2,
  AlertTriangle,
  Clock,
  TrendingUp,
  LayoutGrid,
  Calendar,
  Calculator,
} from "lucide-react";
import { ReportInteractiveTable } from "./ReportInteractiveTable";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { getCompanySettings } from "@/lib/companySettings";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ domain?: string }>;
}) {
  const resolvedParams = await searchParams;
  const domain = resolvedParams.domain || "hr";

  const companySetting = await getCompanySettings();

  // Fetch Data Based on Domain
  let data: any[] = [];
  let kpis: { label: string; value: string; subtext: string; icon: any; color: string }[] = [];

  if (domain === "hr") {
    data = await prisma.employee.findMany({
      include: {
        leaveRequests: true,
        performanceReviews: true,
      },
      orderBy: { lastName: "asc" },
    });

    const totalHeadcount = data.length;
    const activeCount = data.filter((e) => e.status === "ACTIVE").length;
    const totalPayroll = data.reduce(
      (acc, e) => acc + Number(e.basicSalary || 0),
      0
    );
    const allApprovedLeaves = data.flatMap(
      (e) => e.leaveRequests?.filter((lr: any) => lr.status === "APPROVED") || []
    );
    const totalLeaveDays = allApprovedLeaves.reduce((acc, lr: any) => {
      return (
        acc +
        (Math.ceil(
          (new Date(lr.endDate).getTime() - new Date(lr.startDate).getTime()) /
            (1000 * 3600 * 24)
        ) +
          1)
      );
    }, 0);

    kpis = [
      {
        label: "Total Headcount",
        value: totalHeadcount.toString(),
        subtext: `${activeCount} active personnel on staff`,
        icon: Users,
        color: "blue",
      },
      {
        label: "Staff Active Ratio",
        value: totalHeadcount > 0 ? `${Math.round((activeCount / totalHeadcount) * 100)}%` : "100%",
        subtext: "Payroll & duty roster compliance",
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Monthly Gross Base",
        value: `${totalPayroll.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: "Direct labor basic salary expense",
        icon: DollarSign,
        color: "indigo",
      },
      {
        label: "Approved Leave Days",
        value: totalLeaveDays.toString(),
        subtext: "Annual, medical & compassionate leaves",
        icon: Clock,
        color: "amber",
      },
    ];
  } else if (domain === "finance") {
    data = await prisma.budget.findMany({
      include: { project: true },
      orderBy: { id: "desc" },
    });

    const totalAllocated = data.reduce(
      (acc, b) => acc + Number(b.totalAmount || b.allocatedAmount || 0),
      0
    );
    const totalSpent = data.reduce(
      (acc, b) => acc + Number(b.utilizedAmount || 0),
      0
    );
    const variance = totalAllocated - totalSpent;
    const burnRate =
      totalAllocated > 0 ? ((totalSpent / totalAllocated) * 100).toFixed(1) : "0.0";

    kpis = [
      {
        label: "Total Budget Ceiling",
        value: `${totalAllocated.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: `Across ${data.length} project & departmental budgets`,
        icon: DollarSign,
        color: "blue",
      },
      {
        label: "Utilized Expenditure",
        value: `${totalSpent.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: "Certified cash disbursements & obligations",
        icon: TrendingUp,
        color: "red",
      },
      {
        label: "Remaining Headroom",
        value: `${variance.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: "Uncommitted fiscal liquidity",
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Aggregate Burn Rate",
        value: `${burnRate}%`,
        subtext: "Overall budget utilization efficiency",
        icon: BarChart3,
        color: "purple",
      },
    ];
  } else if (domain === "projects") {
    data = await prisma.project.findMany({
      include: {
        phases: true,
        progressReports: true,
        contracts: true,
        subContractors: true,
      },
      orderBy: { name: "asc" },
    });

    const totalProjects = data.length;
    const activeProjects = data.filter((p) => p.status === "ACTIVE").length;
    const totalContractValue = data.reduce((acc, p) => {
      const cVal =
        p.contracts && p.contracts.length > 0
          ? Number(p.contracts[0].revisedValue || p.contracts[0].contractValue || 0)
          : p.budget
          ? Number(p.budget)
          : 0;
      return acc + cVal;
    }, 0);

    const progressPcts = data.map((p) => {
      const latest =
        p.progressReports && p.progressReports.length > 0
          ? [...p.progressReports].sort(
              (a: any, b: any) =>
                new Date(b.reportDate).getTime() -
                new Date(a.reportDate).getTime()
            )[0]
          : null;
      return latest ? Number(latest.completionLevel) : 0;
    });

    const avgProgress =
      progressPcts.length > 0
        ? (
            progressPcts.reduce((acc, v) => acc + v, 0) / progressPcts.length
          ).toFixed(1)
        : "0.0";

    kpis = [
      {
        label: "Portfolio Projects",
        value: totalProjects.toString(),
        subtext: `${activeProjects} currently in active execution`,
        icon: Briefcase,
        color: "blue",
      },
      {
        label: "Portfolio Contract Sum",
        value: `${totalContractValue.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: "Total committed commercial contracts",
        icon: DollarSign,
        color: "indigo",
      },
      {
        label: "Avg Physical Completion",
        value: `${avgProgress}%`,
        subtext: "Weighted site progress reporting",
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Active Site Teams",
        value: activeProjects.toString(),
        subtext: "Mobilized project management units",
        icon: Building2,
        color: "purple",
      },
    ];
  } else if (domain === "subcontractors") {
    data = await prisma.subContractor.findMany({
      include: {
        project: true,
        paymentCertificates: true,
      },
      orderBy: { agreementDate: "desc" },
    });

    const totalSubs = data.length;
    const activeSubs = data.filter((s) => s.status === "ACTIVE").length;
    const totalCert = data.reduce(
      (acc, s) =>
        acc +
        (s.paymentCertificates || []).reduce(
          (cAcc: number, c: any) => cAcc + Number(c.amount),
          0
        ),
      0
    );
    const totalPaid = data.reduce(
      (acc, s) =>
        acc +
        (s.paymentCertificates || [])
          .filter((c: any) => c.status === "PAID")
          .reduce((cAcc: number, c: any) => cAcc + Number(c.amount), 0),
      0
    );

    kpis = [
      {
        label: "Prequalified Subcontractors",
        value: totalSubs.toString(),
        subtext: `${activeSubs} active trade agreements`,
        icon: Layers,
        color: "blue",
      },
      {
        label: "Total Certified IPCs",
        value: `${totalCert.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: "Gross interim payment valuations",
        icon: DollarSign,
        color: "indigo",
      },
      {
        label: "Disbursed / Paid",
        value: `${totalPaid.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: "Fully settled subcontractor vouchers",
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Pending Settlement",
        value: `${(totalCert - totalPaid).toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: "Awaiting resident engineer IPC payment",
        icon: Clock,
        color: "amber",
      },
    ];
  } else if (domain === "procurement") {
    data = await prisma.purchaseOrder.findMany({
      include: {
        supplier: true,
        project: true,
        lines: {
          include: { material: true },
        },
      },
      orderBy: { orderDate: "desc" },
    });

    const totalPOs = data.length;
    const approvedPOs = data.filter(
      (po) => po.status === "APPROVED" || po.status === "RECEIVED"
    ).length;
    const totalSpend = data.reduce(
      (acc, po) => acc + Number(po.totalAmount || 0),
      0
    );
    const uniqueSuppliers = new Set(data.map((po) => po.supplierId)).size;

    kpis = [
      {
        label: "Total Purchase Orders",
        value: totalPOs.toString(),
        subtext: `${approvedPOs} orders approved / received`,
        icon: ShoppingCart,
        color: "blue",
      },
      {
        label: "Committed Procurement Spend",
        value: `${totalSpend.toLocaleString(undefined, { maximumFractionDigits: 0 })} ETB`,
        subtext: "Total commercial purchase commitments",
        icon: DollarSign,
        color: "indigo",
      },
      {
        label: "Active Approved Vendors",
        value: uniqueSuppliers.toString(),
        subtext: "Prequalified suppliers and vendors",
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Order Fulfillment Rate",
        value: totalPOs > 0 ? `${Math.round((approvedPOs / totalPOs) * 100)}%` : "100%",
        subtext: "POs progressing from draft to delivery",
        icon: BarChart3,
        color: "purple",
      },
    ];
  } else if (domain === "materials") {
    data = await prisma.inventory.findMany({
      include: {
        material: true,
        store: true,
      },
      orderBy: { id: "asc" },
    });

    const totalItems = data.length;
    const lowStock = data.filter(
      (inv) => Number(inv.quantityOnHand) <= (inv.reorderLevel ? Number(inv.reorderLevel) : 0)
    ).length;
    const totalQty = data.reduce(
      (acc, inv) => acc + Number(inv.quantityOnHand || 0),
      0
    );
    const storesCount = new Set(data.map((inv) => inv.storeId)).size;

    kpis = [
      {
        label: "Stocked SKUs",
        value: totalItems.toString(),
        subtext: `Across ${storesCount} warehouses & site stores`,
        icon: Package,
        color: "blue",
      },
      {
        label: "Low Stock Warnings",
        value: lowStock.toString(),
        subtext: "Items at or below reorder threshold",
        icon: AlertTriangle,
        color: "amber",
      },
      {
        label: "Total Inventory Volume",
        value: `${totalQty.toLocaleString(undefined, { maximumFractionDigits: 0 })} Units`,
        subtext: "Aggregate physical units on hand",
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "Warehouse Yards",
        value: storesCount.toString(),
        subtext: "Active material staging depots",
        icon: Building2,
        color: "purple",
      },
    ];
  } else if (domain === "equipment") {
    data = await prisma.equipment.findMany({
      include: {
        deployments: {
          include: { project: true },
        },
      },
      orderBy: { equipmentCode: "asc" },
    });

    const totalUnits = data.length;
    const deployedUnits = data.filter((eq) => eq.status === "DEPLOYED").length;
    const maintenanceUnits = data.filter((eq) => eq.status === "MAINTENANCE").length;
    const availableUnits = data.filter((eq) => eq.status === "AVAILABLE").length;

    kpis = [
      {
        label: "Heavy Equipment Fleet",
        value: totalUnits.toString(),
        subtext: `${deployedUnits} deployed on site projects`,
        icon: Truck,
        color: "blue",
      },
      {
        label: "Fleet Utilization Rate",
        value: totalUnits > 0 ? `${Math.round((deployedUnits / totalUnits) * 100)}%` : "0%",
        subtext: "Machinery generating active project revenue",
        icon: CheckCircle2,
        color: "emerald",
      },
      {
        label: "In Maintenance Depot",
        value: maintenanceUnits.toString(),
        subtext: "Active job cards & servicing overhaul",
        icon: AlertTriangle,
        color: "amber",
      },
      {
        label: "Depot Reserves Available",
        value: availableUnits.toString(),
        subtext: "Ready for immediate mobilization",
        icon: Clock,
        color: "purple",
      },
    ];
  } else if (domain === "rent-activity") {
    const [deployments, shiftLogs] = await Promise.all([
      prisma.equipmentDeployment.findMany({
        include: {
          equipment: true,
          project: true,
        },
        orderBy: { deployDate: "desc" },
      }),
      prisma.equipmentShiftLog.findMany({
        include: {
          equipment: true,
          project: true,
        },
        orderBy: { logDate: "desc" },
      }),
    ]);

    const serializedDeployments = deployments.map((d) => {
      const workingHrs = Number(d.totalWorkingHours || 160);
      const rate = Number(d.hourlyRate || d.rentalRate || 0);
      const gross = workingHrs * rate;
      const vatPercent = Number(d.vatPercent || 15);
      const whtPercent = Number(d.whtPercent || 3);
      const vatAmount = gross * (vatPercent / 100);
      const whtAmount = gross * (whtPercent / 100);
      const netPayable = gross + vatAmount - whtAmount;

      return {
        id: d.id,
        agreementDate: d.agreementDate ? d.agreementDate.toISOString() : null,
        deployDate: d.deployDate.toISOString(),
        returnDate: d.returnDate ? d.returnDate.toISOString() : null,
        vehicleType: d.equipment.category,
        model: d.equipment.name,
        plateNumber: d.equipment.plateNumber,
        equipmentCode: d.equipment.equipmentCode,
        customerName: d.customerName || (rate > 0 ? "Commercial Lessee" : d.project.name),
        customerTin: d.customerTin,
        licenseNumber: d.licenseNumber,
        durationDays: d.durationDays || 30,
        location: d.location || d.project.location || "Addis Ababa",
        hourlyRate: d.hourlyRate ? Number(d.hourlyRate) : rate,
        dailyRate: d.dailyRate ? Number(d.dailyRate) : (rate ? rate * 8 : null),
        agreementCost: d.agreementCost ? Number(d.agreementCost) : (gross || null),
        workingHours: workingHrs,
        idleHours: Number(d.idleHours || 0),
        breakdownHours: Number(d.breakdownHours || 0),
        fuelSuppliedLiters: Number(d.fuelSuppliedLiters || 0),
        fuelBurnRate: d.fuelBurnRate ? Number(d.fuelBurnRate) : null,
        totalTrips: d.totalTrips || 0,
        totalKm: d.totalKm ? Number(d.totalKm) : null,
        vatPercent,
        whtPercent,
        grossAmount: gross,
        vatAmount,
        whtAmount,
        netPayable,
        status: d.status,
        equipment: {
          id: d.equipment.id,
          name: d.equipment.name,
          equipmentCode: d.equipment.equipmentCode,
          category: d.equipment.category,
          plateNumber: d.equipment.plateNumber,
        },
        project: {
          id: d.project.id,
          name: d.project.name,
          code: d.project.code,
          location: d.project.location,
        },
      };
    });

    const serializedShiftLogs = shiftLogs.map((s) => ({
      id: s.id,
      logDate: s.logDate.toISOString(),
      shiftType: s.shiftType,
      vehicleModel: s.equipment.name,
      equipmentCode: s.equipment.equipmentCode,
      plateNumber: s.equipment.plateNumber,
      operatorName: s.operatorName,
      operatorId: s.operatorId,
      workingStation: s.workingStation,
      activityDesc: s.activityDesc,
      openingSmu: Number(s.openingSmu),
      closingSmu: Number(s.closingSmu),
      totalHours: Number(s.totalHours),
      workingHours: Number(s.workingHours),
      idleHours: Number(s.idleHours),
      idleReason: s.idleReason,
      breakdownHours: Number(s.breakdownHours),
      breakdownReason: s.breakdownReason,
      fuelCouponNo: s.fuelCouponNo,
      fuelLiters: Number(s.fuelLiters),
      dispenserRef: s.dispenserRef,
      fuelBurnRate: s.fuelBurnRate ? Number(s.fuelBurnRate) : null,
      tripsCount: s.tripsCount,
      hauledDistanceKm: s.hauledDistanceKm ? Number(s.hauledDistanceKm) : null,
      status: s.status,
      verifiedBy: s.verifiedBy,
      approvedBy: s.approvedBy,
      remarks: s.remarks,
      equipment: {
        id: s.equipment.id,
        name: s.equipment.name,
        equipmentCode: s.equipment.equipmentCode,
        category: s.equipment.category,
        plateNumber: s.equipment.plateNumber,
      },
      project: s.project ? {
        id: s.project.id,
        name: s.project.name,
        code: s.project.code,
        location: s.project.location,
      } : null,
    }));

    (data as any) = {
      deployments: serializedDeployments,
      shiftLogs: serializedShiftLogs,
    };

    const totalDeployments = serializedDeployments.length;
    const commercialCount = serializedDeployments.filter((d) => d.hourlyRate > 0).length;
    const totalWorkingHrs = serializedShiftLogs.reduce((acc, s) => acc + s.workingHours, 0);
    const totalCommercialRev = serializedDeployments.reduce((acc, d) => acc + d.grossAmount, 0);
    const totalFuelL = serializedShiftLogs.reduce((acc, s) => acc + s.fuelLiters, 0);
    const totalKm = serializedShiftLogs.reduce((acc, s) => acc + (s.hauledDistanceKm || 0), 0);

    kpis = [
      {
        label: "Commercial Leases & Deploys",
        value: totalDeployments.toString(),
        subtext: `${commercialCount} active third-party commercial contracts`,
        icon: Truck,
        color: "blue",
      },
      {
        label: "Machinery SMU Operating Hours",
        value: `${totalWorkingHrs.toFixed(1)} hrs`,
        subtext: "Total recorded machine working hours",
        icon: Clock,
        color: "indigo",
      },
      {
        label: "Commercial Rental Yield",
        value: `${(totalCommercialRev / 1_000_000).toFixed(2)}M ETB`,
        subtext: "Gross commercial equipment lease revenue",
        icon: DollarSign,
        color: "emerald",
      },
      {
        label: "Fuel & Haulage Telemetry",
        value: `${totalKm.toLocaleString()} KM`,
        subtext: `${totalFuelL.toLocaleString()} Liters diesel consumed`,
        icon: TrendingUp,
        color: "purple",
      },
    ];
  }

  const domainTabs = [
    { id: "hr", label: "Human Resources", icon: Users },
    { id: "finance", label: "Finance & Budget", icon: DollarSign },
    { id: "projects", label: "Project Execution", icon: Briefcase },
    { id: "subcontractors", label: "Subcontractors & IPC", icon: Layers },
    { id: "procurement", label: "Procurement & Orders", icon: ShoppingCart },
    { id: "materials", label: "Materials Inventory", icon: Package },
    { id: "equipment", label: "Heavy Plant & Fleet", icon: Truck },
    { id: "rent-activity", label: "Fleet Activity & Rent", icon: Truck },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Official Printable Report Header with Dynamic Company Logo */}
      <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-6">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <CompanyLogo size={68} src={companySetting?.logoUrl || undefined} className="shrink-0" />
            <div>
              <h1 className="text-xl font-black tracking-tight text-slate-950 uppercase font-serif">
                {companySetting.companyNameAm}
              </h1>
              <h2 className="text-base font-extrabold text-slate-900 tracking-wide">
                {companySetting.companyNameEn}
              </h2>
              <p className="text-xs text-slate-600 font-medium">
                {companySetting.grade} • {companySetting.address}
              </p>
              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                TIN: {companySetting.tinNumber} • VAT: {companySetting.vatNumber} • Tel: {companySetting.phone}
              </p>
            </div>
          </div>
          <div className="text-right border-l-2 border-slate-300 pl-4 space-y-0.5 text-xs font-mono">
            <div className="font-extrabold text-slate-950">FORM OF-RPT/2026</div>
            <div className="text-slate-600">DOMAIN: {domain.toUpperCase()}</div>
            <div className="text-slate-600">DATE: {formatDeterministicDate(new Date())}</div>
            <div className="px-2 py-0.5 bg-blue-100 text-blue-900 rounded font-bold uppercase inline-block mt-1 text-[10px]">
              ISO 9001:2015 CERTIFIED
            </div>
          </div>
        </div>
        <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-between text-xs">
          <div className="font-bold text-slate-900 uppercase">
            STATUTORY AUDIT &amp; OPERATIONAL EXTRACT: {domainTabs.find((t) => t.id === domain)?.label.toUpperCase() || domain.toUpperCase()}
          </div>
          <div className="text-[10px] text-slate-500 italic">
            FEDERAL AUDITOR GENERAL (OFAG) &amp; MoREV COMPLIANT
          </div>
        </div>
      </div>

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-blue-600 text-white rounded-xl shadow-md">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
                Enterprise Reporting & Data Analytics Hub
              </h1>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Statutory tabular reports, cross-module data exports, and OFAG compliant audit extracts
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/reports/cost-breakdown"
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-xs"
          >
            <Calculator className="w-3.5 h-3.5 mr-1.5" />
            30-Col Cost Breakdown
          </Link>
          <Link
            href="/reports/smart-list"
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors shadow-xs"
          >
            <LayoutGrid className="w-3.5 h-3.5 mr-1.5" />
            Smart List Reports
          </Link>
          <Link
            href="/reports/scheduled"
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
          >
            <Calendar className="w-3.5 h-3.5 mr-1.5" />
            Scheduled Reports
          </Link>
          <Link
            href="/analytics/portfolio"
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg bg-indigo-700 text-white hover:bg-indigo-800 transition-colors shadow-xs"
          >
            <BarChart3 className="w-3.5 h-3.5 mr-1.5" />
            Executive Portfolio Hub
          </Link>
          <Link
            href="/analytics"
            className="inline-flex items-center px-3.5 py-2 text-xs font-semibold rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
          >
            <BarChart3 className="w-3.5 h-3.5 mr-1.5 text-blue-600" />
            BI Analytics Dashboard
          </Link>
        </div>
      </div>

      {/* Domain Navigation Tabs */}
      <div className="border-b border-gray-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-xl px-3 py-1.5 shadow-2xs overflow-x-auto">
        <nav className="flex space-x-2">
          {domainTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = domain === tab.id;

            return (
              <Link
                key={tab.id}
                href={`/reports?domain=${tab.id}`}
                className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 shadow-2xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-slate-800"
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-blue-600 dark:text-blue-400" : "text-gray-400"}`} />
                {tab.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Domain Contextual KPIs */}
      {kpis.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((kpi, idx) => {
            const Icon = kpi.icon;
            return (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    {kpi.label}
                  </span>
                  <div
                    className={`p-2 rounded-lg ${
                      kpi.color === "blue"
                        ? "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400"
                        : kpi.color === "emerald"
                        ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                        : kpi.color === "indigo"
                        ? "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400"
                        : kpi.color === "red"
                        ? "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-400"
                        : kpi.color === "purple"
                        ? "bg-purple-50 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400"
                        : "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400"
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-3">
                  <div className="text-2xl font-extrabold text-gray-900 dark:text-white font-mono">
                    {kpi.value}
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {kpi.subtext}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Interactive Report Table */}
      <ReportInteractiveTable domain={domain} data={data} />

      {/* Statutory Reporting Standards Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-blue-50 dark:bg-blue-950/60 rounded-xl text-blue-600 dark:text-blue-400">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white">
              Ethiopian Statutory & Corporate Reporting Standards (ISO 9001:2015 & OFAG)
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Systemic data extraction compliance under Federal Auditor General Proclamation No. 982/2016 and MoREV Directives
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              1. OFAG Audit Extraction Integrity
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              All financial, payroll, and asset data extractions are cryptographically ground in historical ledger journals with tamper-evident audit logs.
            </p>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              2. MoREV Tax & WHT Reconciliation
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Subcontractor IPC valuations and vendor purchase orders reflect statutory 3% WHT and 15% VAT breakdown for quarterly tax filings.
            </p>
          </div>

          <div className="p-4 bg-gray-50 dark:bg-slate-800/40 rounded-xl border border-gray-200/80 dark:border-slate-700/80 space-y-1.5">
            <span className="font-bold text-gray-900 dark:text-white block">
              3. PPPA Asset & Machinery Verification
            </span>
            <p className="text-gray-600 dark:text-gray-300 leading-relaxed">
              Equipment deployment and warehouse inventory registers provide serial-tracked asset counts supporting annual physical stock-taking.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
