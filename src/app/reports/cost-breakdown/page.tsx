import { prisma } from "@/lib/prisma";
import { CostBreakdownClientView } from "./CostBreakdownClientView";

export const metadata = {
  title: "30-Column Budget & Cost Breakdown Report | TNT Construction ERP",
  description:
    "Engineering Standard 30-Column BOQ Rate vs Labour, Material & Equipment Resource Breakdown with Profitability Analysis",
};

export default async function CostBreakdownPage() {
  const [projects, companySetting] = await Promise.all([
    prisma.project.findMany({
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.companySetting.findUnique({
      where: { id: "default" },
    }),
  ]);

  return (
    <CostBreakdownClientView
      projects={projects}
      companySetting={companySetting}
    />
  );
}
