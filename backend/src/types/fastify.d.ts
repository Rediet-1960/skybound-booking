import type { UserRole } from "@prisma/client";

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
}

declare module "fastify" {
  interface FastifyRequest {
    user?: AuthTokenPayload;
  }
}
