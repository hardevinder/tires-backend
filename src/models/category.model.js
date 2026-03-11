export async function listCategories(db) {
  const [rows] = await db.query(
    `SELECT id, title, slug, description, image_url, active, created_at
     FROM categories
     ORDER BY id DESC`
  );
  return rows;
}

export async function createCategory(db, data) {
  const { title, slug, description, image_url = null, active } = data;

  const [res] = await db.query(
    `INSERT INTO categories (title, slug, description, image_url, active)
     VALUES (?,?,?,?,?)`,
    [title, slug, description ?? null, image_url ?? null, active ? 1 : 0]
  );

  return res.insertId;
}

export async function getCategoryById(db, id) {
  const [rows] = await db.query(
    `SELECT id, title, slug, description, image_url, active, created_at
     FROM categories
     WHERE id = ?
     LIMIT 1`,
    [id]
  );
  return rows[0] || null;
}

/* =========================
   UPDATE CATEGORY
========================= */
export async function updateCategoryById(db, id, data) {
  const { title, slug, description, image_url, active } = data;

  const fields = [];
  const values = [];

  if (title !== undefined) {
    fields.push("title = ?");
    values.push(title);
  }

  if (slug !== undefined) {
    fields.push("slug = ?");
    values.push(slug);
  }

  if (description !== undefined) {
    fields.push("description = ?");
    values.push(description ?? null);
  }

  if (image_url !== undefined) {
    fields.push("image_url = ?");
    values.push(image_url ?? null);
  }

  if (active !== undefined) {
    fields.push("active = ?");
    values.push(active ? 1 : 0);
  }

  if (!fields.length) return 0;

  values.push(id);

  const [res] = await db.query(
    `UPDATE categories
     SET ${fields.join(", ")}
     WHERE id = ?`,
    values
  );

  return res.affectedRows;
}

/* =========================
   UPDATE CATEGORY IMAGE
========================= */
export async function updateCategoryImage(db, id, image_url) {
  const [res] = await db.query(
    `UPDATE categories
     SET image_url = ?
     WHERE id = ?`,
    [image_url ?? null, id]
  );

  return res.affectedRows || 0;
}

/* =========================
   DELETE CATEGORY
========================= */
export async function deleteCategoryById(db, id) {
  const [res] = await db.query(
    `DELETE FROM categories WHERE id = ?`,
    [id]
  );

  return res.affectedRows;
}