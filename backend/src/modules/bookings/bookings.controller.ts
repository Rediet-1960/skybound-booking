import type { FastifyReply, FastifyRequest } from "fastify";
import { UnauthorizedError } from "../../utils/errors.js";
import {
  bookingCodeParamSchema,
  createHoldSchema,
  payBookingSchema,
} from "./bookings.schema.js";
import {
  cancelBooking,
  createBookingHold,
  getBookingByCode,
  listUserBookings,
  payForBooking,
} from "./bookings.service.js";

export async function handleCreateHold(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!request.user) throw new UnauthorizedError();
  const body = createHoldSchema.parse(request.body);
  const booking = await createBookingHold(request.user.userId, body);
  return reply.status(201).send({ booking });
}

export async function handlePayBooking(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!request.user) throw new UnauthorizedError();
  const { bookingCode } = bookingCodeParamSchema.parse(request.params);
  const body = payBookingSchema.parse(request.body);
  const booking = await payForBooking(bookingCode, request.user, body);
  return reply.status(200).send({ booking });
}

export async function handleListMyBookings(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!request.user) throw new UnauthorizedError();
  const bookings = await listUserBookings(request.user.userId);
  return reply.status(200).send({ bookings });
}

export async function handleGetBooking(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!request.user) throw new UnauthorizedError();
  const { bookingCode } = bookingCodeParamSchema.parse(request.params);
  const booking = await getBookingByCode(bookingCode, request.user);
  return reply.status(200).send({ booking });
}

export async function handleCancelBooking(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!request.user) throw new UnauthorizedError();
  const { bookingCode } = bookingCodeParamSchema.parse(request.params);
  const result = await cancelBooking(bookingCode, request.user);
  return reply.status(200).send(result);
}
