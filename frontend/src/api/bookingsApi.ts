import type {
  Booking,
  CreateBookingHoldInput,
  ProcessPaymentInput,
} from "../types/airline";
import { ApiError, apiRequest } from "./client";

export interface RefundEstimate {
  hoursUntilDeparture: number;
  feePercentage: number;
  feeCents: number;
  refundCents: number;
}

export async function createBookingHold(
  input: CreateBookingHoldInput,
): Promise<Booking> {
  const payload = {
    flightId: input.flight.id,
    passengers: input.passengers.map((p) => ({
      passengerName: p.passengerName.trim(),
      passportNumber: p.passportNumber.trim().toUpperCase(),
      seatNumber: p.seatNumber.trim().toUpperCase(),
    })),
  };

  const data = await apiRequest<{ booking: Booking }>("/api/bookings/hold", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  return data.booking;
}

export async function processBookingPayment(
  input: ProcessPaymentInput,
): Promise<Booking> {
  const data = await apiRequest<{ booking: Booking }>(
    `/api/bookings/${encodeURIComponent(input.bookingCode)}/pay`,
    {
      method: "POST",
      body: JSON.stringify({ method: input.method }),
    },
  );
  return data.booking;
}

export async function getAllBookings(): Promise<Booking[]> {
  const data = await apiRequest<{ bookings: Booking[] }>("/api/bookings");
  return data.bookings;
}

export async function getBookingByCode(
  bookingCode: string,
): Promise<Booking | null> {
  const normalized = bookingCode.trim().toUpperCase();
  try {
    const data = await apiRequest<{ booking: Booking }>(
      `/api/bookings/${encodeURIComponent(normalized)}`,
    );
    return data.booking;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export function calculateRefundEstimate(booking: Booking): RefundEstimate {
  const departureMs = new Date(booking.flightSnapshot.departureTime).getTime();
  const hoursUntilDeparture = Math.max(
    0,
    Math.round((departureMs - Date.now()) / 3_600_000),
  );
  const feePercentage = hoursUntilDeparture >= 24 ? 0 : 15;
  const feeCents = Math.round((booking.totalAmountCents * feePercentage) / 100);
  return {
    hoursUntilDeparture,
    feePercentage,
    feeCents,
    refundCents: booking.totalAmountCents - feeCents,
  };
}

export async function cancelBooking(bookingCode: string): Promise<Booking> {
  const data = await apiRequest<{
    booking: Booking;
    refundEstimate: RefundEstimate;
  }>(`/api/bookings/${encodeURIComponent(bookingCode)}/cancel`, {
    method: "POST",
  });
  return data.booking;
}
