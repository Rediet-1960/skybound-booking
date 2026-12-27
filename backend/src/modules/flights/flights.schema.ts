import { z } from "zod";

const dateYmdRegex = /^\d{4}-\d{2}-\d{2}$/;

export const flightSearchSchema = z
  .object({
    from: z.string().trim().min(3).max(5).transform((v) => v.toUpperCase()),
    to: z.string().trim().min(3).max(5).transform((v) => v.toUpperCase()),
    date: z.string().regex(dateYmdRegex, "date must be YYYY-MM-DD"),
    passengers: z.coerce.number().int().min(1).max(6).default(1),
    trip: z.enum(["one-way", "round-trip"]).default("one-way"),
    returnDate: z
      .string()
      .regex(dateYmdRegex, "returnDate must be YYYY-MM-DD")
      .optional(),
  })
  .refine((data) => data.from !== data.to, {
    message: "Origin and destination airports cannot be the same",
    path: ["to"],
  });

export const flightIdParamSchema = z.object({
  id: z.string().min(1),
});

export type FlightSearchQuery = z.infer<typeof flightSearchSchema>;
