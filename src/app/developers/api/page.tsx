import { prisma } from "@/lib/prisma";
import { DeveloperApiClientView } from "./DeveloperApiClientView";

export const dynamic = "force-dynamic";

export default async function DeveloperApiPage() {
  const [tokens, endpoints] = await Promise.all([
    prisma.apiToken.findMany({
      orderBy: { createdAt: "desc" },
    }),
    prisma.webhookEndpoint.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        deliveries: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    }),
  ]);

  return (
    <div className="pb-16">
      <DeveloperApiClientView tokens={tokens} endpoints={endpoints} />
    </div>
  );
}
