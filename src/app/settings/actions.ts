"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function runSystemDiagnostic(): Promise<{
  success: boolean;
  latencyMs: number;
  message: string;
}> {
  const startTime = Date.now();

  try {
    // Perform query to test DB latency
    await prisma.$queryRaw`SELECT 1`;
    const latencyMs = Date.now() - startTime;

    // Log diagnostic audit entry
    await prisma.auditLog.create({
      data: {
        action: "SYSTEM_DIAGNOSTIC",
        entity: "Database",
        changes: {
          latencyMs,
          status: "HEALTHY",
          checkedAt: new Date().toISOString(),
        },
      },
    });

    revalidatePath("/settings");

    return {
      success: true,
      latencyMs,
      message: `Database ping successful (${latencyMs}ms). Health: 100% OK.`,
    };
  } catch (error: any) {
    return {
      success: false,
      latencyMs: Date.now() - startTime,
      message: error?.message || "Diagnostic check encountered an error.",
    };
  }
}
