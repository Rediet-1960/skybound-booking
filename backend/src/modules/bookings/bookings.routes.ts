import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/auth.js";
import {
  handleCancelBooking,
  handleCreateHold,
  handleGetBooking,
  handleListMyBookings,
  handlePayBooking,
} from "./bookings.controller.js";

export async function bookingRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", authenticate);

  app.get("/", handleListMyBookings);
  app.get("/:bookingCode", handleGetBooking);
  app.post("/hold", handleCreateHold);
  app.post("/:bookingCode/pay", handlePayBooking);
  app.post("/:bookingCode/cancel", handleCancelBooking);
}
