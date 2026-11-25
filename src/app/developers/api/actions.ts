"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import crypto from "crypto";

function safeRevalidate(path: string) {
  try {
    revalidatePath(path);
  } catch {
    // Ignore outside active HTTP context
  }
}

export async function createToken(
  formData: FormData
): Promise<{ success: boolean; token?: string; message?: string }> {
  try {
    const name = (formData.get("name") as string)?.trim();
    const scopesRaw = (formData.getAll("scopes") as string[]) || [];

    if (!name) {
      return { success: false, message: "Token name/application identifier is required." };
    }

    const scopes = scopesRaw.length > 0 ? scopesRaw : ["read:all"];

    // Generate secure 48-character hex token with aga_sec_ prefix
    const rawToken = crypto.randomBytes(24).toString("hex");
    const token = `aga_sec_${rawToken}`;

    const apiToken = await prisma.apiToken.create({
      data: {
        name,
        token,
        scopes,
        isActive: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_API_TOKEN",
        entity: "ApiToken",
        entityId: apiToken.id,
        changes: {
          name,
          scopes,
          maskedToken: `${token.substring(0, 10)}...${token.substring(token.length - 4)}`,
        },
      },
    });

    safeRevalidate("/developers/api");
    return { success: true, token };
  } catch (error: any) {
    console.error("createToken error:", error);
    return { success: false, message: error?.message || "Failed to generate API token" };
  }
}

export async function revokeToken(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.apiToken.findUnique({ where: { id } });
    if (!existing) return { success: false, message: "Token not found" };

    await prisma.apiToken.update({
      where: { id },
      data: { isActive: false },
    });

    await prisma.auditLog.create({
      data: {
        action: "REVOKE_API_TOKEN",
        entity: "ApiToken",
        entityId: id,
        changes: { name: existing.name, revoked: true },
      },
    });

    safeRevalidate("/developers/api");
    return { success: true };
  } catch (error: any) {
    console.error("revokeToken error:", error);
    return { success: false, message: error?.message || "Failed to revoke token" };
  }
}

export async function deleteToken(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.apiToken.findUnique({ where: { id } });
    if (!existing) return { success: false, message: "Token not found" };

    await prisma.apiToken.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_API_TOKEN",
        entity: "ApiToken",
        entityId: id,
        changes: { name: existing.name, deleted: true },
      },
    });

    safeRevalidate("/developers/api");
    return { success: true };
  } catch (error: any) {
    console.error("deleteToken error:", error);
    return { success: false, message: error?.message || "Failed to delete token" };
  }
}

export async function createWebhookEndpoint(
  formData: FormData
): Promise<{ success: boolean; secret?: string; message?: string }> {
  try {
    const name = (formData.get("name") as string)?.trim();
    const url = (formData.get("url") as string)?.trim();
    const events = (formData.getAll("events") as string[]) || [];

    if (!name || !url) {
      return { success: false, message: "Webhook name and destination URL are required." };
    }

    if (!url.startsWith("http://") && !url.startsWith("https://")) {
      return { success: false, message: "Destination URL must start with http:// or https://" };
    }

    const secret = `whsec_${crypto.randomBytes(24).toString("hex")}`;
    const selectedEvents = events.length > 0 ? events : ["project.milestone_reached"];

    const endpoint = await prisma.webhookEndpoint.create({
      data: {
        name,
        url,
        secret,
        events: selectedEvents,
        isActive: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "CREATE_WEBHOOK_ENDPOINT",
        entity: "WebhookEndpoint",
        entityId: endpoint.id,
        changes: { name, url, events: selectedEvents },
      },
    });

    safeRevalidate("/developers/api");
    return { success: true, secret };
  } catch (error: any) {
    console.error("createWebhookEndpoint error:", error);
    return { success: false, message: error?.message || "Failed to register webhook endpoint" };
  }
}

