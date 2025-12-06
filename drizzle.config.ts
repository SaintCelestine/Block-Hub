import "dotenv/config";
import { defineConfig } from "drizzle-kit";

// Use DATABASE_URL if provided, otherwise default to local SQLite file
const dbPath = process.env.DATABASE_URL || "./database.sqlite";

export default defineConfig({
  out: "./migrations",
  schema: "./shared/schema.ts",
  dialect: "sqlite",
  dbCredentials: {
    url: dbPath,
  },
});
