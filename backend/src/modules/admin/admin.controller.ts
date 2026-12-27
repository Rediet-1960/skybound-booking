import type { FastifyReply, FastifyRequest } from "fastify";
import {
  aircraftIdParamSchema,
  assignCrewSchema,
  batchFlightStatusSchema,
  createFlightSchema,
  createStaffSchema,
  updateAircraftStatusSchema,
} from "./admin.schema.js";
import {
  assignCrewToFlight,
  batchUpdateFlightStatus,
  createFlight,
  createStaffMember,
  getAdminOverview,
  listAllBookings,
  listCrewAssignments,
  listManagedAircraft,
  listManagedFlights,
  listStaffMembers,
  updateAircraftStatus,
} from "./admin.service.js";

export async function handleGetOverview(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const stats = await getAdminOverview();
  return reply.status(200).send(stats);
}

export async function handleListManagedFlights(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const flights = await listManagedFlights();
  return reply.status(200).send({ flights });
}

export async function handleCreateFlight(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = createFlightSchema.parse(request.body);
  const flight = await createFlight(body);
  return reply.status(201).send({ flight });
}

export async function handleBatchUpdateFlightStatus(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = batchFlightStatusSchema.parse(request.body);
  const flights = await batchUpdateFlightStatus(body);
  return reply.status(200).send({ flights });
}

export async function handleListAircraft(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const aircraft = await listManagedAircraft();
  return reply.status(200).send({ aircraft });
}

export async function handleUpdateAircraftStatus(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const { id } = aircraftIdParamSchema.parse(request.params);
  const body = updateAircraftStatusSchema.parse(request.body);
  const aircraft = await updateAircraftStatus(id, body);
  return reply.status(200).send({ aircraft });
}

export async function handleListAllBookings(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const bookings = await listAllBookings();
  return reply.status(200).send({ bookings });
}

export async function handleListStaff(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const staff = await listStaffMembers();
  return reply.status(200).send({ staff });
}

export async function handleCreateStaff(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = createStaffSchema.parse(request.body);
  const member = await createStaffMember(body);
  return reply.status(201).send({ staff: member });
}

export async function handleListCrew(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  const assignments = await listCrewAssignments();
  return reply.status(200).send({ assignments });
}

export async function handleAssignCrew(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = assignCrewSchema.parse(request.body);
  const assignments = await assignCrewToFlight(body);
  return reply.status(200).send({ assignments });
}
