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

function normalizeStatus(v) {
  const s = String(v || "")
    .trim()
    .toUpperCase();

  return s || "";
}

function isTruthyActive(v) {
  return v === true || v === 1 || v === "1";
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

    if (!isTruthyActive(user.active)) {
      return reply.code(403).send({
        message: "Account disabled",
      });
    }

    if (!user.phone) {
      return reply.code(400).send({
        message: "Please complete your phone number before checkout",
      });
    }

    if (!user.address_line1 || !user.city || !user.pincode) {
      return reply.code(400).send({
        message: "Please complete your address before checkout",
      });
    }

    const items = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!items.length) {
      return reply.code(400).send({
        message: "At least one tyre item is required",
      });
    }

    const payload = {
      user_id: user.id,
      customer_name: user.name,
      phone: user.phone || null,
      email: user.email || null,
      city: user.city || null,
      address_line: [user.address_line1, user.address_line2, user.state]
        .filter(Boolean)
        .join(", "),
      landmark: user.landmark || null,
      pincode: user.pincode || null,
      notes: req.body?.notes || null,
      items,
    };

    const created = await createBooking(req.server.db, payload);
    const bookingId =
      typeof created === "object" && created?.id ? created.id : created;

    const full = await getBookingById(req.server.db, bookingId);

    return reply.code(201).send({
      message: "Order placed successfully",
      booking: full,
      meta:
        typeof created === "object"
          ? {
              total_price: created?.total_price || 0,
            }
          : undefined,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

// Logged-in user's own bookings/orders
export async function getMyBookings(req, reply) {
  try {
    const userId = normalizeId(req.user?.uid);

    if (!userId) {
      return reply.code(401).send({
        message: "Authentication required",
      });
    }

    const status = req.query?.status
      ? String(req.query.status).trim()
      : undefined;

    const rows = await listBookings(req.server.db, {
      status,
      user_id: userId,
    });

    return reply.send({
      message: "Orders fetched successfully",
      items: Array.isArray(rows) ? rows : [],
      total: Array.isArray(rows) ? rows.length : 0,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}

// Logged-in user's single booking/order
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
        message: "Order not found",
      });
    }

    if (normalizeId(booking.user_id) !== userId) {
      return reply.code(403).send({
        message: "You are not allowed to view this order",
      });
    }

    return reply.send({
      message: "Order fetched successfully",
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
    const status = req.query?.status
      ? String(req.query.status).trim()
      : undefined;

    const rows = await listBookings(req.server.db, { status });

    return reply.send({
      message: "Orders fetched successfully",
      items: Array.isArray(rows) ? rows : [],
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
        message: "Order not found",
      });
    }

    return reply.send({
      message: "Order fetched successfully",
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
    const status = normalizeStatus(req.body?.status);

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

    const allowed = [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "COMPLETED",
      "CANCELLED",
    ];

    if (!allowed.includes(status)) {
      return reply.code(400).send({
        message: "Invalid status",
      });
    }

    const affected = await updateBookingStatus(req.server.db, id, status);

    if (!affected) {
      return reply.code(404).send({
        message: "Order not found",
      });
    }

    const updated = await getBookingById(req.server.db, id);

    return reply.send({
      message: "Order status updated successfully",
      booking: updated,
    });
  } catch (e) {
    const code = e?.statusCode || 500;
    return reply.code(code).send({
      message: safeMessage(e),
    });
  }
}