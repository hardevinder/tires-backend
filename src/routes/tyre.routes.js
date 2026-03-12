import { Type } from "@sinclair/typebox";
import { requireAdmin } from "../middleware/auth.middleware.js";
import {
  getAllTyres,
  getOneTyre,
  addTyre,
  editTyre,
  removeTyre,
  uploadTyreImage,
} from "../controllers/tyre.controller.js";

const IdParam = Type.Object({
  id: Type.Integer({ minimum: 1 }),
});

const TyreSpecs = Type.Optional(Type.Object({}, { additionalProperties: true }));

const CreateTyreBody = Type.Object({
  category_id: Type.Integer({ minimum: 1 }),
  brand: Type.String({ minLength: 2, maxLength: 80 }),
  name: Type.String({ minLength: 2, maxLength: 120 }),
  size: Type.String({ minLength: 2, maxLength: 40 }),
  sku: Type.Optional(Type.String({ maxLength: 80 })),
  image_url: Type.Optional(Type.String({ maxLength: 255 })),
  specs_json: TyreSpecs,
  stock_qty: Type.Optional(Type.Integer({ minimum: 0 })),
  price: Type.Optional(Type.Number({ minimum: 0 })),
  active: Type.Optional(Type.Boolean()),
});

const UpdateTyreBody = Type.Partial(CreateTyreBody);

const ListQuery = Type.Partial(
  Type.Object({
    categorySlug: Type.String(),
    categoryId: Type.Integer(),
    size: Type.String(),
    brand: Type.String(),
    search: Type.String(),
    active: Type.Union([Type.Boolean(), Type.String()]),
  })
);

export default async function tyreRoutes(app) {
  // Public: list tyres
  app.get("/", { schema: { querystring: ListQuery } }, getAllTyres);

  // Public: tyre details
  app.get("/:id", { schema: { params: IdParam } }, getOneTyre);

  // Admin: create/update/delete
  app.post(
    "/",
    {
      preHandler: requireAdmin,
      schema: { body: CreateTyreBody },
    },
    addTyre
  );

  app.put(
    "/:id",
    {
      preHandler: requireAdmin,
      schema: { params: IdParam, body: UpdateTyreBody },
    },
    editTyre
  );

  app.delete(
    "/:id",
    {
      preHandler: requireAdmin,
      schema: { params: IdParam },
    },
    removeTyre
  );

  // Admin: upload image
  // POST /api/tyres/:id/image
  app.post(
    "/:id/image",
    {
      preHandler: requireAdmin,
      schema: { params: IdParam },
    },
    uploadTyreImage
  );
}