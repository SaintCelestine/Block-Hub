import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import * as schema from "@shared/schema";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Use DATABASE_URL if provided, otherwise default to local SQLite file
const dbPath = process.env.DATABASE_URL || path.resolve(__dirname, "../../database.sqlite");

export const sqlite = new Database(dbPath);
sqlite.pragma("foreign_keys = ON"); // Enable foreign key constraints

export const db = drizzle(sqlite, { schema });
