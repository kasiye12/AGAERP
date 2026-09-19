import { prisma } from "@/lib/prisma";
import {
  Wrench,
  Shield,
  Zap,
  Droplet,
  Wifi,
  Phone,
  Calendar,
  CheckCircle,
  Clock,
  Building,
  Users,
  AlertTriangle,
  Flame,
  Trash2,
  FileCheck,
  Activity,
} from "lucide-react";
import {
  LogUtilityBillModal,
  PayBillButton,
  RegisterStaffModal,
  AssignShiftModal,
  CompleteShiftButton,
  NewFacilityRequestModal,
  UpdateTicketStatusButton,
} from "./FacilitiesModals";

export default async function FacilitiesPage() {
  const [facilityReqs, utilityBills, shifts, staffList, users] = await Promise.all([
    prisma.facilityRequest.findMany({
      include: { requestor: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.utilityBill.findMany({
      orderBy: { dueDate: "desc" },
    }),
    prisma.shiftAssignment.findMany({
      include: { staff: true },
      orderBy: { startTime: "desc" },
    }),
    prisma.serviceStaff.findMany({
      orderBy: { staffCode: "asc" },
    }),
    prisma.user.findMany({
      select: { id: true, firstName: true, lastName: true },
      orderBy: { firstName: "asc" },
    }),
  ]);

  // KPI Calculations
  const totalStaff = staffList.length;
  const inHouseStaff = staffList.filter((s) => s.employmentType === "IN_HOUSE").length;
  const outsourcedStaff = staffList.filter((s) => s.employmentType === "OUTSOURCED").length;

  const totalShifts = shifts.length;
  const scheduledShifts = shifts.filter((s) => s.status === "SCHEDULED").length;
  const completedShifts = shifts.filter((s) => s.status === "COMPLETED").length;

  const unpaidBills = utilityBills.filter((b) => !b.isPaid);
  const totalUnpaidAmount = unpaidBills.reduce((acc, b) => acc + Number(b.amount), 0);
  const totalPaidAmount = utilityBills
    .filter((b) => b.isPaid)
    .reduce((acc, b) => acc + Number(b.amount), 0);

  const openTickets = facilityReqs.filter((r) => r.status === "OPEN" || r.status === "IN_PROGRESS").length;
  const resolvedTickets = facilityReqs.filter((r) => r.status === "RESOLVED").length;

  const getUtilityIcon = (type: string) => {
    switch (type) {
      case "WATER":
        return <Droplet className="w-4 h-4 text-blue-500" />;
      case "ELECTRICITY":
        return <Zap className="w-4 h-4 text-amber-500" />;
      case "INTERNET":
        return <Wifi className="w-4 h-4 text-emerald-500" />;
      case "TELEPHONE":
        return <Phone className="w-4 h-4 text-indigo-500" />;
      case "GENERATOR_FUEL":
        return <Flame className="w-4 h-4 text-orange-500" />;
      case "WASTE_MANAGEMENT":
        return <Trash2 className="w-4 h-4 text-teal-500" />;
      default:
        return <Building className="w-4 h-4 text-gray-500 dark:text-gray-400" />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
              ISO 41001:2018 General Services
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Facility Operations, Security & Utilities
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Headquarters compound administration, security guard shifts, janitorial staff, municipal utilities & work tickets.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RegisterStaffModal />
          <LogUtilityBillModal />
          <AssignShiftModal staffList={staffList} />
          <NewFacilityRequestModal users={users} />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Facility Staff</span>
            <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">{totalStaff} Personnel</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>In-House: <strong className="text-gray-700 dark:text-gray-300">{inHouseStaff}</strong></span>
            <span>Outsourced: <strong className="text-indigo-600 dark:text-indigo-400">{outsourcedStaff}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Security & Duty Shifts</span>
            <Shield className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">{scheduledShifts} Active</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Completed: <strong className="text-gray-700 dark:text-gray-300">{completedShifts}</strong></span>
            <span>Total Rostered: <strong className="text-gray-700 dark:text-gray-300">{totalShifts}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Unpaid Utility Bills</span>
            <Zap className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-600 dark:text-amber-400">
            {totalUnpaidAmount.toLocaleString()} <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Pending Invoices: <strong className="text-red-500">{unpaidBills.length}</strong></span>
            <span>Settled: <strong className="text-emerald-600">{totalPaidAmount.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Open Service Tickets</span>
            <Wrench className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-blue-600 dark:text-blue-400">{openTickets} Pending</div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Resolved: <strong className="text-emerald-600">{resolvedTickets}</strong></span>
            <span>Total Logged: <strong className="text-gray-700 dark:text-gray-300">{facilityReqs.length}</strong></span>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Shifts & Staff + Utility Bills */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Security & Cleaning Duty Shifts */}
        <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl p-6 border border-gray-200 dark:border-slate-800">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              Security & Janitorial Shift Roster
            </h3>
            <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {shifts.length} Recorded Shifts
            </span>
          </div>

          <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
            {shifts.length === 0 ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic text-center py-6">
                No shift assignments currently scheduled.
              </p>
            ) : (
              shifts.map((shift) => (
                <div
                  key={shift.id}
                  className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-gray-50 dark:bg-slate-800/60 p-3.5 rounded-xl border border-gray-100 dark:border-slate-800 hover:border-indigo-200 dark:hover:border-indigo-900/50 transition"
                >
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-white dark:bg-slate-800 shadow-xs border border-gray-200 dark:border-slate-700 mt-0.5">
                      {shift.staff.role === "SECURITY_GUARD" ? (
                        <Shield className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                      ) : (
                        <Wrench className="w-4 h-4 text-emerald-500" />
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-gray-900 dark:text-white text-sm flex items-center gap-2">
                        {shift.staff.firstName} {shift.staff.lastName}
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-200 dark:bg-slate-700 text-gray-700 dark:text-gray-300 font-mono font-medium">
                          {shift.staff.staffCode}
                        </span>
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 font-medium">
                        {shift.staff.role.replace("_", " ")} •{" "}
                        <span className="text-indigo-600 dark:text-indigo-400">{shift.location}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-gray-400" />
                        <span>
                          {new Date(shift.startTime).toLocaleDateString()} ({shift.shiftType} SHIFT)
                        </span>
                        <span className="text-gray-400">•</span>
                        <span>
                          {new Date(shift.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} -{" "}
                          {new Date(shift.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-full tracking-wider ${
                        shift.status === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                          : shift.status === "MISSED"
                          ? "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
                          : "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                      }`}
                    >
                      {shift.status}
                    </span>
                    {shift.status === "SCHEDULED" && (
                      <CompleteShiftButton shiftId={shift.id} currentStatus={shift.status} />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Building & Facilities Utility Ledger */}
        <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl p-6 border border-gray-200 dark:border-slate-800">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500" />
              Building Utilities Invoices
            </h3>
            <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
              {unpaidBills.length} Invoices Pending
            </span>
          </div>

          <div className="overflow-x-auto max-h-[460px]">
            <table className="min-w-full text-xs text-left">
              <thead className="bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider sticky top-0">
                <tr>
                  <th className="py-2.5 px-3">Utility Account</th>
                  <th className="py-2.5 px-3">Period</th>
                  <th className="py-2.5 px-3 text-right">Incurred (ETB)</th>
                  <th className="py-2.5 px-3 text-center">Due Date</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {utilityBills.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-gray-500 dark:text-gray-400 italic">
                      No utility bills logged yet.
                    </td>
                  </tr>
                ) : (
                  utilityBills.map((bill) => (
                    <tr key={bill.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2 font-bold text-gray-900 dark:text-white">
                          <div className="p-1.5 rounded-lg bg-gray-100 dark:bg-slate-800">
                            {getUtilityIcon(bill.utilityType)}
                          </div>
                          <span>{bill.utilityType.replace("_", " ")}</span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-gray-600 dark:text-gray-300 font-medium">
                        {bill.billingPeriod}
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-bold text-gray-900 dark:text-white">
                        {Number(bill.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="py-3 px-3 text-center text-gray-500 dark:text-gray-400">
                        {new Date(bill.dueDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {bill.isPaid ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
                            <CheckCircle className="w-3.5 h-3.5" /> PAID
                          </span>
                        ) : (
                          <PayBillButton billId={bill.id} amount={Number(bill.amount)} />
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Office & Workstation Maintenance Tickets Stream */}
      <div className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl p-6 border border-gray-200 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-gray-100 dark:border-slate-800 pb-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Wrench className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Workplace Maintenance, Repairs & Facility Tickets
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Service requests for compound electrical, HVAC, plumbing, IT support, and furnishings
            </p>
          </div>
          <span className="text-xs font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/40 px-3 py-1 rounded-full border border-blue-200 dark:border-blue-800">
            {openTickets} Active Work Orders
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full text-xs text-left">
            <thead className="bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 font-semibold border-b border-gray-200 dark:border-slate-700 uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">Ticket Description</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4">Requestor</th>
                <th className="py-3 px-4">Logged At</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-right">Workflow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
              {facilityReqs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-gray-500 dark:text-gray-400 italic">
                    No facility maintenance requests on record.
                  </td>
                </tr>
              ) : (
                facilityReqs.map((req) => (
                  <tr key={req.id} className="hover:bg-gray-50 dark:hover:bg-slate-800/50 transition">
                    <td className="py-3 px-4">
                      <div className="font-bold text-gray-900 dark:text-white text-sm">{req.title}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 line-clamp-2 max-w-md">
                        {req.description}
                      </div>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-gray-300 text-[10px] font-bold uppercase tracking-wider border border-gray-200 dark:border-slate-700">
                        {req.category.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-gray-800 dark:text-gray-200 font-medium">
                      {req.requestor.firstName} {req.requestor.lastName}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-gray-500 dark:text-gray-400">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          req.status === "OPEN"
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200 dark:border-rose-800"
                            : req.status === "IN_PROGRESS"
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400 border border-amber-200 dark:border-amber-800"
                            : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800"
                        }`}
                      >
                        {req.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <UpdateTicketStatusButton requestId={req.id} currentStatus={req.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Statutory Guidelines & TNT Facilities SOP Reference Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <FileCheck className="w-4 h-4 text-indigo-600" />
          TNT Construction & Trading — Facilities Management Standards (ISO 41001:2018)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-indigo-600" /> Security & Guard Protocol
            </div>
            <p className="text-[11px] leading-relaxed">
              All compound access gates (HQ, Bole Workshop, and CMC Depot) require mandatory 24/7 security presence. Shift handovers must occur precisely at 06:00 and 18:00 with physical material logbook sign-off.
            </p>
            <div className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400">
              SOP Ref: TNT-SEC-SOP-014
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Zap className="w-4 h-4 text-amber-500" /> Utility Tariffs & Backup Power
            </div>
            <p className="text-[11px] leading-relaxed">
              EEU power consumption monitored on 3-phase commercial industrial meters. During grid load shedding, the 250kVA standby diesel generator automatically engages within 15 seconds. Fuel reserve must not drop below 800L.
            </p>
            <div className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
              SOP Ref: TNT-ENG-UTL-008
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Wrench className="w-4 h-4 text-blue-600" /> Facility Tickets SLA
            </div>
            <p className="text-[11px] leading-relaxed">
              Emergency tickets (power loss, plumbing leaks) must be dispatched within 2 hours. Routine office maintenance and IT workstation requests require resolution within a maximum 24-hour turnaround window.
            </p>
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              SOP Ref: TNT-GS-SLA-003
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
