import Fastify, { type FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";
import { AppError } from "./utils/errors.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import {
  airportRoutes,
  flightRoutes,
} from "./modules/flights/flights.routes.js";
import { bookingRoutes } from "./modules/bookings/bookings.routes.js";
import { adminRoutes } from "./modules/admin/admin.routes.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: env.NODE_ENV !== "test",
  });

  await app.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
  });

  await app.register(cookie);

  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {}),
        },
      });
    }

    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request payload",
          details: error.flatten().fieldErrors,
        },
      });
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return reply.status(409).send({
          error: {
            code: "CONFLICT",
            message: "A record with this unique value already exists.",
          },
        });
      }
      if (error.code === "P2025") {
        return reply.status(404).send({
          error: {
            code: "NOT_FOUND",
            message: "Referenced record was not found.",
          },
        });
      }
    }

    app.log.error(error);
    return reply.status(500).send({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected server error occurred.",
      },
    });
  });

  app.register(authRoutes, { prefix: "/api/auth" });
  app.register(airportRoutes, { prefix: "/api/airports" });
  app.register(flightRoutes, { prefix: "/api/flights" });
  app.register(bookingRoutes, { prefix: "/api/bookings" });
  app.register(adminRoutes, { prefix: "/api/admin" });

  app.get("/api/health", async () => {
    const [airportCount, flightCount, userCount] = await Promise.all([
      prisma.airport.count(),
      prisma.flight.count(),
      prisma.user.count(),
    ]);

    return {
      status: "ok",
      service: "skybound-backend",
      database: "connected",
      counts: {
        airports: airportCount,
        flights: flightCount,
        users: userCount,
      },
    };
  });

  return app;
}
