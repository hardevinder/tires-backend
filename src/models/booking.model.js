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
      SELECT id, price, active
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

    const tyreMap = new Map(validTyres.map((t) => [Number(t.id), t]));

    let subtotal = 0;

    for (const item of normalizedItems) {
      const tyre = tyreMap.get(item.tyre_id);
      const price = Number(tyre?.price || 0);

      if (price > 0) {
        subtotal += price * item.qty;
      }
    }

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

    for (const it of normalizedItems) {
      await conn.query(
        `
        INSERT INTO booking_items (booking_id, tyre_id, qty)
        VALUES (?, ?, ?)
        `,
        [bookingId, it.tyre_id, it.qty]
      );
    }

    await conn.commit();

    return {
      id: bookingId,
      subtotal,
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
      b.created_at
    FROM bookings b
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY b.id DESC
  `;

  const [rows] = await db.query(sql, params);
  return rows;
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
      t.id AS tyre_id,
      t.brand,
      t.name,
      t.size,
      t.price,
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

  return {
    ...booking,
    items: Array.isArray(items)
      ? items.map((it) => ({
          ...it,
          image: it.image_url || null,
          category: it.category_slug || it.category_title || null,
        }))
      : [],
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