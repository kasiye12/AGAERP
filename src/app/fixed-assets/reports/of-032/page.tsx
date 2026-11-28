import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { OF032ClientView } from "./OF032ClientView";
import { redirect } from "next/navigation";

export const metadata = {
  title: "OF/AGA/FIN/032 Fixed Asset Capital Register & Depreciation Schedule Dossier • TNT ERP",
  description: "Official Capital Asset Register, Asset Tagging, Depreciation Ledger, and Property Handover Dossier.",
};

export default async function FixedAssetRegisterReportPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/auth/signin");
  }

  const assetsRaw = await prisma.fixedAsset.findMany({
    orderBy: [{ purchaseDate: "desc" }, { assetCode: "asc" }],
    include: {
      equipment: {
        select: {
          id: true,
          name: true,
          plateNumber: true,
          model: true,
          serialNumber: true,
        },
      },
      transfers: {
        orderBy: { transferDate: "desc" },
        select: {
          id: true,
          transferNo: true,
          fromLocation: true,
          toLocation: true,
          fromCustodian: true,
          toCustodian: true,
          transferDate: true,
          transferReason: true,
          authorizedBy: true,
          status: true,
        },
      },
      maintenances: {
        orderBy: { serviceDate: "desc" },
        select: {
          id: true,
          maintenanceNo: true,
          serviceType: true,
          serviceDate: true,
          cost: true,
          provider: true,
          meterReading: true,
          description: true,
          status: true,
        },
      },
    },
  });

  const now = new Date();
  const serializedAssets = assetsRaw.map((a) => {
    const cost = Number(a.purchaseValue) || 0;
    const salvage = Number(a.salvageValue) || 0;
    const rate = Number(a.depreciationRate) || 10;
    const usefulLife = a.usefulLifeYears || (rate > 0 ? Math.round(100 / rate) : 10);

    const startDate = a.serviceStart ? new Date(a.serviceStart) : new Date(a.purchaseDate);
    const elapsedDays = Math.max(0, (now.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
    const elapsedYears = elapsedDays / 365.25;

    const depreciableBase = Math.max(0, cost - salvage);
    const annualDeprec = (depreciableBase * rate) / 100;
    const accumDeprec = Math.min(depreciableBase, Math.round(annualDeprec * elapsedYears * 100) / 100);
    const netBookVal = Math.max(salvage, Math.round((cost - accumDeprec) * 100) / 100);

    const totalMaintenanceCost = a.maintenances.reduce((sum, m) => sum + (Number(m.cost) || 0), 0);

    return {
      id: a.id,
      assetCode: a.assetCode,
      name: a.name,
      category: a.category,
      subCategory: a.subCategory,
      ownershipType: a.ownershipType,
      location: a.location || "Head Office",
      custodian: a.custodian || "General Custody",
      department: a.department,
      serialNumber: a.serialNumber || a.equipment?.serialNumber || null,
      modelNumber: a.modelNumber || a.equipment?.model || null,
      plateNumber: a.equipment?.plateNumber || null,
      purchaseDate: a.purchaseDate.toISOString(),
      serviceStartDate: a.serviceStart ? a.serviceStart.toISOString() : null,
      usefulLifeYears: usefulLife,
      depreciationRate: rate,
      purchaseValue: cost,
      salvageValue: salvage,
      annualDepreciation: annualDeprec,
      accumulatedDepreciation: accumDeprec,
      netBookValue: netBookVal,
      status: a.status,
      transfers: a.transfers.map((t) => ({
        id: t.id,
        transferNo: t.transferNo,
        fromLocation: t.fromLocation,
        toLocation: t.toLocation,
        fromCustodian: t.fromCustodian,
        toCustodian: t.toCustodian,
        transferDate: t.transferDate.toISOString(),
        transferReason: t.transferReason,
        authorizedBy: t.authorizedBy,
        status: t.status,
      })),
      maintenances: a.maintenances.map((m) => ({
        id: m.id,
        maintenanceNo: m.maintenanceNo,
        serviceType: m.serviceType,
        serviceDate: m.serviceDate.toISOString(),
        cost: Number(m.cost) || 0,
        provider: m.provider,
        meterReading: m.meterReading,
        description: m.description,
        status: m.status,
      })),
      totalTransfersCount: a.transfers.length,
      totalMaintenanceCost,
    };
  });

  return <OF032ClientView initialAssets={serializedAssets} />;
}
