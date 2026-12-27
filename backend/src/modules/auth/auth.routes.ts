import type { FastifyInstance } from "fastify";
import { authenticate } from "../../middleware/auth.js";
import {
  handleGetMe,
  handleLogin,
  handleLogout,
  handleRegister,
} from "./auth.controller.js";

export async function authRoutes(app: FastifyInstance): Promise<void> {
  app.post("/register", handleRegister);
  app.post("/login", handleLogin);
  app.post("/logout", handleLogout);
  app.get("/me", { preHandler: [authenticate] }, handleGetMe);
}
