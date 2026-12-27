import { PaymentMethod } from "@prisma/client";
import { z } from "zod";

export const createHoldSchema = z.object({
  flightId: z.string().min(1, "flightId is required"),
  passengers: z
    .array(
      z.object({
        passengerName: z.string().trim().min(2, "Passenger name is required"),
        passportNumber: z
          .string()
          .trim()
          .min(4, "Passport/ID number is required")
          .transform((v) => v.toUpperCase()),
        seatNumber: z
          .string()
          .trim()
          .min(2)
          .max(5)
          .transform((v) => v.toUpperCase()),
      }),
    )
    .min(1, "At least one passenger is required")
    .max(6, "Maximum 6 passengers per booking"),
});

export const bookingCodeParamSchema = z.object({
  bookingCode: z
    .string()
    .trim()
    .length(6, "Booking PNR code must be 6 characters")
    .transform((v) => v.toUpperCase()),
});

export const payBookingSchema = z.object({
  method: z.nativeEnum(PaymentMethod),
});

export type CreateHoldBody = z.infer<typeof createHoldSchema>;
export type PayBookingBody = z.infer<typeof payBookingSchema>;
