import fs from "fs";
import path from "path";
import { pipeline } from "stream/promises";

import {
  createCategory,
  getCategoryById,
  listCategories,
  updateCategoryById,
  deleteCategoryById,
  updateCategoryImage,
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

  const hasAnyField =
    payload.title !== undefined ||
    payload.slug !== undefined ||
    payload.description !== undefined ||
    payload.image_url !== undefined ||
    payload.active !== undefined;

  if (!hasAnyField) {
    return reply.code(400).send({ message: "No fields to update" });
  }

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

/* ============================================================
   ✅ NEW: Upload category image
   Route: POST /api/categories/:id/image
   FormData field name: "file"
============================================================ */
export async function uploadCategoryImage(req, reply) {
  const id = Number(req.params.id);

  if (!Number.isFinite(id) || id <= 0) {
    return reply.code(400).send({ message: "Invalid category id" });
  }

  const exists = await getCategoryById(req.server.db, id);
  if (!exists) {
    return reply.code(404).send({ message: "Category not found" });
  }

  const part = await req.file();
  if (!part) {
    return reply.code(400).send({ message: "Image file is required (field name: file)" });
  }

  const ext = path.extname(part.filename || "").toLowerCase();
  const allowed = new Set([".jpg", ".jpeg", ".png", ".webp"]);
  const safeExt = allowed.has(ext) ? ext : ".jpg";

  const dir = path.join(process.cwd(), "uploads", "categories");
  fs.mkdirSync(dir, { recursive: true });

  const fileName = `category_${id}_${Date.now()}${safeExt}`;
  const filePath = path.join(dir, fileName);

  await pipeline(part.file, fs.createWriteStream(filePath));

  const image_url = `/uploads/categories/${fileName}`;

  await updateCategoryImage(req.server.db, id, image_url);

  const updated = await getCategoryById(req.server.db, id);
  return {
    message: "Image uploaded",
    image_url,
    category: updated,
  };
}