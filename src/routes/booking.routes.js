import { Type } from "@sinclair/typebox";
import { requireAdmin, requireAuth } from "../middleware/auth.middleware.js";
import {
  createBookingForLoggedInUser,
  getMyBookings,
  getMyBooking,
  getBookings,
  getBooking,
  setBookingStatus,
} from "../controllers/booking.controller.js";

const BookingStatus = Type.Union([
  Type.Literal("PENDING"),
  Type.Literal("CONFIRMED"),
  Type.Literal("PROCESSING"),
  Type.Literal("COMPLETED"),
  Type.Literal("CANCELLED"),
]);

const IdParam = Type.Object({
  id: Type.Integer({ minimum: 1 }),
});

const CreateBookingBody = Type.Object({
  notes: Type.Optional(Type.String({ maxLength: 2000 })),
  items: Type.Array(
    Type.Object({
      tyre_id: Type.Integer({ minimum: 1 }),
      qty: Type.Optional(Type.Integer({ minimum: 1 })),
    }),
    { minItems: 1 }
  ),
});

const ListQuery = Type.Partial(
  Type.Object({
    status: BookingStatus,
  })
);

const UpdateStatusBody = Type.Object({
  status: BookingStatus,
});

export default async function bookingRoutes(app) {
  /* =========================
     Logged-in user routes
  ========================= */

  // Logged-in user create booking
  app.post(
    "/",
    {
      preHandler: requireAuth,
      schema: {
        body: CreateBookingBody,
      },
    },
    createBookingForLoggedInUser
  );

  // Logged-in user own bookings list
  app.get(
    "/my",
    {
      preHandler: requireAuth,
      schema: {
        querystring: ListQuery,
      },
    },
    getMyBookings
  );

  // Logged-in user own single booking
  app.get(
    "/my/:id",
    {
      preHandler: requireAuth,
      schema: {
        params: IdParam,
      },
    },
    getMyBooking
  );

  /* =========================
     Admin routes (new primary routes
     matching frontend)
  ========================= */

  // Admin list bookings
  app.get(
    "/",
    {
      preHandler: requireAdmin,
      schema: {
        querystring: ListQuery,
      },
    },
    getBookings
  );

  // Admin booking details
  app.get(
    "/:id",
    {
      preHandler: requireAdmin,
      schema: {
        params: IdParam,
      },
    },
    getBooking
  );

  // Admin booking status update
  app.put(
    "/:id/status",
    {
      preHandler: requireAdmin,
      schema: {
        params: IdParam,
        body: UpdateStatusBody,
      },
    },
    setBookingStatus
  );

  /* =========================
     Backward-compatible old admin routes
     (keep these if old frontend/pages still use them)
  ========================= */

  app.get(
    "/admin",
    {
      preHandler: requireAdmin,
      schema: {
        querystring: ListQuery,
      },
    },
    getBookings
  );

  app.get(
    "/admin/:id",
    {
      preHandler: requireAdmin,
      schema: {
        params: IdParam,
      },
    },
    getBooking
  );

  app.put(
    "/admin/:id/status",
    {
      preHandler: requireAdmin,
      schema: {
        params: IdParam,
        body: UpdateStatusBody,
      },
    },
    setBookingStatus
  );
}