import type {
  Aircraft,
  Booking,
  Flight,
  FlightScope,
  FlightStatus,
  User,
} from "../types/airline";
import { apiRequest } from "./client";

export interface StaffMember extends User {
  jobTitle: string;
}

export interface CrewAssignment {
  flightId: string;
  staffId: string;
  assignedRole: string;
}

export interface AdminOverviewStats {
  totalFlights: number;
  scheduledFlights: number;
  totalBookings: number;
  confirmedBookings: number;
  confirmedRevenueCents: number;
  occupancyPercent: number;
  totalPassengersCount: number;
}

export interface CreateFlightInput {
  flightNumber: string;
  airline: string;
  originCode: string;
  destinationCode: string;
  aircraftId: string;
  departureTime: string;
  durationMinutes: number;
  scope: FlightScope;
  basePriceDollars: number;
}

export interface CreateStaffInput {
  fullName: string;
  email: string;
  phone: string;
  jobTitle: string;
}

export async function getAdminOverview(): Promise<AdminOverviewStats> {
  return apiRequest<AdminOverviewStats>("/api/admin/overview");
}

export async function getManagedFlights(): Promise<Flight[]> {
  const data = await apiRequest<{ flights: Flight[] }>("/api/admin/flights");
  return data.flights;
}

export async function createFlight(input: CreateFlightInput): Promise<Flight> {
  const data = await apiRequest<{ flight: Flight }>("/api/admin/flights", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.flight;
}

export async function batchUpdateFlightStatus(
  flightIds: string[],
  status: FlightStatus,
): Promise<Flight[]> {
  const data = await apiRequest<{ flights: Flight[] }>(
    "/api/admin/flights/status",
    {
      method: "PATCH",
      body: JSON.stringify({ flightIds, status }),
    },
  );
  return data.flights;
}

export async function getManagedAircraft(): Promise<Aircraft[]> {
  const data = await apiRequest<{ aircraft: Aircraft[] }>("/api/admin/aircraft");
  return data.aircraft;
}

export async function updateAircraftStatus(
  aircraftId: string,
  status: Aircraft["status"],
): Promise<Aircraft[]> {
  const data = await apiRequest<{ aircraft: Aircraft[] }>(
    `/api/admin/aircraft/${encodeURIComponent(aircraftId)}/status`,
    {
      method: "PATCH",
      body: JSON.stringify({ status }),
    },
  );
  return data.aircraft;
}

export async function getAdminBookings(): Promise<Booking[]> {
  const data = await apiRequest<{ bookings: Booking[] }>("/api/admin/bookings");
  return data.bookings;
}

export async function getStaffMembers(): Promise<StaffMember[]> {
  const data = await apiRequest<{ staff: StaffMember[] }>("/api/admin/staff");
  return data.staff;
}

export async function createStaffMember(
  input: CreateStaffInput,
): Promise<StaffMember> {
  const data = await apiRequest<{ staff: StaffMember }>("/api/admin/staff", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return data.staff;
}

export async function getCrewAssignments(): Promise<CrewAssignment[]> {
  const data = await apiRequest<{ assignments: CrewAssignment[] }>(
    "/api/admin/crew",
  );
  return data.assignments;
}

export async function assignCrewToFlight(
  assignment: CrewAssignment,
): Promise<CrewAssignment[]> {
  const data = await apiRequest<{ assignments: CrewAssignment[] }>(
    "/api/admin/crew",
    {
      method: "POST",
      body: JSON.stringify(assignment),
    },
  );
  return data.assignments;
}
