import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "http";
import type { ServerWithTags } from "@shared/schema";

// Extend WebSocket type to include isAlive property for keep-alive mechanism
interface ExtendedWebSocket extends WebSocket {
  isAlive?: boolean;
}

export interface WebSocketMessage {
  type: "server_update" | "server_created" | "server_deleted" | "stats_update";
  data: any;
}

class WebSocketManager {
  private wss: WebSocketServer | null = null;
  private clients: Set<ExtendedWebSocket> = new Set();

  initialize(server: Server) {
    this.wss = new WebSocketServer({ server, path: "/ws" });

    this.wss.on("connection", (ws: WebSocket) => {
      console.log("[WebSocket] Client connected");
      const extendedWs = ws as ExtendedWebSocket;
      extendedWs.isAlive = true;
      this.clients.add(extendedWs);

      // Send welcome message
      extendedWs.send(
        JSON.stringify({
          type: "connected",
          message: "Connected to real-time updates",
        })
      );

      // Handle client disconnect
      extendedWs.on("close", () => {
        console.log("[WebSocket] Client disconnected");
        this.clients.delete(extendedWs);
      });

      // Handle errors
      extendedWs.on("error", (error) => {
        console.error("[WebSocket] Error:", error);
        this.clients.delete(extendedWs);
      });

      // Handle pong (keep-alive)
      extendedWs.on("pong", () => {
        // Mark client as alive when pong is received
        extendedWs.isAlive = true;
      });
    });

    // Keep-alive: ping clients every 30 seconds
    setInterval(() => {
      this.clients.forEach((ws) => {
        if (ws.isAlive === false) {
          this.clients.delete(ws);
          return ws.terminate();
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    console.log("[WebSocket] Server initialized on /ws");
  }

  broadcast(message: WebSocketMessage) {
    if (!this.wss) return;

    const data = JSON.stringify(message);
    let sentCount = 0;

    this.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(data);
          sentCount++;
        } catch (error) {
          console.error("[WebSocket] Error sending message:", error);
          this.clients.delete(ws);
        }
      }
    });

    if (sentCount > 0) {
      console.log(`[WebSocket] Broadcasted ${message.type} to ${sentCount} client(s)`);
    }
  }

  broadcastServerUpdate(server: ServerWithTags) {
    this.broadcast({
      type: "server_update",
      data: server,
    });
  }

  broadcastServerCreated(server: ServerWithTags) {
    this.broadcast({
      type: "server_created",
      data: server,
    });
  }

  broadcastServerDeleted(serverId: number) {
    this.broadcast({
      type: "server_deleted",
      data: { id: serverId },
    });
  }

  broadcastStatsUpdate(stats: { servers: number; players: number }) {
    this.broadcast({
      type: "stats_update",
      data: stats,
    });
  }

  getClientCount(): number {
    return this.clients.size;
  }
}

export const wsManager = new WebSocketManager();

