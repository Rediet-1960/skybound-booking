export type CabinClass = "ECONOMY" | "BUSINESS" | "FIRST";

export type FlightStatus = "SCHEDULED" | "DELAYED" | "CANCELLED" | "COMPLETED";

export type FlightScope = "DOMESTIC" | "INTERNATIONAL";

export type UserRole = "PASSENGER" | "STAFF" | "ADMIN";

export interface Airport {
  id: string;
  code: string;
  name: string;
  city: string;
  country: string;
  timezone: string;
}

export interface CabinSectionConfig {
  rows: number[];
  columns: string[];
}

export interface CabinLayout {
  first: CabinSectionConfig;
  business: CabinSectionConfig;
  economy: CabinSectionConfig;
}

export interface Aircraft {
  id: string;
  registration: string;
  model: string;
  manufacturer: string;
  totalSeats: number;
  cabinLayout: CabinLayout;
  status: "OPERATIONAL" | "MAINTENANCE" | "RETIRED";
}

export interface Flight {
  id: string;
  flightNumber: string;
  airline: string;
  origin: Airport;
  destination: Airport;
  aircraft: Aircraft;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  scope: FlightScope;
  basePriceCents: number;
  availableSeats: number;
  takenSeats: string[];
  status: FlightStatus;
}

export interface FlightSearchParams {
  originCode: string;
  destinationCode: string;
  departureDate: string;
  returnDate?: string;
  tripType: "one-way" | "round-trip";
  passengers: number;
  cabinClass: CabinClass;
}

export interface FlightSearchResult {
  exactMatches: Flight[];
  flexibleMatches: Flight[];
  returnMatches: Flight[];
}

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone?: string;
  passportNumber?: string;
  jobTitle?: string;
}
