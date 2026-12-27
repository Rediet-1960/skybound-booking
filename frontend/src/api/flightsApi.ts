import type {
  Airport,
  Flight,
  FlightSearchParams,
  FlightSearchResult,
} from "../types/airline";
import { ApiError, apiRequest } from "./client";

export async function getAirports(): Promise<Airport[]> {
  const data = await apiRequest<{ airports: Airport[] }>("/api/airports");
  return data.airports;
}

export async function searchFlights(
  params: FlightSearchParams,
): Promise<FlightSearchResult> {
  const query = new URLSearchParams({
    from: params.originCode,
    to: params.destinationCode,
    date: params.departureDate,
    passengers: String(params.passengers),
    trip: params.tripType,
    ...(params.returnDate ? { returnDate: params.returnDate } : {}),
  });

  return apiRequest<FlightSearchResult>(`/api/flights/search?${query.toString()}`);
}

export async function getFlightById(flightId: string): Promise<Flight | null> {
  try {
    const data = await apiRequest<{ flight: Flight }>(`/api/flights/${encodeURIComponent(flightId)}`);
    return data.flight;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}
