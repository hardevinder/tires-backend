// src/controllers/booking.controller.js

import {
  createBooking,
  getBookingById,
  listBookings,
  updateBookingStatus,
} from "../models/booking.model.js";

function safeMessage(err, fallback = "Server error") {
  const msg = err?.message ? String(err.message).trim() : "";
  return msg || fallback;
}

function normalizeId(v) {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
}

export async function createBookingPublic(req, reply) {
  try {
    const bookingId = await createBooking(req.server.db, req.body);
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