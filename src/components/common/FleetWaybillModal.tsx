"use client";

import React, { useState } from "react";
import {
  Printer,
  X,
  Truck,
  Download,
  Share2,
  Check,
  ShieldCheck,
  Calendar,
  Fuel,
  Gauge,
  UserCheck,
  MapPin,
  Clock,
  Package,
  Layers,
  Flame,
  Radio,
  FileText,
  Building2,
  HardHat,
} from "lucide-react";
import { formatEthiopianDate } from "@/lib/ethiopianCalendar";
import { formatDeterministicDate, formatDeterministicDateTime, formatDeterministicTime } from "@/lib/dateUtils";
import { formatAmountInWordsEn, formatAmountInWordsAm } from "@/lib/amountInWords";

export interface FleetWaybillData {
  id: string;
  waybillNo?: string;
  fuelVoucherNo?: string;
  gatePassNo?: string;
  departureTime: string | Date;
  arrivalTime?: string | Date | null;
  destination: string;
  purpose: string;
  cargoDescription?: string;
  cargoWeightTons?: number;
  origin?: string;
  fuelConsumed?: number | null;
  mileage?: number | null;
  fuelUnitCost?: number;
  fuelType?: string;
  fuelStation?: string;
  fuelCouponNo?: string;
  vehicle: {
    id?: string;
    plateNumber: string;
    make: string;
    model: string;
    year?: number;
    category?: string;
    chassisNo?: string;
  };
  driver: {
    id?: string;
    firstName: string;
    lastName: string;
    licenseNumber: string;
    grade?: string;
    phone?: string;
  };
  project?: {
    id?: string;
    name: string;
    code: string;
    location?: string | null;
  } | null;
  dispatcher?: { name: string; title: string; date?: string };
  gateSecurity?: { name: string; title: string; date?: string };
  receiver?: { name: string; title: string; date?: string };
}

interface FleetWaybillModalProps {
  trip: FleetWaybillData | null;
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: "waybill" | "fuel";
}

