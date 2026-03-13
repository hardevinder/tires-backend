// src/models/booking.model.js

function cleanStr(v, max = 255) {
  if (v == null) return null;
  const s = String(v).trim();
  if (!s) return null;
  return s.slice(0, max);
}

function cleanPositiveInt(v) {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function cleanPrice(v) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Number(n.toFixed(2)) : 0;
}

export async function createBooking(db, payload) {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const {
      user_id = null,
      customer_name,
      phone,
      email = null,
      city = null,
      address_line = null,
      landmark = null,
      pincode = null,
      notes = null,
      items,
    } = payload;

    const safeUserId = cleanPositiveInt(user_id);
    const safeCustomerName = cleanStr(customer_name, 120);
    const safePhone = cleanStr(phone, 30);
    const safeEmail = cleanStr(email, 160);
    const safeCity = cleanStr(city, 80);
    const safeAddressLine = cleanStr(address_line, 255);
    const safeLandmark = cleanStr(landmark, 255);
    const safePincode = cleanStr(pincode, 20);
    const safeNotes = cleanStr(notes, 2000);

    if (!safeCustomerName) {
      const err = new Error("Customer name is required");
      err.statusCode = 400;
      throw err;
    }

    if (!safePhone) {
      const err = new Error("Phone is required");
      err.statusCode = 400;
      throw err;
    }

    if (!Array.isArray(items) || !items.length) {
      const err = new Error("At least one tyre item is required");
      err.statusCode = 400;
      throw err;
    }

    const normalizedItems = items.map((it) => ({
      tyre_id: cleanPositiveInt(it?.tyre_id),
      qty: Math.max(1, Number(it?.qty || 1)),
    }));

    const invalidItem = normalizedItems.find(
      (it) => !it.tyre_id || !Number.isInteger(it.qty) || it.qty <= 0
    );

    if (invalidItem) {
      const err = new Error("Invalid tyre item found");
      err.statusCode = 400;
      throw err;
    }

    const uniqueTyreIds = [...new Set(normalizedItems.map((it) => it.tyre_id))];

    if (!uniqueTyreIds.length) {
      const err = new Error("At least one valid tyre item is required");
      err.statusCode = 400;
      throw err;
    }

    const [validTyres] = await conn.query(
      `
      SELECT id, active, price
      FROM tyres
      WHERE active = 1
        AND id IN (${uniqueTyreIds.map(() => "?").join(",")})
      `,
      uniqueTyreIds
    );

    if (validTyres.length !== uniqueTyreIds.length) {
      const err = new Error("One or more tyres are invalid or inactive");
      err.statusCode = 400;
      throw err;
    }

    const tyreMap = new Map(
      validTyres.map((t) => [
        Number(t.id),
        {
          id: Number(t.id),
          price: cleanPrice(t.price),
        },
      ])
    );

    const [resB] = await conn.query(
      `
      INSERT INTO bookings (
        user_id,
        customer_name,
        phone,
        email,
        city,
        address_line,
        landmark,
        pincode,
        notes,
        status
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING')
      `,
      [
        safeUserId,
        safeCustomerName,
        safePhone,
        safeEmail,
        safeCity,
        safeAddressLine,
        safeLandmark,
        safePincode,
        safeNotes,
      ]
    );

    const bookingId = resB.insertId;

    let bookingTotal = 0;

    for (const it of normalizedItems) {
      const tyre = tyreMap.get(Number(it.tyre_id));

      if (!tyre) {
        const err = new Error("Invalid tyre item found");
        err.statusCode = 400;
        throw err;
      }

      const itemPrice = cleanPrice(tyre.price);
      const lineTotal = cleanPrice(itemPrice * it.qty);
      bookingTotal += lineTotal;

      await conn.query(
        `
        INSERT INTO booking_items (booking_id, tyre_id, price, qty)
        VALUES (?, ?, ?, ?)
        `,
        [bookingId, it.tyre_id, itemPrice, it.qty]
      );
    }

    await conn.commit();

    return {
      id: bookingId,
      total_price: cleanPrice(bookingTotal),
    };
  } catch (e) {
    try {
      await conn.rollback();
    } catch {}
    throw e;
  } finally {
    conn.release();
  }
}

