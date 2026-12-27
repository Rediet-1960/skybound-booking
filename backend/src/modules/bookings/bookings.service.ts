import {
  BookingStatus,
  CabinClass,
  FlightStatus,
  PaymentStatus,
  Prisma,
  TicketStatus,
  UserRole,
} from "@prisma/client";
import { expireStaleHolds } from "../../lib/holds.js";
import { calculateRefundPolicy, calculateSeatFare } from "../../lib/pricing.js";
import { prisma } from "../../lib/prisma.js";
import type { AuthTokenPayload } from "../../types/fastify.js";
import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../utils/errors.js";
import type { CreateHoldBody, PayBookingBody } from "./bookings.schema.js";

const HOLD_DURATION_MS = 15 * 60 * 1000;
const PNR_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

interface CabinSection {
  rows: number[];
  columns: string[];
}

interface ParsedCabinLayout {
  first: CabinSection;
  business: CabinSection;
  economy: CabinSection;
}

const bookingInclude = {
  flight: {
    include: {
      originAirport: true,
      destinationAirport: true,
      aircraft: true,
    },
  },
  tickets: {
    orderBy: { seatNumber: "asc" },
  },
  payment: true,
} satisfies Prisma.BookingInclude;

type BookingWithRelations = Prisma.BookingGetPayload<{
  include: typeof bookingInclude;
}>;

function generatePnrCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += PNR_ALPHABET[Math.floor(Math.random() * PNR_ALPHABET.length)];
  }
  return code;
}

