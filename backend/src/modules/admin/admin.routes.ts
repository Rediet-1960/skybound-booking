import { UserRole } from "@prisma/client";
import type { FastifyInstance } from "fastify";
import { authenticate, requireRole } from "../../middleware/auth.js";
import {
  handleAssignCrew,
  handleBatchUpdateFlightStatus,
  handleCreateFlight,
  handleCreateStaff,
  handleGetOverview,
  handleListAircraft,
  handleListAllBookings,
  handleListCrew,
  handleListManagedFlights,
  handleListStaff,
  handleUpdateAircraftStatus,
} from "./admin.controller.js";

export async function adminRoutes(app: FastifyInstance): Promise<void> {
  app.addHook("preHandler", authenticate);
  app.addHook("preHandler", requireRole(UserRole.ADMIN, UserRole.STAFF));

  app.get("/overview", handleGetOverview);
  app.get("/flights", handleListManagedFlights);
  app.post("/flights", handleCreateFlight);
  app.patch("/flights/status", handleBatchUpdateFlightStatus);
  app.get("/aircraft", handleListAircraft);
  app.patch("/aircraft/:id/status", handleUpdateAircraftStatus);
  app.get("/bookings", handleListAllBookings);
  app.get("/staff", handleListStaff);
  app.post(
    "/staff",
    { preHandler: [requireRole(UserRole.ADMIN)] },
    handleCreateStaff,
  );
  app.get("/crew", handleListCrew);
  app.post("/crew", handleAssignCrew);
}
