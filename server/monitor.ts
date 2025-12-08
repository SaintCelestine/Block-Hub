import { status } from "minecraft-server-util";
import { storage } from "./storage";
import { wsManager } from "./websocket";
import type { Server } from "@shared/schema";

export interface ServerStatus {
  online: boolean;
  players: {
    online: number;
    max: number;
  };
  version?: string;
  motd?: string;
  latency?: number;
  error?: string;
}

/**
 * Query a single Minecraft server
 */
export async function queryServer(server: Server): Promise<ServerStatus> {
  try {
    const startTime = Date.now();
    console.log(`[Monitor] Querying ${server.name} (${server.ipAddress}:${server.port || 25565})...`);
    
    const response = await status(server.ipAddress, server.port || 25565, {
      timeout: 10000, // 10 second timeout (increased)
    });

    const latency = Date.now() - startTime;

    console.log(`[Monitor] ✅ ${server.name} is ONLINE: ${response.players.online}/${response.players.max} players`);

    return {
      online: true,
      players: {
        online: response.players.online,
        max: response.players.max,
      },
      version: response.version.name,
      motd: response.motd.clean,
      latency,
    };
  } catch (error: any) {
    console.log(`[Monitor] ❌ ${server.name} is OFFLINE: ${error.message || "Failed to connect"}`);
    return {
      online: false,
      players: {
        online: 0,
        max: server.maxPlayers || 100,
      },
      error: error.message || "Failed to connect",
    };
  }
}

/**
 * Update a single server's status in the database
 */
export async function updateServerStatus(serverId: number): Promise<void> {
  const server = await storage.getServer(serverId);
  if (!server) {
    throw new Error(`Server ${serverId} not found`);
  }

  const status = await queryServer(server);

  await storage.updateServer(serverId, {
    isOnline: status.online,
    currentPlayers: status.players.online,
    maxPlayers: status.players.max,
    version: status.version || server.version,
  });

  // Broadcast update to all connected WebSocket clients
  const updatedServer = await storage.getServer(serverId);
  if (updatedServer) {
    wsManager.broadcastServerUpdate(updatedServer);
    
    // Also broadcast stats update
    const stats = await storage.getStats();
    wsManager.broadcastStatsUpdate(stats);
  }
}

/**
 * Check all servers and update their status
 */
export async function checkAllServers(): Promise<void> {
  console.log(`[Monitor] Starting server status check at ${new Date().toISOString()}`);
  
  const servers = await storage.getServers();
  let checked = 0;
  let online = 0;
  let offline = 0;

  for (const server of servers) {
    try {
      await updateServerStatus(server.id);
      checked++;
      
      const updated = await storage.getServer(server.id);
      if (updated?.isOnline) {
        online++;
      } else {
        offline++;
      }
    } catch (error) {
      console.error(`[Monitor] Error checking server ${server.id}:`, error);
    }
  }

  console.log(`[Monitor] Checked ${checked} servers: ${online} online, ${offline} offline`);
}

/**
 * Start periodic server monitoring
 */
export function startMonitoring(intervalMinutes: number = 1): NodeJS.Timeout {
  console.log(`[Monitor] Starting periodic monitoring (every ${intervalMinutes} minute(s))`);
  
  // Run immediately on start
  checkAllServers().catch(console.error);

  // Then run on interval
  const interval = setInterval(() => {
    checkAllServers().catch(console.error);
  }, intervalMinutes * 60 * 1000);

  return interval;
}


