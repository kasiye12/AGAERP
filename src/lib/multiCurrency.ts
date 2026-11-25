/**
 * Ethiopian Multi-Currency & Foreign Exchange (Forex) Engine
 * In accordance with:
 * 1. National Bank of Ethiopia (NBE) Foreign Exchange Directives (FXD/01/2024 & FXD/02/2024)
 * 2. Commercial Bank of Ethiopia (CBE) Market Indicative Rates
 * 3. IFRS IAS 21: The Effects of Changes in Foreign Exchange Rates
 * 4. Ethiopian Customs Commission (ECC) Tariff Valuation Guidelines
 */

import { prisma } from "./prisma";
import { formatEthiopianDate } from "./ethiopianCalendar";
export * from "./multiCurrencyCalculations";
import { SUPPORTED_CURRENCIES } from "./multiCurrencyCalculations";

/**
 * Auto-seeds baseline exchange rates if none exist
 */
export async function getOrSeedExchangeRates() {
  const existing = await prisma.exchangeRate.findMany({
    orderBy: { rateDate: "desc" },
    take: 20,
  });

  if (existing.length > 0) {
    return existing;
  }

  const today = new Date();
  const dateEth = formatEthiopianDate(today, "short");

  const seeded = await Promise.all([
    prisma.exchangeRate.create({
      data: {
        currency: "USD",
        rateDate: today,
        rateDateEth: dateEth,
        bankSource: "Commercial Bank of Ethiopia (CBE)",
        buyingRate: 134.805,
        sellingRate: 137.501,
        midRate: 136.153,
        isOfficialNbe: true,
        notes: "NBE Indicative Interbank FX Fixing",
      },
    }),
    prisma.exchangeRate.create({
      data: {
        currency: "EUR",
        rateDate: today,
        rateDateEth: dateEth,
        bankSource: "Commercial Bank of Ethiopia (CBE)",
        buyingRate: 146.102,
        sellingRate: 149.024,
        midRate: 147.563,
        isOfficialNbe: true,
        notes: "CBE Commercial Indicative Rate",
      },
    }),
    prisma.exchangeRate.create({
      data: {
        currency: "GBP",
        rateDate: today,
        rateDateEth: dateEth,
        bankSource: "Commercial Bank of Ethiopia (CBE)",
        buyingRate: 173.21,
        sellingRate: 176.674,
        midRate: 174.942,
        isOfficialNbe: true,
        notes: "CBE Commercial Indicative Rate",
      },
    }),
    prisma.exchangeRate.create({
      data: {
        currency: "CNY",
        rateDate: today,
        rateDateEth: dateEth,
        bankSource: "Commercial Bank of Ethiopia (CBE)",
        buyingRate: 18.72,
        sellingRate: 19.094,
        midRate: 18.907,
        isOfficialNbe: true,
        notes: "CBE Commercial Indicative Rate",
      },
    }),
    prisma.exchangeRate.create({
      data: {
        currency: "AED",
        rateDate: today,
        rateDateEth: dateEth,
        bankSource: "Commercial Bank of Ethiopia (CBE)",
        buyingRate: 36.65,
        sellingRate: 37.383,
        midRate: 37.016,
        isOfficialNbe: true,
        notes: "CBE Commercial Indicative Rate",
      },
    }),
  ]);

  return seeded;
}
