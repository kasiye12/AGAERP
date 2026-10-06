import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function seedTaxConfigs() {
  console.log("Seeding Statutory Ethiopian Tax & Withholding Configurations...");

  const defaultTaxes = [
    {
      code: "VAT-15",
      name: "Value Added Tax (VAT 15%)",
      nameAmharic: "የተጨማሪ እሴት ታክስ (15%)",
      rate: 15.00,
      taxType: "VAT",
      applicableTo: "ALL",
      thresholdAmount: 0.00,
      isStatutory: true,
      legalArticle: "Value Added Tax Proclamation No. 285/2002 Art. 7",
      description: "Standard statutory 15% VAT applicable on all taxable supplies of goods, services, and construction works.",
      isActive: true,
    },
    {
      code: "WHT-GOODS-3",
      name: "Withholding Tax on Goods (3%)",
      nameAmharic: "የዕቃዎች አቅርቦት ቅድመ ግብር (3%)",
      rate: 3.00,
      taxType: "WITHHOLDING",
      applicableTo: "ALL",
      thresholdAmount: 10000.00,
      isStatutory: true,
      legalArticle: "Income Tax Proclamation No. 979/2016 Art. 92(1)",
      description: "Mandatory 3% withholding on payments for supply of goods exceeding ETB 10,000 in a single transaction or contract.",
      isActive: true,
    },
    {
      code: "WHT-SERV-3",
      name: "Withholding Tax on Services (3%)",
      nameAmharic: "የአገልግሎት አቅርቦት ቅድመ ግብር (3%)",
      rate: 3.00,
      taxType: "WITHHOLDING",
      applicableTo: "ALL",
      thresholdAmount: 3000.00,
      isStatutory: true,
      legalArticle: "Income Tax Proclamation No. 979/2016 Art. 92(2)",
      description: "Mandatory 3% withholding on payments for rendering of services or professional consulting exceeding ETB 3,000.",
      isActive: true,
    },
    {
      code: "WHT-NONTIN-30",
      name: "Non-TIN / Non-Compliant Withholding Penalty (30%)",
      nameAmharic: "የግብር ከፋይ መለያ (TIN) ለሌላቸው የሚቆረጥ ቅድመ ግብር (30%)",
      rate: 30.00,
      taxType: "WITHHOLDING",
      applicableTo: "PAYMENT_VOUCHER",
      thresholdAmount: 0.00,
      isStatutory: true,
      legalArticle: "Income Tax Proclamation No. 979/2016 Art. 92(4)",
      description: "Statutory 30% withholding penalty levied against payees or suppliers failing to produce a valid 10-digit TIN.",
      isActive: true,
    },
    {
      code: "TOT-GOODS-2",
      name: "Turnover Tax on Goods (2%)",
      nameAmharic: "የተርን ኦቨር ታክስ - ዕቃዎች (2%)",
      rate: 2.00,
      taxType: "TOT",
      applicableTo: "ALL",
      thresholdAmount: 0.00,
      isStatutory: true,
      legalArticle: "Turnover Tax Proclamation No. 308/2002 Art. 4",
      description: "2% turnover tax for businesses supplied by small non-VAT registered category C suppliers.",
      isActive: true,
    },
    {
      code: "TOT-SERV-10",
      name: "Turnover Tax on Services (10%)",
      nameAmharic: "የተርን ኦቨር ታክስ - አገልግሎቶች (10%)",
      rate: 10.00,
      taxType: "TOT",
      applicableTo: "ALL",
      thresholdAmount: 0.00,
      isStatutory: true,
      legalArticle: "Turnover Tax Proclamation No. 308/2002 Art. 4",
      description: "10% turnover tax for non-VAT registered service contractors and specialized consultants.",
      isActive: true,
    },
    {
      code: "RETENTION-5",
      name: "Construction Works Performance Retention (5%)",
      nameAmharic: "የውል አፈጻጸም ዋስትና ማቆያ (5%)",
      rate: 5.00,
      taxType: "RETENTION",
      applicableTo: "ALL",
      thresholdAmount: 0.00,
      isStatutory: false,
      legalArticle: "MoWUD / PPA Standard Conditions of Contract Clause 60",
      description: "5% retention deducted from interim valuation payments, releaseable upon Defect Liability Certificate issuance.",
      isActive: true,
    },
    {
      code: "RETENTION-10",
      name: "Subcontractor Retention (10%)",
      nameAmharic: "የንዑስ ተቋራጭ ማቆያ (10%)",
      rate: 10.00,
      taxType: "RETENTION",
      applicableTo: "ALL",
      thresholdAmount: 0.00,
      isStatutory: false,
      legalArticle: "Enterprise Subcontract Terms",
      description: "10% retention withheld on structural and electro-mechanical trade subcontracts.",
      isActive: true,
    },
    {
      code: "CUSTOMS-DUTY-20",
      name: "Customs Import Duty (20%)",
      nameAmharic: "የጉምሩክ አስመጪ ቀረጥ (20%)",
      rate: 20.00,
      taxType: "CUSTOMS",
      applicableTo: "PURCHASE_ORDER",
      thresholdAmount: 0.00,
      isStatutory: true,
      legalArticle: "Customs Proclamation No. 859/2014 & Tariff Code",
      description: "Customs import duty on heavy plant machinery spare parts and specialized chemical admixtures.",
      isActive: true,
    },
    {
      code: "STAMP-DUTY-1",
      name: "Stamp Duty on Commercial Contracts (1%)",
      nameAmharic: "የቴምብር ቀረጥ (1%)",
      rate: 1.00,
      taxType: "STAMP_DUTY",
      applicableTo: "ALL",
      thresholdAmount: 0.00,
      isStatutory: true,
      legalArticle: "Stamp Duty Proclamation No. 110/1998 Art. 3",
      description: "1% stamp duty levied on legally executed commercial supply agreements and procurement awards.",
      isActive: true,
    },
  ];

  for (const tax of defaultTaxes) {
    await prisma.taxConfig.upsert({
      where: { code: tax.code },
      update: {
        name: tax.name,
        nameAmharic: tax.nameAmharic,
        rate: tax.rate,
        taxType: tax.taxType,
        applicableTo: tax.applicableTo,
        thresholdAmount: tax.thresholdAmount,
        isStatutory: tax.isStatutory,
        legalArticle: tax.legalArticle,
        description: tax.description,
        isActive: tax.isActive,
      },
      create: tax,
    });
  }

  console.log(`Successfully seeded ${defaultTaxes.length} tax configurations.`);
}

if (require.main === module) {
  seedTaxConfigs()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
