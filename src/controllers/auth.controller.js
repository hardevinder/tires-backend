import { Type } from "@sinclair/typebox";
import { getUserByEmail } from "../models/user.model.js";
import { verifyPassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";

export const LoginSchema = {
  body: Type.Object({
    email: Type.String({ minLength: 5, maxLength: 160 }),
    password: Type.String({ minLength: 4, maxLength: 200 }),
  }),
};

export async function login(req, reply) {
  const email = String(req.body.email).trim().toLowerCase();
  const password = String(req.body.password);

  const user = await getUserByEmail(req.server.db, email);
  if (!user) return reply.code(401).send({ message: "Invalid credentials" });
  if (!user.active) return reply.code(403).send({ message: "Account disabled" });

  const ok = await verifyPassword(password, user.password_hash);
  if (!ok) return reply.code(401).send({ message: "Invalid credentials" });

  const token = signToken({ uid: user.id, role: user.role, email: user.email });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}