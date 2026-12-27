import { CabinClass } from "@prisma/client";

export const CABIN_MULTIPLIERS: Record<CabinClass, number> = {
  ECONOMY: 1.0,
  BUSINESS: 2.2,
  FIRST: 3.5,
};

export const TAX_RATE = 0.12;

export interface FareBreakdown {
  baseFareCents: number;
  taxCents: number;
  totalCents: number;
}

export function calculateSeatFare(
  basePriceCents: number,
  cabinClass: CabinClass,
): FareBreakdown {
  const baseFareCents = Math.round(basePriceCents * CABIN_MULTIPLIERS[cabinClass]);
  const taxCents = Math.round(baseFareCents * TAX_RATE);
  return {
    baseFareCents,
    taxCents,
    totalCents: baseFareCents + taxCents,
  };
}

export function calculateRefundPolicy(
  departureTime: Date,
  totalAmountCents: number,
  now = new Date(),
) {
  const hoursUntilDeparture = Math.max(
    0,
    Math.round((departureTime.getTime() - now.getTime()) / 3_600_000),
  );
  const feePercentage = hoursUntilDeparture >= 24 ? 0 : 15;
  const feeCents = Math.round((totalAmountCents * feePercentage) / 100);
  return {
    hoursUntilDeparture,
    feePercentage,
    feeCents,
    refundCents: totalAmountCents - feeCents,
  };
}
