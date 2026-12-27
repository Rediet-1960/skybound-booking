import crypto from "node:crypto";
import {
  AircraftStatus,
  BookingStatus,
  FlightStatus,
  UserRole,
  type Aircraft,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { expireStaleHolds } from "../../lib/holds.js";
import { prisma } from "../../lib/prisma.js";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../utils/errors.js";
import { formatBookingDto } from "../bookings/bookings.service.js";
import { formatFlightDto } from "../flights/flights.service.js";
import type {
  AssignCrewBody,
  BatchFlightStatusBody,
  CreateFlightBody,
  CreateStaffBody,
  UpdateAircraftStatusBody,
} from "./admin.schema.js";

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
} as const;

const bookingInclude = {
  flight: {
    include: {
      originAirport: true,
      destinationAirport: true,
      aircraft: true,
    },
  },
  tickets: {
    orderBy: { seatNumber: "asc" as const },
  },
  payment: true,
};

function formatAircraftDto(aircraft: Aircraft) {
  return {
    id: aircraft.id,
    registration: aircraft.registration,
    model: aircraft.model,
    manufacturer: aircraft.manufacturer,
    totalSeats: aircraft.totalSeats,
    cabinLayout: JSON.parse(aircraft.cabinLayout) as unknown,
    status: aircraft.status,
  };
}

function formatStaffDto(user: {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  phone: string | null;
  jobTitle: string | null;
}) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    phone: user.phone ?? undefined,
    jobTitle: user.jobTitle ?? "Crew Member",
  };
}

export async function getAdminOverview() {
  await expireStaleHolds();

  const [flights, bookings] = await Promise.all([
    prisma.flight.findMany({
      include: {
        aircraft: { select: { totalSeats: true } },
        tickets: {
          where: { activeSeatKey: { not: null } },
          select: { id: true },
        },
      },
    }),
    prisma.booking.findMany({
      include: {
        tickets: { select: { id: true } },
      },
    }),
  ]);

  const confirmed = bookings.filter((b) => b.status === BookingStatus.CONFIRMED);
  const confirmedRevenueCents = confirmed.reduce(
    (sum, b) => sum + b.totalAmountCents,
    0,
  );
  const totalPassengersCount = bookings.reduce(
    (sum, b) => sum + b.tickets.length,
    0,
  );

  const totalCapacity = flights.reduce(
    (sum, f) => sum + f.aircraft.totalSeats,
    0,
  );
  const occupiedSeats = flights.reduce(
    (sum, f) => sum + f.tickets.length,
    0,
  );

  const occupancyPercent =
    totalCapacity > 0
      ? Math.min(100, Math.round((occupiedSeats / totalCapacity) * 100))
      : 0;

  return {
    totalFlights: flights.length,
    scheduledFlights: flights.filter((f) => f.status === FlightStatus.SCHEDULED)
      .length,
    totalBookings: bookings.length,
    confirmedBookings: confirmed.length,
    confirmedRevenueCents,
    occupancyPercent,
    totalPassengersCount,
  };
}

export async function listManagedFlights() {
  await expireStaleHolds();

  const flights = await prisma.flight.findMany({
    include: flightInclude,
    orderBy: { departureTime: "asc" },
  });

  return flights.map(formatFlightDto);
}

