import "dotenv/config";
import Fastify from "fastify";
import cors from "@fastify/cors";
import cookie from "@fastify/cookie";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const app = Fastify({ logger: true });

const PORT = Number(process.env.PORT ?? 4000);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? "http://localhost:5173";

await app.register(cors, {
  origin: CORS_ORIGIN,
  credentials: true,
});

await app.register(cookie);

app.get("/api/health", async () => {
  const [airportCount, flightCount] = await Promise.all([
    prisma.airport.count(),
    prisma.flight.count(),
  ]);

  return {
    status: "ok",
    service: "skybound-backend",
    database: "connected",
    counts: {
      airports: airportCount,
      flights: flightCount,
    },
  };
});

const shutdown = async () => {
  await app.close();
  await prisma.$disconnect();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

try {
  await app.listen({ port: PORT, host: "0.0.0.0" });
} catch (error) {
  app.log.error(error);
  await prisma.$disconnect();
  process.exit(1);
}
