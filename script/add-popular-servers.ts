import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import { status } from "minecraft-server-util";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.resolve(__dirname, "../database.sqlite");
const db = new Database(dbPath);

interface ServerData {
  name: string;
  ipAddress: string;
  port: number;
  description?: string;
  websiteUrl?: string;
  discordUrl?: string;
  iconUrl?: string;
}

const popularServers: ServerData[] = [
  {
    name: "Hypixel",
    ipAddress: "mc.hypixel.net",
    port: 25565,
    description: "The largest Minecraft server network with thousands of minigames and game modes.",
    websiteUrl: "https://hypixel.net",
    iconUrl: "https://hypixel.net/images/logo.png",
  },
  {
    name: "Mineplex",
    ipAddress: "us.mineplex.com",
    port: 25565,
    description: "One of the oldest and most popular Minecraft servers.",
    websiteUrl: "https://www.mineplex.com",
  },
  {
    name: "The Hive",
    ipAddress: "play.hivemc.com",
    port: 25565,
    description: "Popular minigames server with unique game modes.",
    websiteUrl: "https://hivemc.com",
  },
  {
    name: "CubeCraft Games",
    ipAddress: "play.cubecraft.net",
    port: 25565,
    description: "Large European Minecraft server with various game modes.",
    websiteUrl: "https://www.cubecraft.net",
  },
];

async function addServer(serverData: ServerData) {
  try {
    // Check if server already exists
    const existing = db
      .prepare("SELECT id FROM servers WHERE ip_address = ? AND port = ?")
      .get(serverData.ipAddress, serverData.port);

    if (existing) {
      console.log(`⏭️  Skipping ${serverData.name} - already exists`);
      return;
    }

    // Try to get server info
    let serverInfo = null;
    try {
      const response = await status(serverData.ipAddress, {
        port: serverData.port,
        timeout: 5000,
      });
      serverInfo = {
        isOnline: true,
        currentPlayers: response.players.online,
        maxPlayers: response.players.max,
        version: response.version.name,
      };
      console.log(`✅ ${serverData.name} is online: ${serverInfo.currentPlayers}/${serverInfo.maxPlayers} players`);
    } catch (error) {
      serverInfo = {
        isOnline: false,
        currentPlayers: 0,
        maxPlayers: 100,
      };
      console.log(`⚠️  ${serverData.name} is offline or unreachable`);
    }

    // Insert server
    const result = db
      .prepare(
        `INSERT INTO servers (
          name, ip_address, port, description, website_url, discord_url, icon_url,
          is_online, current_players, max_players, version, is_featured, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        serverData.name,
        serverData.ipAddress,
        serverData.port,
        serverData.description || null,
        serverData.websiteUrl || null,
        serverData.discordUrl || null,
        serverData.iconUrl || null,
        serverInfo.isOnline ? 1 : 0,
        serverInfo.currentPlayers,
        serverInfo.maxPlayers,
        serverInfo.version || null,
        1, // Featured
        Math.floor(Date.now() / 1000),
        Math.floor(Date.now() / 1000)
      );

    console.log(`✅ Added ${serverData.name} (ID: ${result.lastInsertRowid})`);
  } catch (error: any) {
    console.error(`❌ Error adding ${serverData.name}:`, error.message);
  }
}

async function addPopularServers() {
  console.log("\n🚀 Adding popular Minecraft servers...\n");

  for (const server of popularServers) {
    await addServer(server);
    // Small delay to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  console.log("\n✅ Done! Check your admin panel to see the servers.\n");
  db.close();
}

addPopularServers().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});

