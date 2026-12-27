import type { FastifyReply, FastifyRequest } from "fastify";
import {
  flightIdParamSchema,
  flightSearchSchema,
} from "./flights.schema.js";
import {
  getFlightDetails,
  listAirports,
  searchFlights,
} from "./flights.service.js";

export async function handleListAirports(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const airports = await listAirports();
  return reply.status(200).send({ airports });
}

export async function handleSearchFlights(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const query = flightSearchSchema.parse(request.query);
  const results = await searchFlights(query);
  return reply.status(200).send(results);
}

export async function handleGetFlightById(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = flightIdParamSchema.parse(request.params);
  const details = await getFlightDetails(id);
  return reply.status(200).send(details);
}
