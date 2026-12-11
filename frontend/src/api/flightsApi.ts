import { MOCK_AIRPORTS, MOCK_FLIGHTS } from "../data/mockFlights";
import type { Airport, Flight, FlightSearchParams, FlightSearchResult } from "../types/airline";

const SIMULATED_DELAY_MS = 220;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sameLocalDay(isoDate: string, targetDateYmd: string): boolean {
  return isoDate.slice(0, 10) === targetDateYmd;
}

function dayDifference(isoDate: string, targetDateYmd: string): number {
  const a = new Date(isoDate.slice(0, 10)).getTime();
  const b = new Date(targetDateYmd).getTime();
  return Math.abs(Math.round((a - b) / 86_400_000));
}

export async function getAirports(): Promise<Airport[]> {
  await sleep(100);
  return MOCK_AIRPORTS;
}

export async function searchFlights(
  params: FlightSearchParams,
): Promise<FlightSearchResult> {
  await sleep(SIMULATED_DELAY_MS);

  const routeFlights = MOCK_FLIGHTS.filter(
    (f) =>
      f.origin.code === params.originCode &&
      f.destination.code === params.destinationCode &&
      f.status === "SCHEDULED" &&
      f.availableSeats >= params.passengers,
  );

  const exactMatches = routeFlights.filter((f) =>
    sameLocalDay(f.departureTime, params.departureDate),
  );

  const flexibleMatches =
    exactMatches.length === 0
      ? routeFlights.filter((f) => dayDifference(f.departureTime, params.departureDate) <= 3)
      : [];

  let returnMatches: Flight[] = [];
  if (params.tripType === "round-trip" && params.returnDate) {
    returnMatches = MOCK_FLIGHTS.filter(
      (f) =>
        f.origin.code === params.destinationCode &&
        f.destination.code === params.originCode &&
        f.status === "SCHEDULED" &&
        f.availableSeats >= params.passengers &&
        dayDifference(f.departureTime, params.returnDate!) <= 3,
    );
  }

  return { exactMatches, flexibleMatches, returnMatches };
}

export async function getFlightById(flightId: string): Promise<Flight | null> {
  await sleep(120);
  return MOCK_FLIGHTS.find((f) => f.id === flightId) ?? null;
}
