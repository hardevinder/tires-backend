import {
  createBooking,
  getBookingById,
  listBookings,
  updateBookingStatus,
} from "../models/booking.model.js";
import { getUserById } from "../models/user.model.js";

function safeMessage(err, fallback = "Server error") {
  const msg = err?.message ? String(err.message).trim() : "";
  return msg || fallback;
}

function normalizeId(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export async function createBookingForLoggedInUser(req, reply) {
  try {
    const userId = normalizeId(req.user?.uid);

    if (!userId) {
      return reply.code(401).send({
        message: "Authentication required",
      });
    }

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

    if (!user.address_line1 || !user.city || !user.state || !user.pincode) {
      return reply.code(400).send({
        message: "Please complete your address before booking",
      });
    }

    const payload = {
      ...req.body,
      user_id: user.id,
      customer_name: user.name,
      customer_email: user.email,
      customer_phone: user.phone || null,
      address_line1: user.address_line1,
      address_line2: user.address_line2 || null,
      city: user.city,
      state: user.state,
      pincode: user.pincode,
    };

    const bookingId = await createBooking(req.server.db, payload);
    const full = await getBookingById(req.server.db, bookingId);

    return reply.code(201).send({
      message: "Booking created successfully",
      booking: full,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

// Logged-in user's own bookings
export async function getMyBookings(req, reply) {
  try {
    const userId = normalizeId(req.user?.uid);

    if (!userId) {
      return reply.code(401).send({
        message: "Authentication required",
      });
    }

    const status = req.query?.status ? String(req.query.status).trim() : undefined;
    const rows = await listBookings(req.server.db, { status, user_id: userId });

    return reply.send({
      message: "Bookings fetched successfully",
      items: rows,
      total: Array.isArray(rows) ? rows.length : 0,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

// Logged-in user's single booking
export async function getMyBooking(req, reply) {
  try {
    const userId = normalizeId(req.user?.uid);
    const id = normalizeId(req.params?.id);

    if (!userId) {
      return reply.code(401).send({
        message: "Authentication required",
      });
    }

    if (!id) {
      return reply.code(400).send({
        message: "Invalid booking id",
      });
    }

    const booking = await getBookingById(req.server.db, id);

    if (!booking) {
      return reply.code(404).send({
        message: "Booking not found",
      });
    }

    if (Number(booking.user_id) !== userId) {
      return reply.code(403).send({
        message: "You are not allowed to view this booking",
      });
    }

    return reply.send({
      message: "Booking fetched successfully",
      booking,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

// Admin list
export async function getBookings(req, reply) {
  try {
    const status = req.query?.status ? String(req.query.status).trim() : undefined;
    const rows = await listBookings(req.server.db, { status });

    return reply.send({
      message: "Bookings fetched successfully",
      items: rows,
      total: Array.isArray(rows) ? rows.length : 0,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

// Admin details
export async function getBooking(req, reply) {
  try {
    const id = normalizeId(req.params?.id);

    if (!id) {
      return reply.code(400).send({
        message: "Invalid booking id",
      });
    }

    const booking = await getBookingById(req.server.db, id);

    if (!booking) {
      return reply.code(404).send({
        message: "Booking not found",
      });
    }

    return reply.send({
      message: "Booking fetched successfully",
      booking,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

// Admin status update
export async function setBookingStatus(req, reply) {
  try {
    const id = normalizeId(req.params?.id);
    const status = req.body?.status ? String(req.body.status).trim().toUpperCase() : "";

    if (!id) {
      return reply.code(400).send({
        message: "Invalid booking id",
      });
    }

    if (!status) {
      return reply.code(400).send({
        message: "Status is required",
      });
    }

    const affected = await updateBookingStatus(req.server.db, id, status);

    if (!affected) {
      return reply.code(404).send({
        message: "Booking not found",
      });
    }

    const updated = await getBookingById(req.server.db, id);

    return reply.send({
      message: "Booking status updated successfully",
      booking: updated,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}