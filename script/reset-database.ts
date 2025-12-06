import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, "../database.sqlite");

async function resetDatabase() {
  try {
    if (fs.existsSync(dbPath)) {
      fs.unlinkSync(dbPath);
      console.log("✅ Database deleted successfully!");
      console.log("\n📝 Next steps:");
      console.log("   1. Run: npm run db:push");
      console.log("   2. Register a new account (first user will be admin)");
      console.log("   3. Your new account will have admin privileges\n");
    } else {
      console.log("ℹ️  Database file doesn't exist. Nothing to delete.");
    }
  } catch (error) {
    console.error("❌ Error deleting database:", error);
    process.exit(1);
  }
}

resetDatabase();