function generateReference(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString().slice(-5)}-${random}`;
}

function buildSeatToCabinMap(cabinLayoutJson: string): Map<string, CabinClass> {
  const layout = JSON.parse(cabinLayoutJson) as ParsedCabinLayout;
  const map = new Map<string, CabinClass>();

  const sections: Array<{ cabin: CabinClass; section: CabinSection }> = [
    { cabin: CabinClass.FIRST, section: layout.first },
    { cabin: CabinClass.BUSINESS, section: layout.business },
    { cabin: CabinClass.ECONOMY, section: layout.economy },
  ];

  for (const { cabin, section } of sections) {
    for (const row of section.rows) {
      for (const col of section.columns) {
        map.set(`${row}${col}`, cabin);
      }
    }
  }

  return map;
}

export function formatBookingDto(booking: BookingWithRelations) {
  const durationMinutes = Math.max(
    1,
    Math.round(
      (booking.flight.arrivalTime.getTime() -
        booking.flight.departureTime.getTime()) /
        60_000,
    ),
  );

  return {
    id: booking.id,
    bookingCode: booking.bookingCode,
    flightId: booking.flightId,
    flightSnapshot: {
      flightNumber: booking.flight.flightNumber,
      airline: booking.flight.airline,
      originCode: booking.flight.originAirport.code,
      originCity: booking.flight.originAirport.city,
      destinationCode: booking.flight.destinationAirport.code,
      destinationCity: booking.flight.destinationAirport.city,
      departureTime: booking.flight.departureTime.toISOString(),
      arrivalTime: booking.flight.arrivalTime.toISOString(),
      durationMinutes,
      aircraftModel: booking.flight.aircraft.model,
    },
    status: booking.status,
    totalAmountCents: booking.totalAmountCents,
    holdExpiresAt: booking.holdExpiresAt?.toISOString() ?? booking.createdAt.toISOString(),
    createdAt: booking.createdAt.toISOString(),
    tickets: booking.tickets.map((t) => ({
      id: t.id,
      ticketNumber: t.ticketNumber,
      passengerName: t.passengerName,
      passportNumber: t.passportNumber ?? "",
      seatNumber: t.seatNumber,
      cabinClass: t.cabinClass,
      fareCents: t.fareCents,
      status: t.status,
    })),
    ...(booking.payment
      ? {
          payment: {
            method: booking.payment.method,
            amountCents: booking.payment.amountCents,
            transactionRef: booking.payment.transactionRef,
            status:
              booking.payment.status === PaymentStatus.REFUNDED
                ? ("REFUNDED" as const)
                : ("COMPLETED" as const),
            paidAt: (booking.payment.paidAt ?? booking.payment.createdAt).toISOString(),
            ...(booking.payment.refundedAt
              ? { refundedAt: booking.payment.refundedAt.toISOString() }
              : {}),
          },
        }
      : {}),
  };
}

function assertBookingAccess(
  booking: BookingWithRelations,
  actor: AuthTokenPayload,
) {
  const isStaffOrAdmin =
    actor.role === UserRole.ADMIN || actor.role === UserRole.STAFF;
  if (!isStaffOrAdmin && booking.userId !== actor.userId) {
    throw new ForbiddenError("You do not have access to this booking.");
  }
}

export async function createBookingHold(
  userId: string,
  input: CreateHoldBody,
) {
  await expireStaleHolds(input.flightId);

  const requestedSeats = new Set<string>();
  for (const p of input.passengers) {
    if (requestedSeats.has(p.seatNumber)) {
      throw new BadRequestError(`Duplicate seat selection: ${p.seatNumber}`);
    }
    requestedSeats.add(p.seatNumber);
  }

  try {
    const created = await prisma.$transaction(async (tx) => {
      const flight = await tx.flight.findUnique({
        where: { id: input.flightId },
        include: { aircraft: true },
      });

      if (!flight) {
        throw new NotFoundError("Flight not found.");
      }
      if (flight.status !== FlightStatus.SCHEDULED) {
        throw new BadRequestError(
          `Cannot book a flight with status ${flight.status}.`,
        );
      }

      const seatMap = buildSeatToCabinMap(flight.aircraft.cabinLayout);

      const ticketPayloads = input.passengers.map((passenger) => {
        const trueCabin = seatMap.get(passenger.seatNumber);
        if (!trueCabin) {
          throw new BadRequestError(
            `Seat ${passenger.seatNumber} does not exist on ${flight.aircraft.model}.`,
          );
        }
        const fare = calculateSeatFare(flight.basePriceCents, trueCabin);
        return {
          ticketNumber: generateReference("TKT"),
          flightId: flight.id,
          passengerName: passenger.passengerName,
          passportNumber: passenger.passportNumber,
          seatNumber: passenger.seatNumber,
          cabinClass: trueCabin,
          fareCents: fare.totalCents,
          status: TicketStatus.HELD,
          activeSeatKey: `${flight.id}:${passenger.seatNumber}`,
        };
      });

      const totalAmountCents = ticketPayloads.reduce(
        (sum, t) => sum + t.fareCents,
        0,
      );

      let bookingCode = generatePnrCode();
      for (let attempt = 0; attempt < 5; attempt++) {
        const collision = await tx.booking.findUnique({
          where: { bookingCode },
          select: { id: true },
        });
        if (!collision) break;
        bookingCode = generatePnrCode();
      }

      const holdExpiresAt = new Date(Date.now() + HOLD_DURATION_MS);

      return tx.booking.create({
        data: {
          bookingCode,
          userId,
          flightId: flight.id,
          status: BookingStatus.HELD,
          totalAmountCents,
          holdExpiresAt,
          tickets: {
            create: ticketPayloads,
          },
        },
        include: bookingInclude,
      });
    });

    return formatBookingDto(created);
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      throw new ConflictError(
        "One or more selected seats were just reserved by another passenger.",
      );
    }
    throw error;
  }
}

export async function payForBooking(
  bookingCode: string,
  actor: AuthTokenPayload,
  input: PayBookingBody,
) {
  await expireStaleHolds();

  const updated = await prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { bookingCode },
      include: bookingInclude,
    });

    if (!booking) {
      throw new NotFoundError("Booking not found.");
    }

    assertBookingAccess(booking, actor);

    if (booking.status === BookingStatus.CONFIRMED) {
      return booking;
    }

    if (booking.status === BookingStatus.EXPIRED) {
      throw new ConflictError(
        "Your 15-minute seat hold expired. Please select seats again.",
      );
    }

    if (booking.status !== BookingStatus.HELD) {
      throw new BadRequestError(
        `Cannot pay for a booking with status ${booking.status}.`,
      );
    }

    if (booking.holdExpiresAt && booking.holdExpiresAt <= new Date()) {
      throw new ConflictError(
        "Your 15-minute seat hold expired. Please select seats again.",
      );
    }

    const paidAt = new Date();

    await tx.payment.create({
      data: {
        bookingId: booking.id,
        method: input.method,
        amountCents: booking.totalAmountCents,
        status: PaymentStatus.COMPLETED,
        transactionRef: generateReference("PAY"),
        paidAt,
      },
    });

    await tx.ticket.updateMany({
      where: { bookingId: booking.id },
      data: { status: TicketStatus.CONFIRMED },
    });

    return tx.booking.update({
      where: { id: booking.id },
      data: {
        status: BookingStatus.CONFIRMED,
        holdExpiresAt: null,
      },
      include: bookingInclude,
    });
  });

  return formatBookingDto(updated);
}

export async function listUserBookings(userId: string) {
  await expireStaleHolds();

  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: bookingInclude,
    orderBy: { createdAt: "desc" },
  });

  return bookings.map(formatBookingDto);
}

export async function getBookingByCode(
  bookingCode: string,
  actor: AuthTokenPayload,
) {
  await expireStaleHolds();

  const booking = await prisma.booking.findUnique({
    where: { bookingCode },
    include: bookingInclude,
  });

  if (!booking) {
    throw new NotFoundError("Booking not found.");
  }

  assertBookingAccess(booking, actor);
  return formatBookingDto(booking);
}

export async function cancelBooking(
  bookingCode: string,
  actor: AuthTokenPayload,
) {
  await expireStaleHolds();

  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { bookingCode },
      include: bookingInclude,
    });

    if (!booking) {
      throw new NotFoundError("Booking not found.");
    }

    assertBookingAccess(booking, actor);

    if (
      booking.status === BookingStatus.CANCELLED ||
      booking.status === BookingStatus.REFUNDED
    ) {
      throw new ConflictError("This booking has already been cancelled.");
    }

    const refundEstimate = calculateRefundPolicy(
      booking.flight.departureTime,
      booking.totalAmountCents,
    );

    const hasCompletedPayment =
      booking.payment && booking.payment.status === PaymentStatus.COMPLETED;

    const nextStatus = hasCompletedPayment
      ? BookingStatus.REFUNDED
      : BookingStatus.CANCELLED;

    if (hasCompletedPayment) {
      await tx.payment.update({
        where: { bookingId: booking.id },
        data: {
          status: PaymentStatus.REFUNDED,
          refundedAt: new Date(),
        },
      });
    }

    // Setting activeSeatKey = null frees the seats immediately in SQLite
    await tx.ticket.updateMany({
      where: { bookingId: booking.id },
      data: {
        status: TicketStatus.CANCELLED,
        activeSeatKey: null,
      },
    });

    const updated = await tx.booking.update({
      where: { id: booking.id },
      data: {
        status: nextStatus,
        holdExpiresAt: null,
      },
      include: bookingInclude,
    });

    return {
      booking: formatBookingDto(updated),
      refundEstimate: {
        ...refundEstimate,
        refundCents: hasCompletedPayment ? refundEstimate.refundCents : 0,
      },
    };
  });
}
