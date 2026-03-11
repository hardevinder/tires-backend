import {
  register,
  login,
  me,
  updateProfile,
  RegisterSchema,
  LoginSchema,
  UpdateProfileSchema,
} from "../controllers/auth.controller.js";

export default async function authRoutes(app) {
  app.post("/register", { schema: RegisterSchema }, register);
  app.post("/login", { schema: LoginSchema }, login);

  app.get(
    "/me",
    {
      preHandler: [app.authenticate],
    },
    me
  );

  app.put(
    "/profile",
    {
      preHandler: [app.authenticate],
      schema: UpdateProfileSchema,
    },
    updateProfile
  );
}