import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, "../database.sqlite");
const db = new Database(dbPath);

try {
  // Check if column exists
  const tableInfo = db.prepare("PRAGMA table_info(users)").all() as Array<{ name: string }>;
  const hasPasswordHash = tableInfo.some(col => col.name === "password_hash");
  
  if (!hasPasswordHash) {
    db.exec("ALTER TABLE users ADD COLUMN password_hash TEXT");
    console.log("✓ Added password_hash column to users table");
  } else {
    console.log("✓ password_hash column already exists");
  }
} catch (error) {
  console.error("Error adding column:", error);
  process.exit(1);
} finally {
  db.close();
}

