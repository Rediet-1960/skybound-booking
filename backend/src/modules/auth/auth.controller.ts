import type { FastifyReply, FastifyRequest } from "fastify";
import {
  clearAuthCookie,
  setAuthCookie,
  signAuthToken,
} from "../../middleware/auth.js";
import { UnauthorizedError } from "../../utils/errors.js";
import { loginSchema, registerSchema } from "./auth.schema.js";
import {
  getUserProfile,
  loginWithCredentials,
  registerPassenger,
} from "./auth.service.js";

export async function handleRegister(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = registerSchema.parse(request.body);
  const user = await registerPassenger(body);
  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  setAuthCookie(reply, token);
  return reply.status(201).send({ user });
}

export async function handleLogin(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const body = loginSchema.parse(request.body);
  const user = await loginWithCredentials(body);
  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    role: user.role,
  });

  setAuthCookie(reply, token);
  return reply.status(200).send({ user });
}

export async function handleLogout(
  _request: FastifyRequest,
  reply: FastifyReply,
) {
  clearAuthCookie(reply);
  return reply.status(200).send({ ok: true });
}

export async function handleGetMe(
  request: FastifyRequest,
  reply: FastifyReply,
) {
  if (!request.user) {
    throw new UnauthorizedError("Authentication required.");
  }
  const user = await getUserProfile(request.user.userId);
  return reply.status(200).send({ user });
}
