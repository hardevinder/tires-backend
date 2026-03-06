export async function getUserByEmail(db, email) {
  const [rows] = await db.query(
    `SELECT id, name, email, password_hash, role, active
     FROM users
     WHERE email = ?
     LIMIT 1`,
    [String(email).trim().toLowerCase()]
  );
  return rows[0] || null;
}