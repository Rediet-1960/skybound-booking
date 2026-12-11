import type { Aircraft, Airport, CabinLayout, Flight } from "../types/airline";

export const MOCK_AIRPORTS: Airport[] = [
  {
    id: "apt-add",
    code: "ADD",
    name: "Addis Ababa Bole International Airport",
    city: "Addis Ababa",
    country: "Ethiopia",
    timezone: "Africa/Addis_Ababa",
  },
  {
    id: "apt-lhr",
    code: "LHR",
    name: "Heathrow Airport",
    city: "London",
    country: "United Kingdom",
    timezone: "Europe/London",
  },
  {
    id: "apt-jfk",
    code: "JFK",
    name: "John F. Kennedy International Airport",
    city: "New York",
    country: "United States",
    timezone: "America/New_York",
  },
  {
    id: "apt-dxb",
    code: "DXB",
    name: "Dubai International Airport",
    city: "Dubai",
    country: "United Arab Emirates",
    timezone: "Asia/Dubai",
  },
  {
    id: "apt-cai",
    code: "CAI",
    name: "Cairo International Airport",
    city: "Cairo",
    country: "Egypt",
    timezone: "Africa/Cairo",
  },
  {
    id: "apt-bjr",
    code: "BJR",
    name: "Bahir Dar Airport",
    city: "Bahir Dar",
    country: "Ethiopia",
    timezone: "Africa/Addis_Ababa",
  },
];

const WIDEBODY_LAYOUT: CabinLayout = {
  first: { rows: [1, 2], columns: ["A", "D", "G", "K"] },
  business: { rows: [3, 4, 5, 6], columns: ["A", "C", "D", "G", "H", "K"] },
  economy: {
    rows: Array.from({ length: 16 }, (_, i) => i + 7),
    columns: ["A", "B", "C", "D", "E", "F"],
  },
};

const NARROWBODY_LAYOUT: CabinLayout = {
  first: { rows: [], columns: [] },
  business: { rows: [1, 2, 3], columns: ["A", "C", "D", "F"] },
  economy: {
    rows: Array.from({ length: 15 }, (_, i) => i + 4),
    columns: ["A", "B", "C", "D", "E", "F"],
  },
};

const REGIONAL_LAYOUT: CabinLayout = {
  first: { rows: [], columns: [] },
  business: { rows: [1, 2], columns: ["A", "C", "D", "F"] },
  economy: {
    rows: Array.from({ length: 12 }, (_, i) => i + 3),
    columns: ["A", "B", "C", "D"],
  },
};

export const MOCK_AIRCRAFT: Aircraft[] = [
  {
    id: "ac-b787",
    registration: "ET-AOR",
    model: "Boeing 787-9 Dreamliner",
    manufacturer: "Boeing",
    totalSeats: 128,
    cabinLayout: WIDEBODY_LAYOUT,
    status: "OPERATIONAL",
  },
  {
    id: "ac-a350",
    registration: "ET-AYB",
    model: "Airbus A350-900",
    manufacturer: "Airbus",
    totalSeats: 128,
    cabinLayout: WIDEBODY_LAYOUT,
    status: "OPERATIONAL",
  },
  {
    id: "ac-b737",
    registration: "ET-AWN",
    model: "Boeing 737 MAX 8",
    manufacturer: "Boeing",
    totalSeats: 102,
    cabinLayout: NARROWBODY_LAYOUT,
    status: "OPERATIONAL",
  },
  {
    id: "ac-q400",
    registration: "ET-AQD",
    model: "Dash 8 Q400",
    manufacturer: "De Havilland",
    totalSeats: 56,
    cabinLayout: REGIONAL_LAYOUT,
    status: "OPERATIONAL",
  },
];

function airportByCode(code: string): Airport {
  return MOCK_AIRPORTS.find((a) => a.code === code) ?? MOCK_AIRPORTS[0]!;
}