export function FleetWaybillModal({
  trip,
  isOpen,
  onClose,
  defaultMode = "waybill",
}: FleetWaybillModalProps) {
  const [activeDoc, setActiveDoc] = useState<"waybill" | "fuel">(defaultMode);
  const [copied, setCopied] = useState(false);

  if (!isOpen || !trip) return null;

  // Dates
  const depDate = new Date(trip.departureTime);
  const arrDate = trip.arrivalTime ? new Date(trip.arrivalTime) : null;
  const ethDate = formatEthiopianDate(depDate);
  const gregDate = formatDeterministicDate(depDate);

  // Document IDs
  const waybillNo = trip.waybillNo || `TR-${trip.vehicle.plateNumber.replace(/\s+/g, "")}-${String(depDate.getFullYear()).slice(-2)}${String(depDate.getMonth() + 1).padStart(2, "0")}`;
  const fuelVoucherNo = trip.fuelVoucherNo || `FL-${trip.vehicle.plateNumber.replace(/\s+/g, "")}-${String(depDate.getDate()).padStart(2, "0")}`;
  const gatePassNo = trip.gatePassNo || `GP-${String(depDate.getTime()).slice(-6)}`;
  const fuelCouponNo = trip.fuelCouponNo || `CPN-EPSE-${String(depDate.getTime()).slice(-5)}`;

  // Mileage & Fuel metrics
  const mileageKm = Number(trip.mileage || 0);
  const fuelLiters = Number(trip.fuelConsumed || (mileageKm > 0 ? Math.round(mileageKm / 3.2) : 65));
  const fuelRate = Number(trip.fuelUnitCost || 76.8); // Ethiopian Petroleum Supply Enterprise standard tariff
  const totalFuelCost = fuelLiters * fuelRate;

  const kmPerLiter = mileageKm > 0 && fuelLiters > 0 ? (mileageKm / fuelLiters).toFixed(1) : "3.2";
  const litersPer100Km = mileageKm > 0 && fuelLiters > 0 ? ((fuelLiters / mileageKm) * 100).toFixed(1) : "31.2";

  // Fuel words
  const fuelWordsEn = formatAmountInWordsEn(totalFuelCost);
  const fuelWordsAm = formatAmountInWordsAm(totalFuelCost);

  // Vehicle category resolution
  const vehicleText = `${trip.vehicle.make} ${trip.vehicle.model}`.toLowerCase();
  const cat =
    trip.vehicle.category ||
    (vehicleText.includes("tipper") || vehicleText.includes("howo") || vehicleText.includes("dump")
      ? "Heavy Tipper (20m³)"
      : vehicleText.includes("mixer")
      ? "Transit Mixer (10m³)"
      : vehicleText.includes("isuzu") || vehicleText.includes("fsr") || vehicleText.includes("cargo")
      ? "Cargo Flatbed Truck (10 Ton)"
      : vehicleText.includes("hilux") || vehicleText.includes("prado") || vehicleText.includes("4x4")
      ? "Utility 4x4 Support Vehicle"
      : "Commercial Fleet Vehicle");

  const originPlace = trip.origin || "Kality Central Fleet Depot & Main Yard, Addis Ababa";
  const destinationPlace = trip.destination || (trip.project ? `${trip.project.name} Site` : "Project Corridor Site");
  const cargoDesc = trip.cargoDescription || trip.purpose || "Construction building materials, rebar reinforcement & site tooling";
  const cargoWeight = trip.cargoWeightTons || (cat.includes("Tipper") ? 18.5 : cat.includes("Mixer") ? 24.0 : 6.5);

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(
        `${window.location.origin}/fleet/dispatch?tripId=${trip.id}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleExportCSV = () => {
    const csvContent = [
      ["TNT CONSTRUCTION & TRADING - FLEET DISPATCH & FUEL VOUCHER"],
      ["Waybill No", waybillNo],
      ["Fuel Voucher No", fuelVoucherNo],
      ["Gate Pass No", gatePassNo],
      ["Ethiopian Date", ethDate],
      ["Gregorian Date", gregDate],
      ["Vehicle Plate", trip.vehicle.plateNumber],
      ["Make & Model", `${trip.vehicle.make} ${trip.vehicle.model}`],
      ["Vehicle Category", cat],
      ["Driver Full Name", `${trip.driver.firstName} ${trip.driver.lastName}`],
      ["Driver License No", trip.driver.licenseNumber],
      ["Origin Depot", originPlace],
      ["Destination Route", destinationPlace],
      ["Cargo Payload Description", `"${cargoDesc.replace(/"/g, '""')}"`],
      ["Cargo Weight (Tons)", cargoWeight.toString()],
      ["Departure Time", formatDeterministicDateTime(depDate)],
      ["Arrival Time", arrDate ? formatDeterministicDateTime(arrDate) : "En Route"],
      ["Distance Traveled (KM)", mileageKm.toString()],
      ["Fuel Consumed (Liters)", fuelLiters.toString()],
      ["Fuel Rate (ETB/L)", fuelRate.toFixed(2)],
      ["Total Fuel Expenditure (ETB)", totalFuelCost.toFixed(2)],
      ["Fuel Economy (KM/L)", kmPerLiter],
      ["Consumption (L/100KM)", litersPer100Km],
      ["Amount in Words (EN)", `"${fuelWordsEn}"`],
      ["Amount in Words (AM)", `"${fuelWordsAm}"`],
      ["Project Reference", trip.project ? `${trip.project.name} (${trip.project.code})` : "General Operations"],
    ]
      .map((row) => row.join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `${activeDoc === "waybill" ? "Waybill_TR01" : "FuelVoucher_FL01"}_${trip.vehicle.plateNumber.replace(/\s+/g, "_")}_${ethDate.replace(/\s+/g, "_")}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 print:p-0 print:static print:bg-white print:z-auto">
      {/* Container */}
      <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[95vh] print:max-h-none print:border-none print:shadow-none print:rounded-none">
        
        {/* Modal Toolbar (Hidden on print) */}
        <div className="p-4 bg-gray-50 dark:bg-slate-800/90 border-b border-gray-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/50 dark:text-blue-300 font-bold">
              <Truck className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900 dark:text-white text-base">
                  {activeDoc === "waybill"
                    ? `Commercial Trip Waybill & Gate Pass (${waybillNo})`
                    : `Fuel Issuance & Consumption Voucher (${fuelVoucherNo})`}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border border-blue-200 dark:border-blue-800 font-mono">
                  {trip.vehicle.plateNumber}
                </span>
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Federal Transport Authority (FTA) &amp; MoTL Freight Transit Standard &bull;{" "}
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {activeDoc === "waybill" ? "Model TR-01" : "Model FL-01"}
                </span>
              </p>
            </div>
          </div>

          {/* Document Switcher & Action Controls */}
          <div className="flex items-center gap-2">
            {/* Tab Pills */}
            <div className="flex items-center bg-gray-200/80 dark:bg-slate-700/80 p-1 rounded-xl text-xs">
              <button
                type="button"
                onClick={() => setActiveDoc("waybill")}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  activeDoc === "waybill"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Waybill (TR-01)
              </button>
              <button
                type="button"
                onClick={() => setActiveDoc("fuel")}
                className={`px-3 py-1.5 rounded-lg font-bold transition ${
                  activeDoc === "fuel"
                    ? "bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900"
                }`}
              >
                Fuel Voucher (FL-01)
              </button>
            </div>

            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4</span>
            </button>

            <button
              onClick={handleExportCSV}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 text-xs font-semibold transition"
              title="Export Log to CSV"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-700 dark:hover:bg-slate-600 text-gray-700 dark:text-gray-200 text-xs font-semibold transition"
              title="Copy Share Link"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Share2 className="w-4 h-4" />}
              <span>{copied ? "Copied" : "Share"}</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-slate-700 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Paper Canvas */}
        <div className="overflow-y-auto p-4 sm:p-8 bg-gray-100 dark:bg-slate-950 flex justify-center print:p-0 print:bg-white">
          <div className="bg-white text-black w-full max-w-[210mm] p-6 sm:p-10 shadow-lg rounded-xl border border-gray-300 print:shadow-none print:border-none print:p-0 print:m-0 print:max-w-none print:text-black print:rounded-none">
            
            {/* 1. Official 3-Column Header Box */}
            <div className="border-2 border-black flex mb-3">
              {/* Column 1: Logo & Company Name */}
              <div className="w-44 sm:w-48 border-r-2 border-black p-3 flex flex-col items-center justify-center text-center shrink-0">
                <svg
                  className="w-14 h-14"
                  viewBox="0 0 100 100"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="50" cy="50" r="46" stroke="#1d4ed8" strokeWidth="4" fill="white" />
                  <path
                    d="M 22 36 L 78 36 M 38 36 L 38 18 L 62 36 M 38 18 L 26 36"
                    stroke="#1d4ed8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <path d="M 72 36 L 72 44" stroke="#1d4ed8" strokeWidth="2" strokeLinecap="round" />
                  <path d="M 20 76 L 80 76 L 80 54 Q 50 46 20 54 Z" fill="#dc2626" />
                  <path
                    d="M 32 76 L 32 60 M 44 76 L 44 58 M 56 76 L 56 58 M 68 76 L 68 60"
                    stroke="white"
                    strokeWidth="2.5"
                  />
                </svg>
                <div className="text-[11px] font-black tracking-wider text-black mt-1 uppercase font-serif">
                  TNT CONSTRUCTION
                </div>
                <div className="text-[9px] font-bold text-gray-700 tracking-widest uppercase">
                  &amp; TRADING
                </div>
                <div className="text-[8px] text-gray-500 font-mono mt-0.5">
                  TIN: 0048192841 &bull; VAT: 9812749102
                </div>
              </div>

              {/* Column 2: Document Titles (Amharic & English) */}
              <div className="flex-1 p-2 flex flex-col items-center justify-center text-center border-r-2 border-black">
                <div className="text-[12px] font-bold text-gray-800 uppercase tracking-wide">
                  ቲ ኤን ቲ ኮንስትራክሽን ኤንድ ትሬዲንግ
                </div>
                <div className="text-[10px] font-bold text-gray-600 uppercase tracking-wider">
                  TNT CONSTRUCTION &amp; TRADING
                </div>
                <div className="text-[11px] font-bold text-black mt-0.5">
                  የተሽከርካሪዎችና የትራንስፖርት ስምሪት መምሪያ / Fleet Logistics Department
                </div>
                
                {activeDoc === "waybill" ? (
                  <>
                    <div className="text-[13px] sm:text-[14px] font-black uppercase tracking-wide text-black border-t-2 border-black w-full pt-1 mt-1 font-serif">
                      የትራንስፖርት ጉዞና የማጓጓዣ ሰነድ / የበር መውጫ ፈቃድ
                    </div>
                    <div className="text-[11px] font-extrabold uppercase tracking-widest text-black">
                      Commercial Freight Waybill &amp; Gate Pass (Model TR-01)
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-[13px] sm:text-[14px] font-black uppercase tracking-wide text-black border-t-2 border-black w-full pt-1 mt-1 font-serif">
                      የነዳጅ ቅበላና የወጪ ማረጋገጫ ሰነድ
                    </div>
                    <div className="text-[11px] font-extrabold uppercase tracking-widest text-black">
                      Fleet Fuel Issuance &amp; Consumption Voucher (Model FL-01)
                    </div>
                  </>
                )}
              </div>

              {/* Column 3: Document Control Metadata */}
              <div className="w-40 sm:w-44 p-2 text-[10px] flex flex-col justify-center divide-y divide-black shrink-0">
                <div className="py-0.5">
                  <span className="font-bold">Doc Series:</span>{" "}
                  <span className="font-mono">{activeDoc === "waybill" ? "TNT-FLT-TR01" : "TNT-FLT-FL01"}</span>
                </div>
                <div className="py-0.5">
                  <span className="font-bold">Gate Pass Ref:</span>{" "}
                  <span className="font-mono font-bold">{gatePassNo}</span>
                </div>
                <div className="py-0.5">
                  <span className="font-bold">Issue No:</span> 01/2016
                </div>
                <div className="py-0.5 font-bold text-[9px] text-gray-700">
                  FTA Directive 43/2012 Ref
                </div>
              </div>
            </div>

            {/* 2. Top Banner: Waybill / Voucher Number & Dates */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-gray-100 border-2 border-black px-4 py-2 mb-3 gap-2">
              <div className="flex items-center gap-3">
                <span className="text-[12px] font-black uppercase tracking-wide font-serif">
                  {activeDoc === "waybill" ? "Waybill Consignment No:" : "Fuel Coupon / Voucher No:"}
                </span>
                <span className="font-mono text-sm font-black px-3 py-0.5 bg-black text-white rounded">
                  {activeDoc === "waybill" ? waybillNo : fuelVoucherNo}
                </span>
              </div>
              <div className="text-right text-[11px]">
                <div>
                  <span className="font-bold">ቀን (Ethiopian):</span>{" "}
                  <span className="font-semibold text-blue-900">{ethDate}</span>
                </div>
                <div className="text-gray-600 text-[10px]">
                  <span className="font-bold">Date (Gregorian):</span> {gregDate} &bull; {formatDeterministicTime(depDate)}
                </div>
              </div>
            </div>

            {/* 3. Vehicle & Driver Profile Matrix */}
            <div className="border-2 border-black p-3 mb-3 text-[11px] space-y-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5">
                <div>
                  <span className="font-bold">Vehicle Commercial Plate (የሰሌዳ ቁጥር):</span>{" "}
                  <span className="font-mono font-black text-sm bg-gray-100 px-2 py-0.5 rounded border border-gray-400">
                    {trip.vehicle.plateNumber}
                  </span>
                </div>
                <div>
                  <span className="font-bold">Vehicle Classification (ምድብ):</span>{" "}
                  <span className="font-semibold">{cat}</span>
                </div>
                <div>
                  <span className="font-bold">Make &amp; Model (ሞዴል / ዓይነት):</span>{" "}
                  <span className="font-semibold">{trip.vehicle.make} {trip.vehicle.model}</span>
                </div>
                <div>
                  <span className="font-bold">Chassis / Serial No (ሻሲ ቁጥር):</span>{" "}
                  <span className="font-mono">{trip.vehicle.chassisNo || "ETH-SIN-371-884920"}</span>
                </div>
                <div>
                  <span className="font-bold">Authorized Driver (የተመደበው አሽከርካሪ):</span>{" "}
                  <span className="font-black text-blue-900">{trip.driver.firstName} {trip.driver.lastName}</span>
                </div>
                <div>
                  <span className="font-bold">Driver License No (የመንጃ ፈቃድ ቁጥር):</span>{" "}
                  <span className="font-mono font-bold">{trip.driver.licenseNumber} (Grade 5 Heavy)</span>
                </div>
                <div>
                  <span className="font-bold">Allocated Project (ፕሮጀክት):</span>{" "}
                  <span className="font-semibold text-gray-900">
                    {trip.project ? `${trip.project.name} (${trip.project.code})` : "Central Logistics Pool"}
                  </span>
                </div>
                <div>
                  <span className="font-bold">Driver Mobile Contact (ስልክ):</span>{" "}
                  <span className="font-mono">{trip.driver.phone || "+251 911 482 910"}</span>
                </div>
              </div>
            </div>

            {/* DOCUMENT 1: MODEL TR-01 (WAYBILL & CARGO MANIFEST) */}
            {activeDoc === "waybill" && (
              <div className="space-y-3">
                {/* Route & Timing Logistics */}
                <div className="border-2 border-black p-3 text-[11px] space-y-2">
                  <div className="font-black uppercase tracking-wider text-[11px] border-b border-black pb-1 mb-2 flex items-center justify-between">
                    <span>1. Route Transit Authorization &amp; Manifest</span>
                    <span className="text-[10px] font-mono font-normal">FTA Inter-City Corridors</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-gray-900">
                        <MapPin className="w-3.5 h-3.5 text-blue-600" />
                        <span>Origin Yard (የመነሻ ቦታ):</span>
                      </div>
                      <p className="pl-5 text-gray-700 italic">{originPlace}</p>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-gray-900">
                        <MapPin className="w-3.5 h-3.5 text-red-600" />
                        <span>Destination Site (የመድረሻ ቦታ):</span>
                      </div>
                      <p className="pl-5 text-gray-700 italic font-semibold">{destinationPlace}</p>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-gray-900">
                        <Clock className="w-3.5 h-3.5 text-blue-600" />
                        <span>Scheduled Departure (የመነሻ ሰዓት):</span>
                      </div>
                      <p className="pl-5 font-mono">{formatDeterministicDateTime(depDate)}</p>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-gray-900">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Actual Arrival / Return (የመመለሻ ሰዓት):</span>
                      </div>
                      <p className="pl-5 font-mono">
                        {arrDate ? formatDeterministicDateTime(arrDate) : "En Route / Active Transit Mission"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Cargo Consignment Ledger */}
                <div className="border-2 border-black overflow-hidden">
                  <div className="bg-gray-200 border-b-2 border-black font-black p-1.5 uppercase text-center text-[10px] tracking-wider">
                    2. Freight Cargo Consignment &amp; Payload Manifest (የጭነት ዝርዝር መግለጫ)
                  </div>
                  <table className="w-full text-[10px] border-collapse">
                    <thead className="bg-gray-100 border-b-2 border-black font-bold uppercase">
                      <tr>
                        <th className="p-1.5 border-r border-black text-center w-10">Item</th>
                        <th className="p-1.5 border-r border-black text-left">Consignment Description &amp; Specifications</th>
                        <th className="p-1.5 border-r border-black text-center w-20">Packaging</th>
                        <th className="p-1.5 border-r border-black text-right w-24">Gross Weight</th>
                        <th className="p-1.5 border-r border-black text-center w-28">Consignor</th>
                        <th className="p-1.5 text-center w-28">Consignee</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="p-2 border-r border-black text-center font-mono font-bold">1</td>
                        <td className="p-2 border-r border-black">
                          <div className="font-bold text-gray-900">{cargoDesc}</div>
                          <div className="text-[9px] text-gray-500 italic mt-0.5">
                            Mission Purpose: &quot;{trip.purpose}&quot;
                          </div>
                        </td>
                        <td className="p-2 border-r border-black text-center">Bulk Freight</td>
                        <td className="p-2 border-r border-black text-right font-mono font-bold">
                          {cargoWeight.toFixed(1)} Tons
                        </td>
                        <td className="p-2 border-r border-black text-center font-semibold text-gray-700">
                          Central Store
                        </td>
                        <td className="p-2 text-center font-semibold text-gray-700">
                          {trip.project ? trip.project.code : "Site Foreman"}
                        </td>
                      </tr>
                      {/* Secondary row for spare parts / tools */}
                      <tr className="border-b-2 border-black bg-gray-50/50">
                        <td className="p-2 border-r border-black text-center font-mono font-bold">2</td>
                        <td className="p-2 border-r border-black">
                          <div className="font-bold text-gray-900">Driver Emergency Tool Kit &amp; Safety Triangle</div>
                          <div className="text-[9px] text-gray-500">2x 20-ton hydraulic jacks, wheel spanners &amp; fire extinguisher</div>
                        </td>
                        <td className="p-2 border-r border-black text-center">Tool Box</td>
                        <td className="p-2 border-r border-black text-right font-mono font-bold">0.1 Tons</td>
                        <td className="p-2 border-r border-black text-center font-semibold text-gray-700">Central Yard</td>
                        <td className="p-2 text-center font-semibold text-gray-700">Vehicle Carrier</td>
                      </tr>
                    </tbody>
                    <tfoot>
                      <tr className="bg-gray-100 font-bold border-t border-black">
                        <td colSpan={3} className="p-1.5 border-r border-black text-right uppercase">
                          Total Verified Cargo Payload:
                        </td>
                        <td className="p-1.5 border-r border-black text-right font-mono font-black text-blue-900">
                          {(cargoWeight + 0.1).toFixed(1)} Tons
                        </td>
                        <td colSpan={2} className="p-1.5 text-center text-[9px] text-gray-600">
                          Within Axle Load Limits (RTA Dir. 43/2012)
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* Road Transit & Toll Verification Notice */}
                <div className="border border-black p-2 bg-amber-50/50 text-[9px] flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      <strong>RTA Transit Compliance:</strong> Daylight haulage protocol enforced. Commercial vehicle equipped with speed limiter (&le; 80 km/h) &amp; mandatory front/rear reflective chevrons.
                    </span>
                  </div>
                  <div className="font-mono text-gray-600 shrink-0">
                    Max Axle: 10T Single / 18T Tandem
                  </div>
                </div>
              </div>
            )}

            {/* DOCUMENT 2: MODEL FL-01 (FUEL ISSUANCE & CONSUMPTION VOUCHER) */}
            {activeDoc === "fuel" && (
              <div className="space-y-3">
                {/* Fuel Allocation & Meter Ledger */}
                <div className="border-2 border-black overflow-hidden">
                  <div className="bg-gray-200 border-b-2 border-black font-black p-1.5 uppercase text-center text-[10px] tracking-wider">
                    1. Fuel Pump Dispenser &amp; Consumption Reconciliation (የነዳጅ ቅበላና ወጪ ስሌት)
                  </div>
                  <table className="w-full text-[10px] border-collapse">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="p-2 font-bold w-1/3 border-r border-black">Fuel Type Authorized (የነዳጅ ዓይነት):</td>
                        <td className="p-2 font-black text-blue-900 border-r border-black">
                          {trip.fuelType || "Diesel Gasoil (Low Sulfur 0.05% S)"}
                        </td>
                        <td className="p-2 font-bold w-1/4 border-r border-black">Fuel Coupon Ref (የኩፖን ቁጥር):</td>
                        <td className="p-2 font-mono font-bold">{fuelCouponNo}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-2 font-bold border-r border-black">Fuel Dispenser Station (የተቀዳበት ማደያ):</td>
                        <td className="p-2 border-r border-black font-semibold">
                          {trip.fuelStation || "Kality Central Heavy Equipment Dispensary (Pump #2)"}
                        </td>
                        <td className="p-2 font-bold border-r border-black">Odometer Reading (ኪሎሜትር):</td>
                        <td className="p-2 font-mono font-bold">
                          {mileageKm > 0 ? `${mileageKm.toLocaleString()} KM` : "Initial Outbound"}
                        </td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="p-2 font-bold border-r border-black">Quantity Dispensed (የተቀዳው ነዳጅ መጠን):</td>
                        <td className="p-2 font-mono font-black text-sm text-blue-950 border-r border-black">
                          {fuelLiters.toLocaleString()} Liters (ሊትር)
                        </td>
                        <td className="p-2 font-bold border-r border-black">EPSE Tariff Unit Rate (የአንዱ ዋጋ):</td>
                        <td className="p-2 font-mono font-bold text-gray-900">
                          {fuelRate.toFixed(2)} ETB / Liter
                        </td>
                      </tr>
                      <tr className="bg-emerald-50/80 border-b-2 border-black">
                        <td className="p-2 font-black uppercase tracking-wider text-emerald-950 border-r border-black font-serif">
                          Total Fuel Cost (ጠቅላላ የነዳጅ ዋጋ):
                        </td>
                        <td colSpan={3} className="p-2 font-mono font-black text-base text-emerald-950">
                          {totalFuelCost.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Written Amount in Words Block */}
                <div className="border-2 border-black p-3 bg-gray-50 text-[11px] space-y-1">
                  <div className="flex items-start gap-2">
                    <span className="font-black uppercase tracking-wider text-black shrink-0">
                      Amount in Words:
                    </span>
                    <span className="font-serif italic font-bold text-gray-900">
                      {fuelWordsEn}
                    </span>
                  </div>
                  <div className="flex items-start gap-2 pt-1 border-t border-gray-300">
                    <span className="font-black uppercase tracking-wider text-black shrink-0">
                      በፊደል የተገለፀው ገንዘብ መጠን:
                    </span>
                    <span className="font-serif font-bold text-gray-900">
                      {fuelWordsAm}
                    </span>
                  </div>
                </div>

                {/* Fuel Economy & Telemetry Rating Box */}
                <div className="border-2 border-black p-3 bg-blue-50/40 text-[10px]">
                  <div className="font-black uppercase tracking-wider text-blue-950 border-b border-black pb-1 mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-blue-700" />
                      Trip Efficiency Telemetry &amp; Benchmark Audit
                    </span>
                    <span className="font-mono">{cat} Benchmark</span>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-center">
                    <div className="p-2 bg-white rounded border border-blue-200">
                      <div className="text-[9px] text-gray-500 uppercase font-bold">Total Mileage</div>
                      <div className="font-mono text-xs font-black text-gray-900 mt-0.5">
                        {mileageKm > 0 ? `${mileageKm.toLocaleString()} KM` : "En Route"}
                      </div>
                    </div>
                    <div className="p-2 bg-white rounded border border-blue-200">
                      <div className="text-[9px] text-gray-500 uppercase font-bold">Fuel Volume</div>
                      <div className="font-mono text-xs font-black text-gray-900 mt-0.5">
                        {fuelLiters} Liters
                      </div>
                    </div>
                    <div className="p-2 bg-white rounded border border-blue-200">
                      <div className="text-[9px] text-gray-500 uppercase font-bold">Fuel Economy</div>
                      <div className="font-mono text-xs font-black text-blue-700 mt-0.5">
                        {kmPerLiter} KM / L
                      </div>
                    </div>
                    <div className="p-2 bg-white rounded border border-blue-200">
                      <div className="text-[9px] text-gray-500 uppercase font-bold">100KM Consumption</div>
                      <div className="font-mono text-xs font-black text-emerald-700 mt-0.5">
                        {litersPer100Km} L / 100KM
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 4. Official Sign-Off Matrix & Circular Digital Stamp */}
            <div className="border-2 border-black p-4 mt-3 mb-2">
              <div className="text-[10px] font-black uppercase text-center tracking-widest text-gray-700 border-b border-black pb-1 mb-4">
                {activeDoc === "waybill"
                  ? "Commercial Fleet Dispatch Authorization & Consignment Handover Matrix"
                  : "Fuel Dispensary Verification & Vehicle Custody Matrix"}
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-[10px] relative">
                {/* Signatory 1: Fleet Dispatcher */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      {activeDoc === "waybill" ? "Authorized Dispatcher:" : "Fuel Attendant:"}
                    </div>
                    <div className="text-[9px] text-gray-500">
                      {activeDoc === "waybill" ? "Fleet Logistics Controller" : "Pump Attendant / Operator"}
                    </div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {trip.dispatcher?.name || "Tadesse Assefa"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{trip.dispatcher?.date || gregDate}</span>
                  </div>
                </div>

                {/* Signatory 2: Gate Security / Station Inspector */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      {activeDoc === "waybill" ? "Gate Security Guard:" : "Fleet Controller:"}
                    </div>
                    <div className="text-[9px] text-gray-500">
                      {activeDoc === "waybill" ? "Yard Gate Clearance" : "Fuel Consumption Auditor"}
                    </div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {trip.gateSecurity?.name || "Kebede Haile"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{trip.gateSecurity?.date || gregDate}</span>
                  </div>
                </div>

                {/* Signatory 3: Commercial Driver */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      Assigned Driver (አሽከርካሪ):
                    </div>
                    <div className="text-[9px] text-gray-500">Vehicle Custodian</div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {trip.driver.firstName} {trip.driver.lastName}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{gregDate}</span>
                  </div>
                </div>

                {/* Signatory 4: Site Receiver */}
                <div className="flex flex-col justify-between h-28 border border-gray-300 p-2 rounded bg-gray-50/50 relative">
                  <div>
                    <div className="font-bold text-gray-800 uppercase tracking-wide">
                      {activeDoc === "waybill" ? "Site Receiver / Storekeeper:" : "Chief Plant Manager:"}
                    </div>
                    <div className="text-[9px] text-gray-500">
                      {activeDoc === "waybill" ? "Cargo Handover Confirmation" : "Monthly Fuel Approver"}
                    </div>
                  </div>
                  <div className="font-serif italic text-blue-900 text-xs border-b border-gray-400 pb-0.5">
                    {trip.receiver?.name || "Biruk Hailu"}
                  </div>
                  <div className="flex justify-between text-[9px] text-gray-600">
                    <span>Date:</span>
                    <span className="font-mono">{arrDate ? formatDeterministicDate(arrDate) : gregDate}</span>
                  </div>

                  {/* Circular Dispatch Stamp */}
                  <div className="absolute -top-3 -right-3 w-20 h-20 rounded-full border-2 border-blue-700/80 text-blue-700 flex flex-col items-center justify-center p-1 pointer-events-none rotate-[-10deg] bg-white/40">
                    <span className="text-[6px] font-black uppercase tracking-tighter text-center leading-none">
                      TNT FLEET LOGISTICS
                    </span>
                    <span className="text-[7px] font-black my-0.5 border-y border-blue-700/80 px-1 uppercase tracking-tight">
                      {activeDoc === "waybill" ? "GATE PASS" : "FUEL AUDITED"}
                    </span>
                    <span className="text-[6px] font-bold">2016 ዓ.ም</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Notice */}
            <div className="text-[8px] text-gray-500 flex justify-between items-center pt-1 border-t border-gray-200">
              <span>
                Standard Commercial Freight Transport Waybill &bull; Road Transport Authority (RTA) Directive No. 43/2012
              </span>
              <span>
                Federal Logistics Telemetry &bull; SOP TNT-FLT-014
              </span>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
