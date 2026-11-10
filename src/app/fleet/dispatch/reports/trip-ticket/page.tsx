import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { ArrowLeft, Truck, MapPin, Gauge, ShieldCheck, CheckCircle2, Fuel, UserCheck } from "lucide-react";
import { PrintButton } from "@/components/common/PrintButton";
import { formatDeterministicDate } from "@/lib/dateUtils";
import { CompanyLogo } from "@/components/common/CompanyLogo";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getUserAccessibleProjectIds } from "@/lib/projectAccess";
import { getCompanySettings } from "@/lib/companySettings";

export const dynamic = "force-dynamic";

export default async function OfficialTripTicketReportPage() {
  const company = await getCompanySettings();
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    redirect("/login");
  }

  const userId = (session.user as any)?.id;
  const accessibleProjectIds = userId
    ? await getUserAccessibleProjectIds(userId, "EQUIPMENT_REQUESTS")
    : null;

  const tripWhere = accessibleProjectIds !== null
    ? { OR: [{ projectId: null }, { projectId: { in: accessibleProjectIds } }] }
    : undefined;

  const trips = await prisma.tripLog.findMany({
    where: tripWhere,
    orderBy: { departureTime: "desc" },
    include: {
      vehicle: true,
      driver: true,
      project: true,
    },
    take: 50,
  });

  const totalCount = trips.length;
  const completedCount = trips.filter((t) => t.arrivalTime !== null).length;
  const inTransitCount = totalCount - completedCount;
  const totalKm = trips.reduce((acc, t) => acc + (t.mileage || 0), 0);
  const totalFuel = trips.reduce((acc, t) => acc + Number(t.fuelConsumed || 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100 p-4 sm:p-6 print:p-0 print:bg-white print:text-black">
      {/* Top Navigation / Actions */}
      <div className="max-w-6xl mx-auto mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/fleet/dispatch"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Fleet Dispatch
        </Link>
        <div className="flex items-center gap-2">
          <PrintButton label="Print OF/AGA/LOG/005 Trip Tickets" className="bg-blue-600 hover:bg-blue-700" />
        </div>
      </div>

      {/* Main Printable Document Canvas */}
      <div className="max-w-6xl mx-auto bg-white text-black p-6 sm:p-8 rounded-lg shadow border border-slate-200 print:border-none print:shadow-none print:p-0 print:max-w-none space-y-8">
        
        {/* ISO 3-Column Corporate Header */}
        <div className="border-2 border-black flex flex-col sm:flex-row divide-y-2 sm:divide-y-0 sm:divide-x-2 divide-black">
          {/* Logo / Company Emblem */}
          <div className="p-3 w-full sm:w-44 flex flex-col items-center justify-center text-center bg-slate-50 shrink-0">
            <CompanyLogo size={52} className="mb-1.5 shadow-xs" />
            <div className="font-extrabold text-[11px] tracking-wider text-slate-900 leading-tight">
              {company.companyNameEn}
            </div>
            <div className="text-[9px] text-slate-600 font-medium">
              Logistics &amp; Fleet Division
            </div>
          </div>

          {/* Bilingual Corporate Header */}
          <div className="flex-1 p-3 text-center flex flex-col justify-center">
            <div className="text-lg sm:text-xl font-bold font-serif text-black leading-snug">
              {company.companyNameAm}
            </div>
            <div className="text-sm sm:text-base font-bold text-black tracking-wide uppercase">
              {company.companyNameEn}
            </div>
            <div className="text-base sm:text-lg font-extrabold uppercase tracking-wider text-blue-950 mt-1 border-t border-b border-black/30 py-0.5">
              የተሽከርካሪ ጉዞና በር መውጫ ፈቃድ • Vehicle Trip Ticket &amp; Gate Pass
            </div>
            <div className="text-[11px] font-semibold text-slate-700 mt-0.5">
              Transport Logistics &amp; Security Compliance Department (FM-VD)
            </div>
          </div>

          {/* Document Reference Block */}
          <div className="w-full sm:w-56 flex flex-col justify-between text-xs divide-y divide-black/60 shrink-0">
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Document №:</span>
              <span className="font-mono font-extrabold text-sm text-black">OF/AGA/LOG/005</span>
            </div>
            <div className="p-2 flex justify-between bg-slate-50">
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Issue №:</span>
                <span className="font-mono font-bold text-xs text-black">1</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-600 font-bold uppercase block">Page №:</span>
                <span className="font-mono font-bold text-xs text-black">Page 1 of {trips.length || 1}</span>
              </div>
            </div>
            <div className="p-2">
              <span className="text-[10px] text-slate-600 font-bold uppercase block">Security Gate:</span>
              <span className="font-bold text-xs text-blue-900 uppercase">Controlled Gate Pass</span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Badges */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="border border-black p-2 bg-slate-50">
            <span className="text-[10px] text-slate-600 font-bold block uppercase">Dispatched Trips</span>
            <span className="text-lg font-black text-black">{totalCount} Trips</span>
          </div>
          <div className="border border-black p-2 bg-emerald-50/50">
            <span className="text-[10px] text-emerald-800 font-bold block uppercase">Safely Returned</span>
            <span className="text-lg font-black text-emerald-900">{completedCount} Returned</span>
          </div>
          <div className="border border-black p-2 bg-blue-50/50">
            <span className="text-[10px] text-blue-800 font-bold block uppercase">Currently in Transit</span>
            <span className="text-lg font-black text-blue-900">{inTransitCount} On Road</span>
          </div>
          <div className="border border-black p-2 bg-purple-50/50">
            <span className="text-[10px] text-purple-800 font-bold block uppercase">Total Distance Logged</span>
            <span className="text-lg font-black text-purple-900">{totalKm.toLocaleString()} KM</span>
          </div>
        </div>

        {/* Trip Ticket Vouchers Stream */}
        <div className="space-y-6">
          {trips.length === 0 ? (
            <div className="p-8 text-center text-slate-500 border border-dashed border-slate-300 rounded">
              No vehicle trips recorded yet.
            </div>
          ) : (
            trips.map((trip, idx) => {
              const ticketNo = `TKT-${trip.id.slice(-6).toUpperCase()}`;
              const depDateStr = trip.departureTime ? formatDeterministicDate(trip.departureTime) : "N/A";
              const arrDateStr = trip.arrivalTime ? formatDeterministicDate(trip.arrivalTime) : "En Route";
              const distanceKm = trip.mileage ? `${trip.mileage} KM` : "In Progress";
              const fuelLit = trip.fuelConsumed ? `${Number(trip.fuelConsumed).toFixed(1)} L` : "N/A";
              const economy =
                trip.mileage && trip.fuelConsumed && Number(trip.fuelConsumed) > 0
                  ? `${(trip.mileage / Number(trip.fuelConsumed)).toFixed(1)} KM/L`
                  : "N/A";

              return (
                <div
                  key={trip.id}
                  className="border-2 border-black p-4 space-y-4 break-inside-avoid page-break-inside-avoid print:page-break-after-always"
                >
                  {/* Voucher Header Banner */}
                  <div className="flex flex-wrap items-center justify-between border-b border-black pb-2 gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="bg-black text-white font-mono font-bold px-2 py-0.5 text-xs">
                        TICKET #{idx + 1}
                      </span>
                      <span className="font-bold text-sm text-black">
                        Trip Ticket №: <span className="font-mono text-blue-900">{ticketNo}</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-semibold">
                      <span>Departure: <span className="font-mono">{depDateStr}</span></span>
                      <span className={`border border-black px-2 py-0.5 uppercase text-[10px] font-bold ${
                        trip.arrivalTime ? "bg-emerald-50 text-emerald-900" : "bg-blue-50 text-blue-900"
                      }`}>
                        {trip.arrivalTime ? "Trip Completed" : "Vehicle in Transit"}
                      </span>
                    </div>
                  </div>

                  {/* Vehicle & Driver Particulars Table */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-2.5 border border-black/40">
                    <div>
                      <span className="text-[10px] text-slate-600 font-bold block uppercase">
                        Vehicle Particulars:
                      </span>
                      <div className="font-bold text-sm text-black flex items-center gap-1.5 pt-0.5">
                        <Truck className="w-4 h-4 text-blue-700" />
                        <span className="font-mono">{trip.vehicle.plateNumber}</span> • {trip.vehicle.make} {trip.vehicle.model}
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Model Year: {trip.vehicle.year} • Status: {trip.vehicle.status}
                      </div>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-600 font-bold block uppercase">
                        Designated Driver:
                      </span>
                      <div className="font-bold text-sm text-black flex items-center gap-1.5 pt-0.5">
                        <UserCheck className="w-4 h-4 text-emerald-700" />
                        {trip.driver.firstName} {trip.driver.lastName}
                      </div>
                      <div className="text-[11px] text-slate-600 font-mono">
                        Driving License №: {trip.driver.licenseNumber}
                      </div>
                    </div>
                  </div>

                  {/* Mission & Destination Scope Table */}
                  <table className="w-full text-xs border border-black border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-black text-left">
                        <th className="border border-black p-1.5 font-bold">Authorized Destination</th>
                        <th className="border border-black p-1.5 font-bold">Project Account</th>
                        <th className="border border-black p-1.5 font-bold">Transport Mission Scope</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-black p-1.5 font-bold text-black flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-blue-700" />
                          {trip.destination}
                        </td>
                        <td className="border border-black p-1.5 font-semibold text-slate-900">
                          {trip.project ? `[${trip.project.code}] ${trip.project.name}` : "General / Head Office"}
                        </td>
                        <td className="border border-black p-1.5 text-slate-800">
                          {trip.purpose}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Telemetry & Mileage Table */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="border border-black p-2 space-y-1">
                      <span className="font-bold uppercase text-[10px] text-slate-700 block border-b border-black/20 pb-0.5">
                        Travel Distance:
                      </span>
                      <div className="flex justify-between py-0.5">
                        <span className="text-slate-600">Total Odometer:</span>
                        <span className="font-mono font-bold text-black">{distanceKm}</span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-slate-600">Departure Time:</span>
                        <span className="font-mono font-semibold">{depDateStr}</span>
                      </div>
                    </div>

                    <div className="border border-black p-2 space-y-1">
                      <span className="font-bold uppercase text-[10px] text-slate-700 block border-b border-black/20 pb-0.5">
                        Fuel Telemetry:
                      </span>
                      <div className="flex justify-between py-0.5">
                        <span className="text-slate-600">Fuel Consumed:</span>
                        <span className="font-mono font-bold text-black">{fuelLit}</span>
                      </div>
                      <div className="flex justify-between py-0.5">
                        <span className="text-slate-600">Fuel Economy:</span>
                        <span className="font-mono font-bold text-emerald-800">{economy}</span>
                      </div>
                    </div>

                    <div className="border border-black p-2 space-y-1">
                      <span className="font-bold uppercase text-[10px] text-slate-700 block border-b border-black/20 pb-0.5">
                        Security &amp; Gate Seal:
                      </span>
                      <div className="text-[10px] text-slate-700 space-y-1">
                        <div className="flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Gate Out Logged
                        </div>
                        <div className="flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-2.5 h-2.5 text-emerald-700" /> Security Seal Verified
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 3-Party Authorization Sign-off Matrix */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-black text-center text-xs">
                    <div className="p-2 border border-black/40 bg-slate-50">
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Authorized by (Transport Officer):
                      </span>
                      <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                        [Signed &amp; Stamped]
                      </div>
                      <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                        Transport Coordinator
                      </div>
                      <div className="text-[9px] text-slate-500">Trip Authorized</div>
                    </div>

                    <div className="p-2 border border-black/40 bg-slate-50">
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Security Clearance (Gate Guard):
                      </span>
                      <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                        [Signed &amp; Stamped]
                      </div>
                      <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                        Yard Security Officer
                      </div>
                      <div className="text-[9px] text-slate-500">Gate Out / Gate In Verified</div>
                    </div>

                    <div className="p-2 border border-black/40 bg-slate-50">
                      <span className="text-[10px] text-slate-600 font-bold uppercase block">
                        Assigned Driver Acknowledgment:
                      </span>
                      <div className="h-9 flex items-center justify-center font-serif text-slate-400 italic text-[11px]">
                        [Signed &amp; Stamped]
                      </div>
                      <div className="border-t border-dashed border-black/40 pt-1 font-semibold text-black text-[10px]">
                        {trip.driver.firstName} {trip.driver.lastName}
                      </div>
                      <div className="text-[9px] text-slate-500">Vehicle Received in Good Order</div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Corporate Statutory Footer */}
        <div className="border-t-2 border-black pt-2 text-[10px] text-slate-600 flex flex-wrap justify-between items-center print:text-black">
          <div className="flex items-center gap-2">
            <CompanyLogo size={18} className="rounded-full shadow-xs" />
            <span>Powered by AGA ERP • Specialized Construction ERP</span>
          </div>
          <div className="font-mono">
            Form Ref: OF/AGA/LOG/005 (Rev. 01)
          </div>
        </div>

      </div>
    </div>
  );
}