function futureIso(daysFromNow: number, hour: number, minute = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

function addMinutesIso(startIso: string, minutes: number): string {
  return new Date(new Date(startIso).getTime() + minutes * 60_000).toISOString();
}

export function getTodayDateInput(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getTomorrowDateInput(daysAhead = 1): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return d.toISOString().slice(0, 10);
}

const rawFlights: Array<{
  id: string;
  flightNumber: string;
  airline: string;
  origin: string;
  destination: string;
  aircraft: Aircraft;
  daysAhead: number;
  hour: number;
  minute: number;
  durationMinutes: number;
  scope: "DOMESTIC" | "INTERNATIONAL";
  basePriceCents: number;
  takenSeats: string[];
}> = [
  {
    id: "flt-sb700",
    flightNumber: "SB-700",
    airline: "SkyBound Airways",
    origin: "ADD",
    destination: "LHR",
    aircraft: MOCK_AIRCRAFT[1]!,
    daysAhead: 1,
    hour: 9,
    minute: 15,
    durationMinutes: 465,
    scope: "INTERNATIONAL",
    basePriceCents: 72000,
    takenSeats: ["1A", "3C", "7A", "7B", "10D", "10E"],
  },
  {
    id: "flt-sb702",
    flightNumber: "SB-702",
    airline: "SkyBound Airways",
    origin: "ADD",
    destination: "LHR",
    aircraft: MOCK_AIRCRAFT[0]!,
    daysAhead: 1,
    hour: 23,
    minute: 10,
    durationMinutes: 475,
    scope: "INTERNATIONAL",
    basePriceCents: 68500,
    takenSeats: ["1D", "4A", "8C", "8D"],
  },
  {
    id: "flt-sb500",
    flightNumber: "SB-500",
    airline: "SkyBound Airways",
    origin: "ADD",
    destination: "JFK",
    aircraft: MOCK_AIRCRAFT[0]!,
    daysAhead: 1,
    hour: 22,
    minute: 30,
    durationMinutes: 780,
    scope: "INTERNATIONAL",
    basePriceCents: 89000,
    takenSeats: ["1A", "2K", "5D", "9A", "9B"],
  },
  {
    id: "flt-sb602",
    flightNumber: "SB-602",
    airline: "SkyBound Airways",
    origin: "ADD",
    destination: "DXB",
    aircraft: MOCK_AIRCRAFT[2]!,
    daysAhead: 2,
    hour: 11,
    minute: 0,
    durationMinutes: 255,
    scope: "INTERNATIONAL",
    basePriceCents: 41000,
    takenSeats: ["1A", "6B", "6C"],
  },
  {
    id: "flt-sb452",
    flightNumber: "SB-452",
    airline: "SkyBound Airways",
    origin: "ADD",
    destination: "CAI",
    aircraft: MOCK_AIRCRAFT[2]!,
    daysAhead: 2,
    hour: 14,
    minute: 45,
    durationMinutes: 225,
    scope: "INTERNATIONAL",
    basePriceCents: 36000,
    takenSeats: ["2C", "7A"],
  },
  {
    id: "flt-sb124",
    flightNumber: "SB-124",
    airline: "SkyBound Regional",
    origin: "ADD",
    destination: "BJR",
    aircraft: MOCK_AIRCRAFT[3]!,
    daysAhead: 1,
    hour: 7,
    minute: 30,
    durationMinutes: 65,
    scope: "DOMESTIC",
    basePriceCents: 11500,
    takenSeats: ["1A", "4B", "4C"],
  },
  {
    id: "flt-sb701",
    flightNumber: "SB-701",
    airline: "SkyBound Airways",
    origin: "LHR",
    destination: "ADD",
    aircraft: MOCK_AIRCRAFT[1]!,
    daysAhead: 4,
    hour: 21,
    minute: 0,
    durationMinutes: 455,
    scope: "INTERNATIONAL",
    basePriceCents: 74000,
    takenSeats: ["3A", "12C"],
  },
  {
    id: "flt-sb603",
    flightNumber: "SB-603",
    airline: "SkyBound Airways",
    origin: "DXB",
    destination: "ADD",
    aircraft: MOCK_AIRCRAFT[2]!,
    daysAhead: 5,
    hour: 4,
    minute: 20,
    durationMinutes: 260,
    scope: "INTERNATIONAL",
    basePriceCents: 42000,
    takenSeats: ["5A", "5B"],
  },
];

export const MOCK_FLIGHTS: Flight[] = rawFlights.map((item) => {
  const departureTime = futureIso(item.daysAhead, item.hour, item.minute);
  return {
    id: item.id,
    flightNumber: item.flightNumber,
    airline: item.airline,
    origin: airportByCode(item.origin),
    destination: airportByCode(item.destination),
    aircraft: item.aircraft,
    departureTime,
    arrivalTime: addMinutesIso(departureTime, item.durationMinutes),
    durationMinutes: item.durationMinutes,
    scope: item.scope,
    basePriceCents: item.basePriceCents,
    availableSeats: item.aircraft.totalSeats - item.takenSeats.length,
    takenSeats: item.takenSeats,
    status: "SCHEDULED",
  };
});
