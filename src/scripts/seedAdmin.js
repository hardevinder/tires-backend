import "dotenv/config";
import mysql from "mysql2/promise";
import { hashPassword } from "../utils/password.js";

const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  connectionLimit: 5,
});

const email = process.argv[2];
const password = process.argv[3];
const name = process.argv[4] || "Admin";

if (!email || !password) {
  console.log("Usage: node src/scripts/seedAdmin.js <email> <password> [name]");
  process.exit(1);
}

const run = async () => {
  const hash = await hashPassword(password);

  await pool.query(
    `
    INSERT INTO users (name, email, password_hash, role, active)
    VALUES (?,?,?,?,1)
    ON DUPLICATE KEY UPDATE
      name=VALUES(name),
      password_hash=VALUES(password_hash),
      role='ADMIN',
      active=1
    `,
    [name, email.toLowerCase(), hash, "ADMIN"]
  );

  console.log("✅ Admin created/updated:", email);
  await pool.end();
};

run().catch((e) => {
  console.error(e);
  process.exit(1);
});