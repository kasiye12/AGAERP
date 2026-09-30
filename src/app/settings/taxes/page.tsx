import { prisma } from "@/lib/prisma";
import { TaxesClientView } from "./TaxesClientView";

export const dynamic = "force-dynamic";

export default async function TaxesConfigurationPage() {
  const taxes = await prisma.taxConfig.findMany({
    orderBy: [
      { taxType: "asc" },
      { code: "asc" },
    ],
  });

  const serializedTaxes = taxes.map((t) => ({
    id: t.id,
    code: t.code,
    name: t.name,
    nameAmharic: t.nameAmharic,
    rate: Number(t.rate),
    taxType: t.taxType,
    applicableTo: t.applicableTo,
    thresholdAmount: t.thresholdAmount ? Number(t.thresholdAmount) : null,
    isStatutory: t.isStatutory,
    legalArticle: t.legalArticle,
    description: t.description,
    isActive: t.isActive,
  }));

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <TaxesClientView initialTaxes={serializedTaxes} />
    </div>
  );
}
