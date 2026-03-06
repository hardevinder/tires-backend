import fp from "fastify-plugin";
import mysql from "mysql2/promise";
import { config } from "dotenv";

config(); // loads .env

async function dbPlugin(app) {
  const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: "utf8mb4",
  });

  app.decorate("db", pool);

  app.addHook("onClose", async () => {
    await pool.end();
  });
}

export default fp(dbPlugin);