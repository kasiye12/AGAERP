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

  const formattedTokens = tokens.map((t) => ({
    ...t,
    scopes: typeof t.scopes === "string" ? (t.scopes.startsWith("[") ? JSON.parse(t.scopes) : t.scopes.split(",")) : (t.scopes || []),
  }));
  const formattedEndpoints = endpoints.map((e) => ({
    ...e,
    events: typeof e.events === "string" ? (e.events.startsWith("[") ? JSON.parse(e.events) : e.events.split(",")) : (e.events || []),
  }));

  return (
    <div className="pb-16">
      <DeveloperApiClientView tokens={formattedTokens as any} endpoints={formattedEndpoints as any} />
    </div>
  );
}
