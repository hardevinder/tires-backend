import { login, LoginSchema } from "../controllers/auth.controller.js";

export default async function authRoutes(app) {
  app.post("/login", { schema: LoginSchema }, login);
}