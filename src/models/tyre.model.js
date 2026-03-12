export async function listTyres(db, filters = {}) {
  const {
    categorySlug,
    categoryId,
    size,
    brand,
    search,
    active = true, // default only active tyres
  } = filters;

  const where = [];
  const params = [];

  // active filter
  if (active === true || active === "true" || active === 1 || active === "1") {
    where.push("t.active = 1");
  } else if (
    active === false ||
    active === "false" ||
    active === 0 ||
    active === "0"
  ) {
    where.push("t.active = 0");
  }

  if (categorySlug) {
    where.push("c.slug = ?");
    params.push(String(categorySlug));
  }

  if (categoryId) {
    where.push("t.category_id = ?");
    params.push(Number(categoryId));
  }

  if (size) {
    where.push("t.size = ?");
    params.push(String(size));
  }

  if (brand) {
    where.push("t.brand = ?");
    params.push(String(brand));
  }

  if (search) {
    where.push("(t.name LIKE ? OR t.brand LIKE ? OR t.size LIKE ? OR t.sku LIKE ?)");
    params.push(`%${search}%`, `%${search}%`, `%${search}%`, `%${search}%`);
  }

  const sql = `
    SELECT
      t.id,
      t.category_id,
      t.brand,
      t.name,
      t.size,
      t.sku,
      t.image_url,
      t.specs_json,
      t.stock_qty,
      t.price,
      t.active,
      t.created_at AS createdAt,
      t.updated_at AS updatedAt,
      c.id    AS categoryId,
      c.title AS category_title,
      c.slug  AS category_slug
    FROM tyres t
    JOIN categories c ON c.id = t.category_id
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY t.id DESC
  `;

  const [rows] = await db.query(sql, params);

  return rows.map((r) => ({
    ...r,
    stock_qty: r.stock_qty == null ? 0 : Number(r.stock_qty),
    price: r.price == null ? 0 : Number(r.price),
    specs_json:
      typeof r.specs_json === "string"
        ? safeJsonParse(r.specs_json)
        : r.specs_json,
    category: {
      id: r.categoryId ?? r.category_id,
      title: r.category_title,
      slug: r.category_slug,
    },
  }));
}

export async function getTyreById(db, id) {
  const [rows] = await db.query(
    `
    SELECT
      t.id,
      t.category_id,
      t.brand,
      t.name,
      t.size,
      t.sku,
      t.image_url,
      t.specs_json,
      t.stock_qty,
      t.price,
      t.active,
      t.created_at AS createdAt,
      t.updated_at AS updatedAt,
      c.id    AS categoryId,
      c.title AS category_title,
      c.slug  AS category_slug
    FROM tyres t
    JOIN categories c ON c.id = t.category_id
    WHERE t.id = ?
    LIMIT 1
    `,
    [Number(id)]
  );

  if (!rows.length) return null;

  const r = rows[0];
  return {
    ...r,
    stock_qty: r.stock_qty == null ? 0 : Number(r.stock_qty),
    price: r.price == null ? 0 : Number(r.price),
    specs_json:
      typeof r.specs_json === "string"
        ? safeJsonParse(r.specs_json)
        : r.specs_json,
    category: {
      id: r.categoryId ?? r.category_id,
      title: r.category_title,
      slug: r.category_slug,
    },
  };
}

export async function createTyre(db, data) {
  const {
    category_id,
    brand,
    name,
    size,
    sku = null,
    image_url = null,
    specs_json = null,
    stock_qty = 0,
    price = 0,
    active = true,
  } = data;

  const [res] = await db.query(
    `
    INSERT INTO tyres
      (
        category_id,
        brand,
        name,
        size,
        sku,
        image_url,
        specs_json,
        stock_qty,
        price,
        active
      )
    VALUES
      (?,?,?,?,?,?,?,?,?,?)
    `,
    [
      Number(category_id),
      String(brand),
      String(name),
      String(size),
      sku ? String(sku) : null,
      image_url ? String(image_url) : null,
      specs_json ? JSON.stringify(specs_json) : null,
      Number(stock_qty || 0),
      Number(price || 0),
      active ? 1 : 0,
    ]
  );

  return res.insertId;
}

export async function updateTyre(db, id, data) {
  const fields = [];
  const params = [];

  const allowed = [
    "category_id",
    "brand",
    "name",
    "size",
    "sku",
    "image_url",
    "specs_json",
    "stock_qty",
    "price",
    "active",
  ];

  for (const k of allowed) {
    if (Object.prototype.hasOwnProperty.call(data, k)) {
      if (k === "specs_json") {
        fields.push(`specs_json = ?`);
        params.push(data.specs_json ? JSON.stringify(data.specs_json) : null);
      } else if (k === "active") {
        fields.push(`active = ?`);
        params.push(data.active ? 1 : 0);
      } else if (k === "stock_qty") {
        fields.push(`stock_qty = ?`);
        params.push(
          data.stock_qty == null || data.stock_qty === ""
            ? 0
            : Number(data.stock_qty)
        );
      } else if (k === "price") {
        fields.push(`price = ?`);
        params.push(
          data.price == null || data.price === "" ? 0 : Number(data.price)
        );
      } else if (k === "category_id") {
        fields.push(`category_id = ?`);
        params.push(Number(data.category_id));
      } else {
        fields.push(`${k} = ?`);
        params.push(data[k] == null ? null : data[k]);
      }
    }
  }

  if (!fields.length) return 0;

  params.push(Number(id));
  const [res] = await db.query(
    `UPDATE tyres SET ${fields.join(", ")} WHERE id = ?`,
    params
  );
  return res.affectedRows || 0;
}

// small helper for image upload route
export async function updateTyreImage(db, id, image_url) {
  const [res] = await db.query(`UPDATE tyres SET image_url = ? WHERE id = ?`, [
    image_url ? String(image_url) : null,
    Number(id),
  ]);
  return res.affectedRows || 0;
}

export async function softDeleteTyre(db, id) {
  const [res] = await db.query(`UPDATE tyres SET active = 0 WHERE id = ?`, [
    Number(id),
  ]);
  return res.affectedRows || 0;
}

function safeJsonParse(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}