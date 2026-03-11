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
  Type.Literal("CANCELLED"),
  Type.Literal("DELIVERED"),
]);

const IdParam = Type.Object({
  id: Type.Integer({ minimum: 1 }),
});

const CreateBookingBody = Type.Object({
  vehicle_make_model: Type.Optional(Type.String({ maxLength: 140 })),
  vehicle_year: Type.Optional(Type.String({ maxLength: 10 })),
  preferred_date: Type.Optional(
    Type.String({ pattern: "^\\d{4}-\\d{2}-\\d{2}$" })
  ),
  preferred_time: Type.Optional(Type.String({ maxLength: 40 })),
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
  // Logged-in user booking create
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

  // Logged-in user own booking details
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

  // Admin booking list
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

  // Admin booking details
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

  // Admin booking status update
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