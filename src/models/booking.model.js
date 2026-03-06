// src/models/booking.model.js

function cleanStr(v, max = 255) {
  if (v == null) return null;
  const s = String(v).trim();
  if (!s) return null;
  return s.slice(0, max);
}

function normalizeDate(v) {
  if (v == null) return null;
  const s = String(v).trim();
  if (!s) return null;

  // simple YYYY-MM-DD check
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  return s;
}

export async function createBooking(db, payload) {
  const conn = await db.getConnection();

  try {
    await conn.beginTransaction();

    const {
      customer_name,
      phone,
      email = null,
      city = null,
      address_line = null,
      landmark = null,
      pincode = null,
      vehicle_make_model = null,
      vehicle_year = null,
      preferred_date = null,
      preferred_time = null,
      notes = null,
      items,
    } = payload;

    const safeCustomerName = cleanStr(customer_name, 120);
    const safePhone = cleanStr(phone, 30);
    const safeEmail = cleanStr(email, 160);
    const safeCity = cleanStr(city, 80);
    const safeAddressLine = cleanStr(address_line, 255);
    const safeLandmark = cleanStr(landmark, 255);
    const safePincode = cleanStr(pincode, 20);
    const safeVehicleMakeModel = cleanStr(vehicle_make_model, 140);
    const safeVehicleYear = cleanStr(vehicle_year, 10);
    const safePreferredDate = normalizeDate(preferred_date);
    const safePreferredTime = cleanStr(preferred_time, 40);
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
      tyre_id: Number(it.tyre_id),
      qty: Math.max(1, Number(it.qty || 1)),
    }));

    const invalidItem = normalizedItems.find(
      (it) => !Number.isInteger(it.tyre_id) || it.tyre_id <= 0
    );

    if (invalidItem) {
      const err = new Error("Invalid tyre item found");
      err.statusCode = 400;
      throw err;
    }

    // ✅ use UNIQUE tyre ids for validation
    const uniqueTyreIds = [...new Set(normalizedItems.map((it) => it.tyre_id))];

    const [valid] = await conn.query(
      `SELECT id FROM tyres WHERE active = 1 AND id IN (${uniqueTyreIds
        .map(() => "?")
        .join(",")})`,
      uniqueTyreIds
    );

    if (valid.length !== uniqueTyreIds.length) {
      const err = new Error("One or more tyres are invalid/inactive");
      err.statusCode = 400;
      throw err;
    }

    // Insert booking
    const [resB] = await conn.query(
      `
      INSERT INTO bookings
        (
          customer_name,
          phone,
          email,
          city,
          address_line,
          landmark,
          pincode,
          vehicle_make_model,
          vehicle_year,
          notes,
          preferred_date,
          preferred_time,
          status
        )
      VALUES
        (?,?,?,?,?,?,?,?,?,?,?,?, 'PENDING')
      `,
      [
        safeCustomerName,
        safePhone,
        safeEmail,
        safeCity,
        safeAddressLine,
        safeLandmark,
        safePincode,
        safeVehicleMakeModel,
        safeVehicleYear,
        safeNotes,
        safePreferredDate,
        safePreferredTime,
      ]
    );

    const bookingId = resB.insertId;

    // Insert items
    for (const it of normalizedItems) {
      await conn.query(
        `INSERT INTO booking_items (booking_id, tyre_id, qty) VALUES (?,?,?)`,
        [bookingId, it.tyre_id, it.qty]
      );
    }

    await conn.commit();
    return bookingId;
  } catch (e) {
    try {
      await conn.rollback();
    } catch {}
    throw e;
  } finally {
    conn.release();
  }
}

export async function listBookings(db, { status } = {}) {
  const where = [];
  const params = [];

  if (status) {
    where.push("b.status = ?");
    params.push(String(status).toUpperCase());
  }

  const sql = `
    SELECT
      b.id,
      b.customer_name,
      b.phone,
      b.email,
      b.city,
      b.address_line,
      b.landmark,
      b.pincode,
      b.vehicle_make_model,
      b.vehicle_year,
      DATE_FORMAT(b.preferred_date, '%Y-%m-%d') AS preferred_date,
      b.preferred_time,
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
  const [bRows] = await db.query(
    `
    SELECT
      b.id,
      b.customer_name,
      b.phone,
      b.email,
      b.city,
      b.address_line,
      b.landmark,
      b.pincode,
      b.vehicle_make_model,
      b.vehicle_year,
      DATE_FORMAT(b.preferred_date, '%Y-%m-%d') AS preferred_date,
      b.preferred_time,
      b.notes,
      b.status,
      b.created_at
    FROM bookings b
    WHERE b.id = ?
    LIMIT 1
    `,
    [Number(id)]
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
      t.image_url,
      c.title AS category_title,
      c.slug AS category_slug
    FROM booking_items bi
    JOIN tyres t ON t.id = bi.tyre_id
    LEFT JOIN categories c ON c.id = t.category_id
    WHERE bi.booking_id = ?
    ORDER BY bi.id ASC
    `,
    [Number(id)]
  );

  return { ...booking, items };
}

export async function updateBookingStatus(db, id, status) {
  const [res] = await db.query(
    `UPDATE bookings SET status = ? WHERE id = ?`,
    [String(status).toUpperCase(), Number(id)]
  );

  return res.affectedRows || 0;
}