export async function createFlight(input: CreateFlightBody) {
  const [origin, destination, aircraft] = await Promise.all([
    prisma.airport.findUnique({ where: { code: input.originCode } }),
    prisma.airport.findUnique({ where: { code: input.destinationCode } }),
    prisma.aircraft.findUnique({ where: { id: input.aircraftId } }),
  ]);

  if (!origin || !destination) {
    throw new BadRequestError("Invalid origin or destination airport.");
  }
  if (!aircraft) {
    throw new NotFoundError("Selected aircraft not found.");
  }
  if (aircraft.status !== AircraftStatus.OPERATIONAL) {
    throw new BadRequestError(
      `Aircraft ${aircraft.registration} is currently ${aircraft.status}.`,
    );
  }

  const departureTime = new Date(input.departureTime);
  const arrivalTime = new Date(
    departureTime.getTime() + input.durationMinutes * 60_000,
  );

  const created = await prisma.flight.create({
    data: {
      flightNumber: input.flightNumber,
      airline: input.airline,
      originAirportId: origin.id,
      destinationAirportId: destination.id,
      aircraftId: aircraft.id,
      departureTime,
      arrivalTime,
      scope: input.scope,
      basePriceCents: Math.round(input.basePriceDollars * 100),
      status: FlightStatus.SCHEDULED,
    },
    include: flightInclude,
  });

  return formatFlightDto(created);
}

export async function batchUpdateFlightStatus(input: BatchFlightStatusBody) {
  await prisma.flight.updateMany({
    where: { id: { in: input.flightIds } },
    data: { status: input.status },
  });

  return listManagedFlights();
}

export async function listManagedAircraft() {
  const aircraftList = await prisma.aircraft.findMany({
    orderBy: { registration: "asc" },
  });

  return aircraftList.map(formatAircraftDto);
}

export async function updateAircraftStatus(
  aircraftId: string,
  input: UpdateAircraftStatusBody,
) {
  const existing = await prisma.aircraft.findUnique({
    where: { id: aircraftId },
  });
  if (!existing) {
    throw new NotFoundError("Aircraft not found.");
  }

  await prisma.aircraft.update({
    where: { id: aircraftId },
    data: { status: input.status },
  });

  return listManagedAircraft();
}

export async function listAllBookings() {
  await expireStaleHolds();

  const bookings = await prisma.booking.findMany({
    include: bookingInclude,
    orderBy: { createdAt: "desc" },
  });

  return bookings.map(formatBookingDto);
}

export async function listStaffMembers() {
  const staff = await prisma.user.findMany({
    where: { role: UserRole.STAFF },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      phone: true,
      jobTitle: true,
    },
    orderBy: { fullName: "asc" },
  });

  return staff.map(formatStaffDto);
}

export async function createStaffMember(input: CreateStaffBody) {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });
  if (existing) {
    throw new ConflictError("A staff member with this email already exists.");
  }

  const rawPassword =
    input.password ?? crypto.randomBytes(12).toString("base64url");
  const passwordHash = await bcrypt.hash(rawPassword, 10);

  const created = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      role: UserRole.STAFF,
      phone: input.phone,
      jobTitle: input.jobTitle,
    },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      phone: true,
      jobTitle: true,
    },
  });

  return formatStaffDto(created);
}

export async function listCrewAssignments() {
  const rows = await prisma.flightCrew.findMany({
    orderBy: [{ flightId: "asc" }, { assignedRole: "asc" }],
  });

  return rows.map((row) => ({
    flightId: row.flightId,
    staffId: row.userId,
    assignedRole: row.assignedRole,
  }));
}

export async function assignCrewToFlight(input: AssignCrewBody) {
  const [flight, staffUser] = await Promise.all([
    prisma.flight.findUnique({ where: { id: input.flightId } }),
    prisma.user.findUnique({ where: { id: input.staffId } }),
  ]);

  if (!flight) {
    throw new NotFoundError("Flight not found.");
  }
  if (!staffUser) {
    throw new NotFoundError("Staff member not found.");
  }
  if (
    staffUser.role !== UserRole.STAFF &&
    staffUser.role !== UserRole.ADMIN
  ) {
    throw new BadRequestError("Only staff or admin users can be assigned as crew.");
  }

  await prisma.flightCrew.upsert({
    where: {
      flightId_userId: {
        flightId: input.flightId,
        userId: input.staffId,
      },
    },
    update: { assignedRole: input.assignedRole },
    create: {
      flightId: input.flightId,
      userId: input.staffId,
      assignedRole: input.assignedRole,
    },
  });

  return listCrewAssignments();
}
