import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import bcrypt from "bcryptjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, "../database.sqlite");
const db = new Database(dbPath);

async function resetAdminPassword() {
  try {
    // Get all admin users
    const admins = db.prepare("SELECT * FROM users WHERE is_admin = 1").all() as Array<{
      id: string;
      email: string;
      first_name: string | null;
      last_name: string | null;
      password_hash: string | null;
    }>;

    if (admins.length === 0) {
      console.log("❌ No admin users found in the database.");
      console.log("   You may need to create a new admin account.");
      db.close();
      return;
    }

    console.log("\n📋 Found admin user(s):");
    admins.forEach((admin, index) => {
      console.log(`   ${index + 1}. ${admin.email} (ID: ${admin.id})`);
    });

    // Reset password for the first admin
    const admin = admins[0];
    const newPassword = "admin123"; // Default password
    const passwordHash = await bcrypt.hash(newPassword, 10);

    db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(passwordHash, admin.id);

    console.log("\n✅ Admin password reset successfully!");
    console.log(`\n📧 Email: ${admin.email}`);
    console.log(`🔑 New Password: ${newPassword}`);
    console.log("\n⚠️  Please change this password after logging in!");
    console.log("\n💡 You can now log in at: http://localhost:5000/login\n");

  } catch (error) {
    console.error("❌ Error resetting password:", error);
    process.exit(1);
  } finally {
    db.close();
  }
}

resetAdminPassword();

