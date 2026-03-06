import {
  createCategory,
  getCategoryById,
  listCategories,
  updateCategoryById,
  deleteCategoryById,
} from "../models/category.model.js";

/**
 * GET /api/categories
 * Public list
 */
export async function getAllCategories(req, reply) {
  const rows = await listCategories(req.server.db);
  return rows;
}

/**
 * GET /api/categories/:id
 * Useful for edit screen
 */
export async function getOneCategory(req, reply) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id <= 0) {
    return reply.code(400).send({ message: "Invalid category id" });
  }

  const cat = await getCategoryById(req.server.db, id);
  if (!cat) {
    return reply.code(404).send({ message: "Category not found" });
  }

  return cat;
}

/**
 * POST /api/categories
 * Admin create
 */
export async function addCategory(req, reply) {
  // body already validated by route schema
  const id = await createCategory(req.server.db, req.body);

  const cat = await getCategoryById(req.server.db, id);
  reply.code(201);
  return cat;
}

/**
 * PUT /api/categories/:id
 * Admin update
 */
export async function updateCategory(req, reply) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id <= 0) {
    return reply.code(400).send({ message: "Invalid category id" });
  }

  const payload = req.body || {};

  // Prevent empty updates
  const hasAnyField =
    payload.title !== undefined ||
    payload.slug !== undefined ||
    payload.description !== undefined ||
    payload.active !== undefined;

  if (!hasAnyField) {
    return reply.code(400).send({ message: "No fields to update" });
  }

  // Ensure record exists (nice error message)
  const exists = await getCategoryById(req.server.db, id);
  if (!exists) {
    return reply.code(404).send({ message: "Category not found" });
  }

  await updateCategoryById(req.server.db, id, payload);

  const updated = await getCategoryById(req.server.db, id);
  return updated;
}

/**
 * DELETE /api/categories/:id
 * Admin delete
 */
export async function removeCategory(req, reply) {
  const id = Number(req.params.id);
  if (!Number.isFinite(id) || id <= 0) {
    return reply.code(400).send({ message: "Invalid category id" });
  }

  const exists = await getCategoryById(req.server.db, id);
  if (!exists) {
    return reply.code(404).send({ message: "Category not found" });
  }

  await deleteCategoryById(req.server.db, id);
  return { ok: true };
}