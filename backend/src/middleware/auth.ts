import type { FastifyReply, FastifyRequest } from "fastify";
import type { UserRole } from "@prisma/client";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import type { AuthTokenPayload } from "../types/fastify.js";
import { ForbiddenError, UnauthorizedError } from "../utils/errors.js";

export const AUTH_COOKIE_NAME = "skybound_token";
const TOKEN_MAX_AGE_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function signAuthToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: TOKEN_MAX_AGE_SECONDS,
  });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  try {
    return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
  } catch {
    throw new UnauthorizedError("Session expired or invalid. Please sign in again.");
  }
}

export function setAuthCookie(reply: FastifyReply, token: string): void {
  reply.setCookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    maxAge: TOKEN_MAX_AGE_SECONDS,
  });
}

export function clearAuthCookie(reply: FastifyReply): void {
  reply.clearCookie(AUTH_COOKIE_NAME, { path: "/" });
}

export async function authenticate(request: FastifyRequest): Promise<void> {
  const token = request.cookies[AUTH_COOKIE_NAME];
  if (!token) {
    throw new UnauthorizedError("Authentication required.");
  }
  request.user = verifyAuthToken(token);
}

export function requireRole(...allowedRoles: UserRole[]) {
  return async (request: FastifyRequest): Promise<void> => {
    if (!request.user) {
      await authenticate(request);
    }
    if (!request.user || !allowedRoles.includes(request.user.role)) {
      throw new ForbiddenError(
        "You do not have permission to access this resource.",
      );
    }
  };
}
