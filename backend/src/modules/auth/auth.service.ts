import { UserRole, type User } from "@prisma/client";
import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma.js";
import {
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from "../../utils/errors.js";
import type { LoginBody, RegisterBody } from "./auth.schema.js";

export type PublicUser = Omit<User, "passwordHash">;

function toPublicUser(user: User): PublicUser {
  const { passwordHash: _removed, ...publicUser } = user;
  return publicUser;
}

export async function registerPassenger(input: RegisterBody): Promise<PublicUser> {
  const existing = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (existing) {
    throw new ConflictError("An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  // Force PASSENGER role on public signup to prevent privilege escalation
  const created = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      fullName: input.fullName,
      role: UserRole.PASSENGER,
      phone: input.phone ?? null,
      passportNumber: input.passportNumber ?? null,
    },
  });

  return toPublicUser(created);
}

export async function loginWithCredentials(input: LoginBody): Promise<PublicUser> {
  const user = await prisma.user.findUnique({
    where: { email: input.email },
  });

  if (!user) {
    throw new UnauthorizedError("Invalid email or password.");
  }

  const passwordMatches = await bcrypt.compare(input.password, user.passwordHash);
  if (!passwordMatches) {
    throw new UnauthorizedError("Invalid email or password.");
  }

  return toPublicUser(user);
}

export async function getUserProfile(userId: string): Promise<PublicUser> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new NotFoundError("User account not found.");
  }

  return toPublicUser(user);
}
