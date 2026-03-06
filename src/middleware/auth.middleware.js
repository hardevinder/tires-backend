import { verifyToken } from "../utils/jwt.js";

function getBearerToken(req) {
  const h = req.headers.authorization || "";
  const [type, token] = h.split(" ");
  if (type === "Bearer" && token) return token;
  return null;
}

export async function requireAuth(req, reply) {
  try {
    const token = getBearerToken(req);
    if (!token) return reply.code(401).send({ message: "Missing token" });

    const payload = verifyToken(token);
    req.user = payload;
  } catch (e) {
    return reply.code(401).send({ message: "Invalid/expired token" });
  }
}

export async function requireAdmin(req, reply) {
  await requireAuth(req, reply);
  if (reply.sent) return;

  if (req.user?.role !== "ADMIN") {
    return reply.code(403).send({ message: "Admin only" });
  }
}