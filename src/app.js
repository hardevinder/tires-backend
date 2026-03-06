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

  // ✅ CORS FIX
  app.register(cors, {
    origin: ["http://localhost:3000"],
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });

  // ✅ 1) Enable multipart uploads (req.file())
  app.register(multipart, {
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  });

  // ✅ 2) Serve uploaded images publicly
  // Put files in: <project-root>/uploads/...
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