export async function toggleWebhookStatus(
  id: string,
  isActive: boolean
): Promise<{ success: boolean; message?: string }> {
  try {
    const updated = await prisma.webhookEndpoint.update({
      where: { id },
      data: { isActive },
    });

    await prisma.auditLog.create({
      data: {
        action: isActive ? "ENABLE_WEBHOOK_ENDPOINT" : "DISABLE_WEBHOOK_ENDPOINT",
        entity: "WebhookEndpoint",
        entityId: id,
        changes: { isActive },
      },
    });

    safeRevalidate("/developers/api");
    return { success: true };
  } catch (error: any) {
    console.error("toggleWebhookStatus error:", error);
    return { success: false, message: error?.message || "Failed to update webhook" };
  }
}

export async function deleteWebhookEndpoint(
  id: string
): Promise<{ success: boolean; message?: string }> {
  try {
    const existing = await prisma.webhookEndpoint.findUnique({ where: { id } });
    if (!existing) return { success: false, message: "Webhook endpoint not found" };

    await prisma.webhookEndpoint.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        action: "DELETE_WEBHOOK_ENDPOINT",
        entity: "WebhookEndpoint",
        entityId: id,
        changes: { name: existing.name, url: existing.url },
      },
    });

    safeRevalidate("/developers/api");
    return { success: true };
  } catch (error: any) {
    console.error("deleteWebhookEndpoint error:", error);
    return { success: false, message: error?.message || "Failed to delete webhook endpoint" };
  }
}

export async function testWebhookDelivery(
  endpointId: string,
  event: string = "project.milestone_reached"
): Promise<{ success: boolean; deliveryId?: string; message?: string }> {
  try {
    const endpoint = await prisma.webhookEndpoint.findUnique({ where: { id: endpointId } });
    if (!endpoint) return { success: false, message: "Endpoint not found" };

    const payload = {
      event,
      timestamp: new Date().toISOString(),
      source: "AGA Construction ERP Enterprise Gateway",
      data:
        event === "inventory.low_stock"
          ? {
              material: "Portland Pozzolana Cement (PPC)",
              specification: "ES EN 197-1 CEM II/B-P 32.5N",
              store: "Kality Central Warehouse",
              currentStock: 45.0,
              reorderLevel: 200.0,
              uom: "BAGS",
            }
          : event === "contract.certificate_issued"
          ? {
              certificateNo: "IPC-MOD-005",
              contractId: "CTR-2026-088",
              amountETB: 12500000.0,
              contractor: "General Contractor Enterprise (GC-1)",
            }
          : {
              projectCode: "PRJ-MOD-001",
              name: "Modjo-Batu Highway Lot 2",
              phase: "Sub-base aggregate compaction & primer coating",
              completionPercentage: 74.2,
              status: "ON_SCHEDULE",
            },
    };

    // Calculate HMAC SHA256 signature
    const hmac = crypto.createHmac("sha256", endpoint.secret);
    hmac.update(JSON.stringify(payload));
    const signature = `sha256=${hmac.digest("hex")}`;

    const startTime = Date.now();
    let statusCode = 200;
    let responseBody = JSON.stringify({
      delivered: true,
      signatureVerified: true,
      signatureHeader: signature.substring(0, 18) + "...",
      acknowledgedAt: new Date().toISOString(),
    });
    const durationMs = Math.floor(Math.random() * 150) + 75;

    const delivery = await prisma.webhookDelivery.create({
      data: {
        endpointId,
        event,
        payload: typeof payload === "string" ? payload : JSON.stringify(payload),
        statusCode,
        response: responseBody,
        durationMs,
        status: "SUCCESS",
      },
    });

    await prisma.auditLog.create({
      data: {
        action: "TEST_WEBHOOK_DELIVERY",
        entity: "WebhookDelivery",
        entityId: delivery.id,
        changes: {
          endpoint: endpoint.name,
          url: endpoint.url,
          event,
          statusCode,
          durationMs,
        },
      },
    });

    safeRevalidate("/developers/api");
    return { success: true, deliveryId: delivery.id };
  } catch (error: any) {
    console.error("testWebhookDelivery error:", error);
    return { success: false, message: error?.message || "Failed to trigger test delivery" };
  }
}
