import { prisma } from "@/lib/prisma";
import Link from "next/link";
import {
  Building2,
  Phone,
  Mail,
  FileText,
  CheckCircle,
  XCircle,
  ShieldAlert,
  ArrowLeft,
  DollarSign,
  ShoppingCart,
  BadgeCheck,
  MapPin,
  Users,
} from "lucide-react";
import {
  RegisterVendorModal,
  EditVendorModal,
  VendorStatusButton,
} from "./VendorModals";

export default async function VendorsPage() {
  const vendors = await prisma.supplier.findMany({
    orderBy: { name: "asc" },
    include: {
      purchaseOrders: {
        select: { id: true, totalAmount: true, status: true },
      },
    },
  });

  // KPI Calculations
  const totalVendors = vendors.length;
  const activeVendors = vendors.filter((v) => v.status === "ACTIVE").length;
  const blacklistedVendors = vendors.filter((v) => v.status === "BLACKLISTED").length;

  const totalOrders = vendors.reduce((sum, v) => sum + v.purchaseOrders.length, 0);
  const totalSpent = vendors.reduce(
    (sum, v) =>
      sum +
      v.purchaseOrders
        .filter((po) => po.status === "APPROVED" || po.status === "RECEIVED")
        .reduce((poSum, po) => poSum + Number(po.totalAmount), 0),
    0
  );

  const tinCompliantCount = vendors.filter((v) => v.tinNumber && v.tinNumber.trim().length > 0).length;
  const tinComplianceRate = totalVendors > 0 ? Math.round((tinCompliantCount / totalVendors) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Executive Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
        <div>
          <Link
            href="/procurement"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Procurement Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              PM-PM • Vendor Master Engine
            </span>
          </div>
          <h1 className="text-2xl font-black text-gray-900 dark:text-white mt-1">
            Approved Vendors & Supplier Directory
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Maintain pre-qualified suppliers, verify Ethiopian TIN/VAT certificates, monitor procurement spend, and manage vendor compliance.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <RegisterVendorModal />
        </div>
      </div>

      {/* 4 Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Approved Suppliers</span>
            <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-gray-900 dark:text-white">
            {totalVendors} <span className="text-xs font-normal text-gray-500">Vendors</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Active: <strong className="text-emerald-600">{activeVendors}</strong></span>
            <span>Debarred: <strong className="text-rose-600">{blacklistedVendors}</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Purchase Orders Issued</span>
            <ShoppingCart className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {totalOrders} <span className="text-xs font-normal text-gray-500">Orders</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Contracts & Deliveries</span>
            <span>Fulfillment Pipeline</span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">Total Procurement Spend</span>
            <DollarSign className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {(totalSpent / 1_000_000).toFixed(2)}M <span className="text-xs font-normal">ETB</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Disbursed & Committed: <strong>{totalSpent.toLocaleString()} ETB</strong></span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-gray-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-gray-500 dark:text-gray-400">TIN & Tax Compliance</span>
            <BadgeCheck className="w-5 h-5 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-amber-500">
            {tinComplianceRate}% <span className="text-xs font-normal text-gray-500">Verified</span>
          </div>
          <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 flex items-center justify-between">
            <span>Compliant: <strong>{tinCompliantCount} of {totalVendors}</strong></span>
            <span>MoREV Standards</span>
          </div>
        </div>
      </div>

      {/* Vendors Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vendors.length === 0 ? (
          <div className="col-span-full p-12 text-center text-gray-500 dark:text-gray-400 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm">
            <Building2 className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-base font-bold text-gray-900 dark:text-white">No Vendors Registered</h3>
            <p className="text-xs text-gray-500 mt-1">
              Click &ldquo;Register Vendor&rdquo; above to onboard your first supplier.
            </p>
          </div>
        ) : (
          vendors.map((vendor) => {
            const vendorOrders = vendor.purchaseOrders.length;
            const vendorSpent = vendor.purchaseOrders
              .filter((po) => po.status === "APPROVED" || po.status === "RECEIVED")
              .reduce((sum, po) => sum + Number(po.totalAmount), 0);

            return (
              <div
                key={vendor.id}
                className="bg-white dark:bg-slate-900 shadow-sm rounded-2xl overflow-hidden border border-gray-200 dark:border-slate-800 hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  {/* Card Header */}
                  <div className="p-5 border-b border-gray-100 dark:border-slate-800 bg-gray-50/50 dark:bg-slate-800/40 flex justify-between items-start">
                    <div className="flex items-center gap-3">
                      <div className="h-11 w-11 bg-blue-50 dark:bg-blue-950/50 rounded-xl flex items-center justify-center text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-900/50 shrink-0">
                        <Building2 className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base font-bold text-gray-900 dark:text-white truncate">
                          {vendor.name}
                        </h3>
                        <div className="text-[11px] font-mono text-blue-600 dark:text-blue-400 font-semibold">
                          {vendor.supplierCode}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <EditVendorModal vendor={vendor} />
                      <VendorStatusButton vendorId={vendor.id} currentStatus={vendor.status} />
                    </div>
                  </div>

                  {/* Card Body / Details */}
                  <div className="p-5 space-y-2.5 text-xs text-gray-600 dark:text-gray-300">
                    {vendor.contactPerson && (
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-gray-400 shrink-0" />
                        <span className="font-medium text-gray-800 dark:text-gray-200">
                          {vendor.contactPerson}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                      <span>{vendor.phone || "No phone registered"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="truncate">{vendor.email || "No email on record"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-gray-400 shrink-0" />
                      <span className="font-mono">
                        TIN: {vendor.tinNumber ? (
                          <strong className="text-gray-900 dark:text-white">{vendor.tinNumber}</strong>
                        ) : (
                          <span className="text-amber-600 dark:text-amber-400 italic">Unverified</span>
                        )}
                      </span>
                    </div>
                    {vendor.address && (
                      <div className="flex items-start gap-2 pt-1">
                        <MapPin className="w-4 h-4 text-gray-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2 text-gray-500 dark:text-gray-400">{vendor.address}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-5 py-3 bg-gray-50 dark:bg-slate-800/40 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400 border-t border-gray-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        vendor.status === "ACTIVE"
                          ? "bg-emerald-500"
                          : vendor.status === "BLACKLISTED"
                          ? "bg-rose-500"
                          : "bg-gray-400"
                      }`}
                    />
                    <span className="font-semibold text-gray-700 dark:text-gray-300 uppercase text-[10px]">
                      {vendor.status}
                    </span>
                    <span>•</span>
                    <span>{vendorOrders} Orders</span>
                  </div>
                  <span className="font-bold text-gray-900 dark:text-white font-mono">
                    {vendorSpent.toLocaleString()} ETB
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Statutory Guidelines & MoREV Supplier Qualification Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 border border-gray-200 dark:border-slate-800 shadow-sm">
        <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-blue-600" />
          Ministry of Revenue (MoREV) & PPPA Supplier Qualification Protocols
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-gray-600 dark:text-gray-300">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-blue-600" /> TIN & VAT 15% Verification
            </div>
            <p className="text-[11px] leading-relaxed">
              All supplier payments require valid 10-digit Tax Identification Numbers (TIN) and Value Added Tax (VAT 15%) registration certificates. Payments without valid electronic tax invoices trigger mandatory 2% withholding tax deduction.
            </p>
            <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400">
              Statutory Law: Proclamation No. 979/2016
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-rose-600" /> PPPA Debarment Cross-Check
            </div>
            <p className="text-[11px] leading-relaxed">
              Suppliers must be verified against the Public Procurement and Property Authority (PPPA) debarred list before purchase order award. Blacklisted vendors cannot receive contract advances or supply materials.
            </p>
            <div className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              Procurement Rule: PPPA-DEBAR-CHECK-08
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 space-y-2">
            <div className="font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-emerald-600" /> ESA Material Quality Standards
            </div>
            <p className="text-[11px] leading-relaxed">
              Suppliers of structural construction inputs (OPC 42.5N Cement, Grade 60 Rebar, Coarse Crushed Aggregates) must provide valid Ethiopian Standards Agency (ESA) batch conformity certificates with every delivery.
            </p>
            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Standard: CES 01 / ES ISO 9001
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
