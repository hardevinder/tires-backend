import { Type } from "@sinclair/typebox";
import { requireAdmin } from "../middleware/auth.middleware.js";
import {
  createBookingPublic,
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
  customer_name: Type.String({ minLength: 2, maxLength: 120 }),
  phone: Type.String({ minLength: 6, maxLength: 30 }),

  email: Type.Optional(Type.String({ maxLength: 160 })),
  city: Type.Optional(Type.String({ maxLength: 80 })),
  address_line: Type.Optional(Type.String({ maxLength: 255 })),
  landmark: Type.Optional(Type.String({ maxLength: 255 })),
  pincode: Type.Optional(Type.String({ maxLength: 20 })),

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
  // Public booking create
  app.post(
    "/",
    {
      schema: {
        body: CreateBookingBody,
      },
    },
    createBookingPublic
  );

  // Admin booking list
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
}