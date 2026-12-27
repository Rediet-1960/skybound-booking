import type { FastifyInstance } from "fastify";
import {
  handleGetFlightById,
  handleListAirports,
  handleSearchFlights,
} from "./flights.controller.js";

export async function airportRoutes(app: FastifyInstance): Promise<void> {
  app.get("/", handleListAirports);
}

export async function flightRoutes(app: FastifyInstance): Promise<void> {
  app.get("/search", handleSearchFlights);
  app.get("/:id", handleGetFlightById);
}
