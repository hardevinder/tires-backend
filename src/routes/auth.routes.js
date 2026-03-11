import {
  register,
  login,
  RegisterSchema,
  LoginSchema,
} from "../controllers/auth.controller.js";

export default async function authRoutes(app) {
  app.post("/register", { schema: RegisterSchema }, register);
  app.post("/login", { schema: LoginSchema }, login);
}