import type { CabinClass } from "../types/airline";

export const CABIN_MULTIPLIERS: Record<CabinClass, number> = {
  ECONOMY: 1.0,
  BUSINESS: 2.2,
  FIRST: 3.5,
};

export const CABIN_LABELS: Record<CabinClass, string> = {
  ECONOMY: "Economy",
  BUSINESS: "Business",
  FIRST: "First Class",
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

export function formatMoney(cents: number, currency = "USD"): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${hrs}h ${mins}m`;
}

export function formatTime(isoDate: string): string {
  return new Date(isoDate).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

export function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
