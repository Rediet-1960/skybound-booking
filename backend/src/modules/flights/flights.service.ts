import { CabinClass, FlightStatus, Prisma } from "@prisma/client";
import { expireStaleHolds } from "../../lib/holds.js";
import { calculateSeatFare } from "../../lib/pricing.js";
import { prisma } from "../../lib/prisma.js";
import { NotFoundError } from "../../utils/errors.js";
import type { FlightSearchQuery } from "./flights.schema.js";

const flightInclude = {
  originAirport: true,
  destinationAirport: true,
  aircraft: true,
  tickets: {
    where: {
      activeSeatKey: { not: null },
    },
    select: {
      seatNumber: true,
    },
  },
} satisfies Prisma.FlightInclude;

type FlightWithRelations = Prisma.FlightGetPayload<{
  include: typeof flightInclude;
}>;

export function formatFlightDto(flight: FlightWithRelations) {
  const takenSeats = flight.tickets.map((t) => t.seatNumber);
  const durationMinutes = Math.max(
    1,
    Math.round(
      (flight.arrivalTime.getTime() - flight.departureTime.getTime()) / 60_000,
    ),
  );

  return {
    id: flight.id,
    flightNumber: flight.flightNumber,
    airline: flight.airline,
    origin: flight.originAirport,
    destination: flight.destinationAirport,
    aircraft: {
      id: flight.aircraft.id,
      registration: flight.aircraft.registration,
      model: flight.aircraft.model,
      manufacturer: flight.aircraft.manufacturer,
      totalSeats: flight.aircraft.totalSeats,
      cabinLayout: JSON.parse(flight.aircraft.cabinLayout) as unknown,
      status: flight.aircraft.status,
    },
    departureTime: flight.departureTime.toISOString(),
    arrivalTime: flight.arrivalTime.toISOString(),
    durationMinutes,
    scope: flight.scope,
    basePriceCents: flight.basePriceCents,
    availableSeats: Math.max(0, flight.aircraft.totalSeats - takenSeats.length),
    takenSeats,
    status: flight.status,
  };
}

function startAndEndOfDayWindow(ymd: string, plusMinusDays = 0) {
  const start = new Date(`${ymd}T00:00:00.000Z`);
  start.setUTCDate(start.getUTCDate() - plusMinusDays);

  const end = new Date(`${ymd}T23:59:59.999Z`);
  end.setUTCDate(end.getUTCDate() + plusMinusDays);

  return { start, end };
}

export async function listAirports() {
  return prisma.airport.findMany({
    orderBy: { city: "asc" },
  });
}

export async function searchFlights(query: FlightSearchQuery) {
  await expireStaleHolds();

  const exactWindow = startAndEndOfDayWindow(query.date, 0);

  const exactRows = await prisma.flight.findMany({
    where: {
      originAirport: { code: query.from },
      destinationAirport: { code: query.to },
      status: FlightStatus.SCHEDULED,
      departureTime: {
        gte: exactWindow.start,
        lte: exactWindow.end,
      },
    },
    include: flightInclude,
    orderBy: { departureTime: "asc" },
  });

  const exactMatches = exactRows
    .map(formatFlightDto)
    .filter((f) => f.availableSeats >= query.passengers);

  let flexibleMatches: ReturnType<typeof formatFlightDto>[] = [];
  if (exactMatches.length === 0) {
    const flexWindow = startAndEndOfDayWindow(query.date, 3);
    const flexRows = await prisma.flight.findMany({
      where: {
        originAirport: { code: query.from },
        destinationAirport: { code: query.to },
        status: FlightStatus.SCHEDULED,
        departureTime: {
          gte: flexWindow.start,
          lte: flexWindow.end,
        },
      },
      include: flightInclude,
      orderBy: { departureTime: "asc" },
    });

    flexibleMatches = flexRows
      .map(formatFlightDto)
      .filter((f) => f.availableSeats >= query.passengers);
  }

  let returnMatches: ReturnType<typeof formatFlightDto>[] = [];
  if (query.trip === "round-trip" && query.returnDate) {
    const returnWindow = startAndEndOfDayWindow(query.returnDate, 3);
    const returnRows = await prisma.flight.findMany({
      where: {
        originAirport: { code: query.to },
        destinationAirport: { code: query.from },
        status: FlightStatus.SCHEDULED,
        departureTime: {
          gte: returnWindow.start,
          lte: returnWindow.end,
        },
      },
      include: flightInclude,
      orderBy: { departureTime: "asc" },
    });

    returnMatches = returnRows
      .map(formatFlightDto)
      .filter((f) => f.availableSeats >= query.passengers);
  }

  return { exactMatches, flexibleMatches, returnMatches };
}

export async function getFlightDetails(flightId: string) {
  await expireStaleHolds(flightId);

  const flight = await prisma.flight.findUnique({
    where: { id: flightId },
    include: flightInclude,
  });

  if (!flight) {
    throw new NotFoundError("Flight not found.");
  }

  const formatted = formatFlightDto(flight);

  return {
    flight: formatted,
    seatPricing: {
      ECONOMY: calculateSeatFare(flight.basePriceCents, CabinClass.ECONOMY),
      BUSINESS: calculateSeatFare(flight.basePriceCents, CabinClass.BUSINESS),
      FIRST: calculateSeatFare(flight.basePriceCents, CabinClass.FIRST),
    },
  };
}
