import { AircraftStatus, FlightScope, FlightStatus } from "@prisma/client";
import { z } from "zod";

export const createFlightSchema = z
  .object({
    flightNumber: z
      .string()
      .trim()
      .min(2, "Flight number is required")
      .max(12)
      .transform((v) => v.toUpperCase()),
    airline: z.string().trim().min(2, "Airline name is required").max(80),
    originCode: z
      .string()
      .trim()
      .min(3)
      .max(5)
      .transform((v) => v.toUpperCase()),
    destinationCode: z
      .string()
      .trim()
      .min(3)
      .max(5)
      .transform((v) => v.toUpperCase()),
    aircraftId: z.string().min(1, "Aircraft selection is required"),
    departureTime: z
      .string()
      .min(1, "Departure time is required")
      .refine((v) => !Number.isNaN(new Date(v).getTime()), {
        message: "Departure time must be a valid date/time",
      }),
    durationMinutes: z.coerce
      .number()
      .int()
      .min(20, "Duration must be at least 20 minutes")
      .max(1440, "Duration cannot exceed 24 hours"),
    scope: z.nativeEnum(FlightScope),
    basePriceDollars: z.coerce
      .number()
      .positive("Base price must be greater than zero")
      .max(50000),
  })
  .refine((data) => data.originCode !== data.destinationCode, {
    message: "Origin and destination airports cannot match.",
    path: ["destinationCode"],
  });

export const batchFlightStatusSchema = z.object({
  flightIds: z
    .array(z.string().min(1))
    .min(1, "Select at least one flight to update"),
  status: z.nativeEnum(FlightStatus),
});

export const aircraftIdParamSchema = z.object({
  id: z.string().min(1),
});

export const updateAircraftStatusSchema = z.object({
  status: z.nativeEnum(AircraftStatus),
});

export const createStaffSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(100),
  email: z
    .string()
    .trim()
    .email("Valid email address is required")
    .transform((v) => v.toLowerCase()),
  phone: z.string().trim().min(5, "Phone number is required").max(30),
  jobTitle: z.string().trim().min(2, "Job title is required").max(80),
  password: z.string().min(8).max(100).optional(),
});

export const assignCrewSchema = z.object({
  flightId: z.string().min(1, "flightId is required"),
  staffId: z.string().min(1, "staffId is required"),
  assignedRole: z.string().trim().min(2, "Assigned role is required").max(60),
});

export type CreateFlightBody = z.infer<typeof createFlightSchema>;
export type BatchFlightStatusBody = z.infer<typeof batchFlightStatusSchema>;
export type UpdateAircraftStatusBody = z.infer<typeof updateAircraftStatusSchema>;
export type CreateStaffBody = z.infer<typeof createStaffSchema>;
export type AssignCrewBody = z.infer<typeof assignCrewSchema>;
