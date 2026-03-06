import { buildApp } from "./app.js";
import { config as loadEnv } from "dotenv";

loadEnv();

const app = buildApp();

const PORT = Number(process.env.PORT || 5055);

app.listen({ port: PORT, host: "0.0.0.0" })
  .then(() => app.log.info(`🚀 OG Tyres backend running on port ${PORT}`))
  .catch((err) => {
    app.log.error(err);
    process.exit(1);
  });