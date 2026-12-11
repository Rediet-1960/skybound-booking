import { calculateSeatFare } from "../lib/pricing";
import type {
  Booking,
  CreateBookingHoldInput,
  Flight,
  ProcessPaymentInput,
} from "../types/airline";

const STORAGE_KEY = "skybound_bookings_v1";
const HOLD_DURATION_MS = 15 * 60 * 1000;
const PNR_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function generatePnrCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    const idx = Math.floor(Math.random() * PNR_ALPHABET.length);
    code += PNR_ALPHABET[idx];
  }
  return code;
}

function generateReference(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString().slice(-5)}-${randomPart}`;
}

function readStoredBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Booking[];
    const now = Date.now();

    // Mark expired holds cleanly without mutating confirmed/cancelled records
    return parsed.map((booking) => {
      if (
        booking.status === "HELD" &&
        new Date(booking.holdExpiresAt).getTime() <= now
      ) {
        return { ...booking, status: "EXPIRED" };
      }
      return booking;
    });
  } catch {
    return [];
  }
}

function writeStoredBookings(bookings: Booking[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
}

export function getActiveBookedSeatsForFlight(flight: Flight): string[] {
  const bookings = readStoredBookings();
  const occupied = new Set(flight.takenSeats);

  for (const booking of bookings) {
    if (
      booking.flightId === flight.id &&
      (booking.status === "HELD" || booking.status === "CONFIRMED")
    ) {
      for (const ticket of booking.tickets) {
        if (ticket.status !== "CANCELLED") {
          occupied.add(ticket.seatNumber);
        }
      }
    }
  }

  return Array.from(occupied);
}

export async function createBookingHold(
  input: CreateBookingHoldInput,
): Promise<Booking> {
  await sleep(200);

  if (input.passengers.length === 0) {
    throw new Error("At least one passenger is required.");
  }

  const bookings = readStoredBookings();
  const occupiedSeats = new Set(getActiveBookedSeatsForFlight(input.flight));
  const requestedSeats = new Set<string>();

  for (const passenger of input.passengers) {
    if (occupiedSeats.has(passenger.seatNumber)) {
      throw new Error(`Seat ${passenger.seatNumber} is no longer available.`);
    }
    if (requestedSeats.has(passenger.seatNumber)) {
      throw new Error(`Duplicate seat selection: ${passenger.seatNumber}.`);
    }
    requestedSeats.add(passenger.seatNumber);
  }

  const tickets = input.passengers.map((passenger, index) => {
    const fare = calculateSeatFare(
      input.flight.basePriceCents,
      passenger.cabinClass,
    );
    return {
      id: `tkt-${Date.now()}-${index + 1}`,
      ticketNumber: generateReference("TKT"),
      passengerName: passenger.passengerName.trim(),
      passportNumber: passenger.passportNumber.trim().toUpperCase(),
      seatNumber: passenger.seatNumber,
      cabinClass: passenger.cabinClass,
      fareCents: fare.totalCents,
      status: "HELD" as const,
    };
  });

  const totalAmountCents = tickets.reduce((sum, t) => sum + t.fareCents, 0);

  let bookingCode = generatePnrCode();
  const existingCodes = new Set(bookings.map((b) => b.bookingCode));
  while (existingCodes.has(bookingCode)) {
    bookingCode = generatePnrCode();
  }

  const now = new Date();
  const holdExpiresAt = new Date(now.getTime() + HOLD_DURATION_MS).toISOString();

  const newBooking: Booking = {
    id: `bkg-${Date.now()}`,
    bookingCode,
    flightId: input.flight.id,
    flightSnapshot: {
      flightNumber: input.flight.flightNumber,
      airline: input.flight.airline,
      originCode: input.flight.origin.code,
      originCity: input.flight.origin.city,
      destinationCode: input.flight.destination.code,
      destinationCity: input.flight.destination.city,
      departureTime: input.flight.departureTime,
      arrivalTime: input.flight.arrivalTime,
      durationMinutes: input.flight.durationMinutes,
      aircraftModel: input.flight.aircraft.model,
    },
    status: "HELD",
    totalAmountCents,
    holdExpiresAt,
    createdAt: now.toISOString(),
    tickets,
  };

  writeStoredBookings([newBooking, ...bookings]);
  return newBooking;
}

export async function processBookingPayment(
  input: ProcessPaymentInput,
): Promise<Booking> {
  await sleep(300);

  const bookings = readStoredBookings();
  const targetIndex = bookings.findIndex(
    (b) => b.bookingCode === input.bookingCode,
  );

  if (targetIndex === -1) {
    throw new Error("Booking not found.");
  }

  const booking = bookings[targetIndex]!;
  if (booking.status === "EXPIRED") {
    throw new Error("Your 15-minute seat hold expired. Please select seats again.");
  }
  if (booking.status === "CONFIRMED") {
    return booking;
  }
  if (booking.status !== "HELD") {
    throw new Error(`Cannot pay for a booking with status ${booking.status}.`);
  }

  const paidAt = new Date().toISOString();
  const confirmedBooking: Booking = {
    ...booking,
    status: "CONFIRMED",
    tickets: booking.tickets.map((t) => ({ ...t, status: "CONFIRMED" })),
    payment: {
      method: input.method,
      amountCents: booking.totalAmountCents,
      transactionRef: generateReference("PAY"),
      status: "COMPLETED",
      paidAt,
    },
  };

  const nextBookings = [...bookings];
  nextBookings[targetIndex] = confirmedBooking;
  writeStoredBookings(nextBookings);

  return confirmedBooking;
}

export async function getAllBookings(): Promise<Booking[]> {
  await sleep(150);
  return readStoredBookings();
}

export async function getBookingByCode(
  bookingCode: string,
): Promise<Booking | null> {
  await sleep(120);
  const normalized = bookingCode.trim().toUpperCase();
  return (
    readStoredBookings().find((b) => b.bookingCode === normalized) ?? null
  );
}
