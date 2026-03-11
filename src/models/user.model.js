export async function getUserByEmail(db, email) {
  const [rows] = await db.query(
    `
      SELECT
        id,
        name,
        email,
        password_hash,
        role,
        active,
        phone,
        address_line1,
        address_line2,
        city,
        state,
        pincode,
        created_at,
        updated_at
      FROM users
      WHERE LOWER(email) = LOWER(?)
      LIMIT 1
    `,
    [String(email).trim()]
  );

  return rows[0] || null;
}

export async function getUserById(db, id) {
  const userId = Number(id);
  if (!Number.isFinite(userId) || userId <= 0) return null;

  const [rows] = await db.query(
    `
      SELECT
        id,
        name,
        email,
        password_hash,
        role,
        active,
        phone,
        address_line1,
        address_line2,
        city,
        state,
        pincode,
        created_at,
        updated_at
      FROM users
      WHERE id = ?
      LIMIT 1
    `,
    [userId]
  );

  return rows[0] || null;
}

export async function createUser(db, payload) {
  const name = String(payload?.name || "").trim();
  const email = String(payload?.email || "").trim().toLowerCase();
  const password_hash = String(payload?.password_hash || "");
  const role = String(payload?.role || "CUSTOMER").trim().toUpperCase();
  const active = payload?.active === 0 || payload?.active === false ? 0 : 1;

  const phone = payload?.phone ? String(payload.phone).trim() : null;
  const address_line1 = payload?.address_line1
    ? String(payload.address_line1).trim()
    : null;
  const address_line2 = payload?.address_line2
    ? String(payload.address_line2).trim()
    : null;
  const city = payload?.city ? String(payload.city).trim() : null;
  const state = payload?.state ? String(payload.state).trim() : null;
  const pincode = payload?.pincode ? String(payload.pincode).trim() : null;

  const [result] = await db.query(
    `
      INSERT INTO users
      (
        name,
        email,
        password_hash,
        role,
        active,
        phone,
        address_line1,
        address_line2,
        city,
        state,
        pincode
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      name,
      email,
      password_hash,
      role,
      active,
      phone,
      address_line1,
      address_line2,
      city,
      state,
      pincode,
    ]
  );

  return result.insertId;
}

export async function updateUserById(db, id, payload) {
  const userId = Number(id);
  if (!Number.isFinite(userId) || userId <= 0) {
    const err = new Error("Invalid user id");
    err.statusCode = 400;
    throw err;
  }

  const name = String(payload?.name || "").trim();
  const phone =
    payload?.phone === undefined || payload?.phone === null || payload?.phone === ""
      ? null
      : String(payload.phone).trim();

  const address_line1 = String(payload?.address_line1 || "").trim();

  const address_line2 =
    payload?.address_line2 === undefined ||
    payload?.address_line2 === null ||
    payload?.address_line2 === ""
      ? null
      : String(payload.address_line2).trim();

  const city = String(payload?.city || "").trim();
  const state = String(payload?.state || "").trim();
  const pincode = String(payload?.pincode || "").trim();

  const [result] = await db.query(
    `
      UPDATE users
      SET
        name = ?,
        phone = ?,
        address_line1 = ?,
        address_line2 = ?,
        city = ?,
        state = ?,
        pincode = ?
      WHERE id = ?
      LIMIT 1
    `,
    [name, phone, address_line1, address_line2, city, state, pincode, userId]
  );

  return result.affectedRows || 0;
}

export async function updateUserProfile(db, id, payload) {
  return updateUserById(db, id, payload);
}

export async function updateUserAddress(db, id, payload) {
  const userId = Number(id);
  if (!Number.isFinite(userId) || userId <= 0) {
    const err = new Error("Invalid user id");
    err.statusCode = 400;
    throw err;
  }

  const phone = payload?.phone ? String(payload.phone).trim() : null;
  const address_line1 = payload?.address_line1
    ? String(payload.address_line1).trim()
    : null;
  const address_line2 = payload?.address_line2
    ? String(payload.address_line2).trim()
    : null;
  const city = payload?.city ? String(payload.city).trim() : null;
  const state = payload?.state ? String(payload.state).trim() : null;
  const pincode = payload?.pincode ? String(payload.pincode).trim() : null;

  const [result] = await db.query(
    `
      UPDATE users
      SET
        phone = ?,
        address_line1 = ?,
        address_line2 = ?,
        city = ?,
        state = ?,
        pincode = ?
      WHERE id = ?
      LIMIT 1
    `,
    [phone, address_line1, address_line2, city, state, pincode, userId]
  );

  return result.affectedRows || 0;
}