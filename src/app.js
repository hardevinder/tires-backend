import Fastify from "fastify";
import cors from "@fastify/cors";
import dbPlugin from "./config/db.js";

import multipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import path from "path";
import { fileURLToPath } from "url";

import authRoutes from "./routes/auth.routes.js";
import categoryRoutes from "./routes/category.routes.js";
import tyreRoutes from "./routes/tyre.routes.js";
import bookingRoutes from "./routes/booking.routes.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function buildApp() {
  const app = Fastify({ logger: true });

  app.register(cors, {
    origin: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024 },
  });

  app.register(fastifyStatic, {
    root: path.join(__dirname, "../uploads"),
    prefix: "/uploads/",
  });

  app.get("/health", async () => ({ ok: true }));

  app.register(dbPlugin);

  app.register(authRoutes, { prefix: "/api/auth" });
  app.register(categoryRoutes, { prefix: "/api/categories" });
  app.register(tyreRoutes, { prefix: "/api/tyres" });
  app.register(bookingRoutes, { prefix: "/api/bookings" });

  return app;
}