export async function listBookings(db, { status, user_id } = {}) {
  const where = [];
  const params = [];

  if (status) {
    where.push("b.status = ?");
    params.push(String(status).trim().toUpperCase());
  }

  if (cleanPositiveInt(user_id)) {
    where.push("b.user_id = ?");
    params.push(cleanPositiveInt(user_id));
  }

  const sql = `
    SELECT
      b.id,
      b.user_id,
      b.customer_name,
      b.phone,
      b.email,
      b.city,
      b.address_line,
      b.landmark,
      b.pincode,
      b.notes,
      b.status,
      b.created_at,
      COALESCE(SUM(bi.price * bi.qty), 0) AS total_price,
      COALESCE(SUM(bi.qty), 0) AS item_count
    FROM bookings b
    LEFT JOIN booking_items bi ON bi.booking_id = b.id
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    GROUP BY
      b.id,
      b.user_id,
      b.customer_name,
      b.phone,
      b.email,
      b.city,
      b.address_line,
      b.landmark,
      b.pincode,
      b.notes,
      b.status,
      b.created_at
    ORDER BY b.id DESC
  `;

  const [rows] = await db.query(sql, params);

  const bookings = Array.isArray(rows)
    ? rows.map((row) => ({
        ...row,
        total_price: cleanPrice(row.total_price),
        item_count: Number(row.item_count || 0),
        items: [],
      }))
    : [];

  if (!bookings.length) return bookings;

  const bookingIds = bookings.map((b) => Number(b.id)).filter(Boolean);

  const [items] = await db.query(
    `
    SELECT
      bi.booking_id,
      bi.id,
      bi.qty,
      bi.price,
      (bi.price * bi.qty) AS line_total,
      t.id AS tyre_id,
      t.brand,
      t.name,
      t.size,
      t.image_url,
      c.title AS category_title,
      c.slug AS category_slug
    FROM booking_items bi
    JOIN tyres t ON t.id = bi.tyre_id
    LEFT JOIN categories c ON c.id = t.category_id
    WHERE bi.booking_id IN (${bookingIds.map(() => "?").join(",")})
    ORDER BY bi.booking_id DESC, bi.id ASC
    `,
    bookingIds
  );

  const itemsByBookingId = new Map();

  for (const it of Array.isArray(items) ? items : []) {
    const bookingId = Number(it.booking_id);
    if (!itemsByBookingId.has(bookingId)) {
      itemsByBookingId.set(bookingId, []);
    }

    itemsByBookingId.get(bookingId).push({
      id: it.id,
      tyre_id: it.tyre_id,
      brand: it.brand,
      name: it.name,
      size: it.size,
      qty: Number(it.qty || 0),
      price: cleanPrice(it.price),
      line_total: cleanPrice(it.line_total),
      image_url: it.image_url || null,
      image: it.image_url || null,
      category_title: it.category_title || null,
      category_slug: it.category_slug || null,
      category: it.category_slug || it.category_title || null,
    });
  }

  return bookings.map((booking) => ({
    ...booking,
    items: itemsByBookingId.get(Number(booking.id)) || [],
  }));
}

export async function getBookingById(db, id) {
  const bookingId = cleanPositiveInt(id);

  if (!bookingId) return null;

  const [bRows] = await db.query(
    `
    SELECT
      b.id,
      b.user_id,
      b.customer_name,
      b.phone,
      b.email,
      b.city,
      b.address_line,
      b.landmark,
      b.pincode,
      b.notes,
      b.status,
      b.created_at
    FROM bookings b
    WHERE b.id = ?
    LIMIT 1
    `,
    [bookingId]
  );

  if (!bRows.length) return null;

  const booking = bRows[0];

  const [items] = await db.query(
    `
    SELECT
      bi.id,
      bi.qty,
      bi.price,
      (bi.price * bi.qty) AS line_total,
      t.id AS tyre_id,
      t.brand,
      t.name,
      t.size,
      t.image_url,
      c.title AS category_title,
      c.slug AS category_slug
    FROM booking_items bi
    JOIN tyres t ON t.id = bi.tyre_id
    LEFT JOIN categories c ON c.id = t.category_id
    WHERE bi.booking_id = ?
    ORDER BY bi.id ASC
    `,
    [bookingId]
  );

  const normalizedItems = Array.isArray(items)
    ? items.map((it) => ({
        ...it,
        price: cleanPrice(it.price),
        line_total: cleanPrice(it.line_total),
        image: it.image_url || null,
        category: it.category_slug || it.category_title || null,
      }))
    : [];

  const totalPrice = normalizedItems.reduce(
    (sum, it) => sum + cleanPrice(it.line_total),
    0
  );

  return {
    ...booking,
    total_price: cleanPrice(totalPrice),
    items: normalizedItems,
  };
}

export async function updateBookingStatus(db, id, status) {
  const bookingId = cleanPositiveInt(id);
  const safeStatus = String(status || "")
    .trim()
    .toUpperCase();

  if (!bookingId) return 0;

  const [res] = await db.query(
    `UPDATE bookings SET status = ? WHERE id = ?`,
    [safeStatus, bookingId]
  );

  return res.affectedRows || 0;
}