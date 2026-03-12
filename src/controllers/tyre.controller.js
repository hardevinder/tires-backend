import fs from "fs";
import path from "path";
import { pipeline } from "stream/promises";

import {
  listTyres,
  getTyreById,
  createTyre,
  updateTyre,
  softDeleteTyre,
  updateTyreImage,
} from "../models/tyre.model.js";

function safeMessage(err, fallback = "Server error") {
  const msg = err?.message ? String(err.message).trim() : "";
  return msg || fallback;
}

export async function getAllTyres(req, reply) {
  try {
    const rows = await listTyres(req.server.db, req.query || {});
    return rows;
  } catch (e) {
    return reply.code(500).send({
      message: safeMessage(e),
    });
  }
}

export async function getOneTyre(req, reply) {
  try {
    const id = Number(req.params.id);
    const tyre = await getTyreById(req.server.db, id);

    if (!tyre) {
      return reply.code(404).send({ message: "Tyre not found" });
    }

    return tyre;
  } catch (e) {
    return reply.code(500).send({
      message: safeMessage(e),
    });
  }
}

export async function addTyre(req, reply) {
  try {
    const id = await createTyre(req.server.db, req.body);
    const tyre = await getTyreById(req.server.db, id);

    reply.code(201);
    return tyre;
  } catch (e) {
    return reply.code(500).send({
      message: safeMessage(e),
    });
  }
}

export async function editTyre(req, reply) {
  try {
    const id = Number(req.params.id);

    const exists = await getTyreById(req.server.db, id);
    if (!exists) {
      return reply.code(404).send({ message: "Tyre not found" });
    }

    const affected = await updateTyre(req.server.db, id, req.body);
    if (!affected) {
      return reply.code(400).send({ message: "Nothing updated" });
    }

    const updated = await getTyreById(req.server.db, id);
    return updated;
  } catch (e) {
    return reply.code(500).send({
      message: safeMessage(e),
    });
  }
}

export async function removeTyre(req, reply) {
  try {
    const id = Number(req.params.id);

    const exists = await getTyreById(req.server.db, id);
    if (!exists) {
      return reply.code(404).send({ message: "Tyre not found" });
    }

    await softDeleteTyre(req.server.db, id);
    return { message: "Tyre deactivated (soft delete)" };
  } catch (e) {
    return reply.code(500).send({
      message: safeMessage(e),
    });
  }
}

/* ============================================================
   Upload tyre image
   Route: POST /api/tyres/:id/image  (admin)
   FormData field name: "file"
============================================================ */
export async function uploadTyreImage(req, reply) {
  try {
    const id = Number(req.params.id);

    const exists = await getTyreById(req.server.db, id);
    if (!exists) {
      return reply.code(404).send({ message: "Tyre not found" });
    }

    const part = await req.file();
    if (!part) {
      return reply
        .code(400)
        .send({ message: "Image file is required (field name: file)" });
    }

    const ext = path.extname(part.filename || "").toLowerCase();
    const allowed = new Set([".jpg", ".jpeg", ".png", ".webp"]);
    const safeExt = allowed.has(ext) ? ext : ".jpg";

    const dir = path.join(process.cwd(), "uploads", "tyres");
    fs.mkdirSync(dir, { recursive: true });

    const fileName = `tyre_${id}_${Date.now()}${safeExt}`;
    const filePath = path.join(dir, fileName);

    await pipeline(part.file, fs.createWriteStream(filePath));

    const image_url = `/uploads/tyres/${fileName}`;

    await updateTyreImage(req.server.db, id, image_url);

    const updated = await getTyreById(req.server.db, id);
    return { message: "Image uploaded", image_url, tyre: updated };
  } catch (e) {
    return reply.code(500).send({
      message: safeMessage(e),
    });
  }
}