import { prisma } from "@/lib/prisma";
import { headers } from "next/headers";

export async function validateApiToken() {
  const headersList = await headers();
  const authorization = headersList.get("authorization");

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return false;
  }

  const token = authorization.split(" ")[1];

  const apiToken = await prisma.apiToken.findUnique({
    where: { token }
  });

  if (!apiToken || !apiToken.isActive) {
    return false;
  }

  // Update last used asynchronously
  prisma.apiToken.update({
    where: { id: apiToken.id },
    data: { lastUsedAt: new Date() }
  }).catch(console.error);

  return true;
}
