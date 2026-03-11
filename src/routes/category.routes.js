import { Type } from "@sinclair/typebox";
import {
  getAllCategories,
  getOneCategory,
  addCategory,
  updateCategory,
  removeCategory,
  uploadCategoryImage,
} from "../controllers/category.controller.js";
import { requireAdmin } from "../middleware/auth.middleware.js";

const CategoryParams = Type.Object({
  id: Type.String({ minLength: 1 }),
});

const CreateCategoryBody = Type.Object({
  title: Type.String({ minLength: 2, maxLength: 80 }),
  slug: Type.String({ minLength: 2, maxLength: 100 }),
  description: Type.Optional(Type.String({ maxLength: 255 })),
  image_url: Type.Optional(Type.Union([Type.String({ maxLength: 500 }), Type.Null()])),
  active: Type.Optional(Type.Boolean()),
});

const UpdateCategoryBody = Type.Partial(CreateCategoryBody);

export default async function categoryRoutes(app) {
  // Public
  app.get("/", getAllCategories);
  app.get("/:id", { schema: { params: CategoryParams } }, getOneCategory);

  // Admin
  app.post(
    "/",
    { preHandler: requireAdmin, schema: { body: CreateCategoryBody } },
    addCategory
  );

  app.put(
    "/:id",
    {
      preHandler: requireAdmin,
      schema: { params: CategoryParams, body: UpdateCategoryBody },
    },
    updateCategory
  );

  // ✅ NEW: upload category image
  app.post(
    "/:id/image",
    {
      preHandler: requireAdmin,
      schema: { params: CategoryParams },
    },
    uploadCategoryImage
  );

  app.delete(
    "/:id",
    { preHandler: requireAdmin, schema: { params: CategoryParams } },
    removeCategory
  );
}