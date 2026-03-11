import { Type } from "@sinclair/typebox";
import {
  getUserByEmail,
  getUserById,
  createUser,
  updateUserById,
} from "../models/user.model.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { signToken } from "../utils/jwt.js";

export const RegisterSchema = {
  body: Type.Object({
    name: Type.String({ minLength: 2, maxLength: 120 }),
    email: Type.String({ minLength: 5, maxLength: 160 }),
    password: Type.String({ minLength: 4, maxLength: 200 }),

    phone: Type.Optional(Type.String({ minLength: 6, maxLength: 20 })),
    address_line1: Type.String({ minLength: 3, maxLength: 255 }),
    address_line2: Type.Optional(Type.String({ maxLength: 255 })),
    city: Type.String({ minLength: 2, maxLength: 100 }),
    state: Type.String({ minLength: 2, maxLength: 100 }),
    pincode: Type.String({ minLength: 4, maxLength: 20 }),
  }),
};

export const LoginSchema = {
  body: Type.Object({
    email: Type.String({ minLength: 5, maxLength: 160 }),
    password: Type.String({ minLength: 4, maxLength: 200 }),
  }),
};

export const UpdateProfileSchema = {
  body: Type.Object({
    name: Type.String({ minLength: 2, maxLength: 120 }),
    phone: Type.Optional(Type.Union([Type.String({ minLength: 6, maxLength: 20 }), Type.Null()])),
    address_line1: Type.String({ minLength: 3, maxLength: 255 }),
    address_line2: Type.Optional(Type.Union([Type.String({ maxLength: 255 }), Type.Null()])),
    city: Type.String({ minLength: 2, maxLength: 100 }),
    state: Type.String({ minLength: 2, maxLength: 100 }),
    pincode: Type.String({ minLength: 4, maxLength: 20 }),
  }),
};

function normalizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    active: user.active,
    phone: user.phone || null,
    address_line1: user.address_line1 || null,
    address_line2: user.address_line2 || null,
    city: user.city || null,
    state: user.state || null,
    pincode: user.pincode || null,
  };
}

function safeMessage(err, fallback = "Server error") {
  const msg = err?.message ? String(err.message).trim() : "";
  return msg || fallback;
}

function getAuthUserId(req) {
  const uid = req?.user?.uid;
  const id = Number(uid);

  if (!Number.isFinite(id) || id <= 0) {
    const err = new Error("Unauthorized");
    err.statusCode = 401;
    throw err;
  }

  return id;
}

export async function register(req, reply) {
  try {
    const name = String(req.body?.name || "").trim();
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    const phone = req.body?.phone ? String(req.body.phone).trim() : null;
    const address_line1 = String(req.body?.address_line1 || "").trim();
    const address_line2 = req.body?.address_line2
      ? String(req.body.address_line2).trim()
      : null;
    const city = String(req.body?.city || "").trim();
    const state = String(req.body?.state || "").trim();
    const pincode = String(req.body?.pincode || "").trim();

    const existing = await getUserByEmail(req.server.db, email);
    if (existing) {
      return reply.code(409).send({
        message: "Email already registered",
      });
    }

    const password_hash = await hashPassword(password);

    const userId = await createUser(req.server.db, {
      name,
      email,
      password_hash,
      role: "CUSTOMER",
      active: 1,
      phone,
      address_line1,
      address_line2,
      city,
      state,
      pincode,
    });

    const user = await getUserById(req.server.db, userId);

    const token = signToken({
      uid: user.id,
      role: user.role,
      email: user.email,
    });

    return reply.code(201).send({
      message: "Account created successfully",
      token,
      user: normalizeUser(user),
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

export async function login(req, reply) {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const password = String(req.body?.password || "");

    const user = await getUserByEmail(req.server.db, email);

    if (!user) {
      return reply.code(401).send({
        message: "Invalid credentials",
      });
    }

    if (!user.active) {
      return reply.code(403).send({
        message: "Account disabled",
      });
    }

    const ok = await verifyPassword(password, user.password_hash);

    if (!ok) {
      return reply.code(401).send({
        message: "Invalid credentials",
      });
    }

    const token = signToken({
      uid: user.id,
      role: user.role,
      email: user.email,
    });

    return reply.send({
      message: "Login successful",
      token,
      user: normalizeUser(user),
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

export async function me(req, reply) {
  try {
    const userId = getAuthUserId(req);

    const user = await getUserById(req.server.db, userId);

    if (!user) {
      return reply.code(404).send({
        message: "User not found",
      });
    }

    if (!user.active) {
      return reply.code(403).send({
        message: "Account disabled",
      });
    }

    return reply.send({
      user: normalizeUser(user),
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

export async function updateProfile(req, reply) {
  try {
    const userId = getAuthUserId(req);

    const existingUser = await getUserById(req.server.db, userId);

    if (!existingUser) {
      return reply.code(404).send({
        message: "User not found",
      });
    }

    if (!existingUser.active) {
      return reply.code(403).send({
        message: "Account disabled",
      });
    }

    const name = String(req.body?.name || "").trim();
    const phone =
      req.body?.phone === null || req.body?.phone === undefined || req.body?.phone === ""
        ? null
        : String(req.body.phone).trim();

    const address_line1 = String(req.body?.address_line1 || "").trim();
    const address_line2 =
      req.body?.address_line2 === null ||
      req.body?.address_line2 === undefined ||
      req.body?.address_line2 === ""
        ? null
        : String(req.body.address_line2).trim();

    const city = String(req.body?.city || "").trim();
    const state = String(req.body?.state || "").trim();
    const pincode = String(req.body?.pincode || "").trim();

    await updateUserById(req.server.db, userId, {
      name,
      phone,
      address_line1,
      address_line2,
      city,
      state,
      pincode,
    });

    const updatedUser = await getUserById(req.server.db, userId);

    return reply.send({
      message: "Profile updated successfully",
      user: normalizeUser(updatedUser),
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}