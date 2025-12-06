import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin } from "./replitAuth";
import { insertServerSchema, insertServerTagSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(server: Server, app: Express): Promise<void> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Stats
  app.get("/api/stats", async (_req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Servers - Public routes
  app.get("/api/servers", async (req: any, res) => {
    try {
      const featured = req.query.featured === "true";
      const serversData = featured
        ? await storage.getFeaturedServers()
        : await storage.getServers();

      // Mark favorites if user is authenticated
      if (req.isAuthenticated() && req.user?.claims?.sub) {
        const userId = req.user.claims.sub;
        const serversWithFavorites = await Promise.all(
          serversData.map(async (server) => ({
            ...server,
            isFavorited: await storage.isFavorited(userId, server.id),
          }))
        );
        return res.json(serversWithFavorites);
      }

      res.json(serversData);
    } catch (error) {
      console.error("Error fetching servers:", error);
      res.status(500).json({ message: "Failed to fetch servers" });
    }
  });

  app.get("/api/servers/:id", async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid server ID" });
      }

      const server = await storage.getServer(id);
      if (!server) {
        return res.status(404).json({ message: "Server not found" });
      }

      // Mark favorite if user is authenticated
      if (req.isAuthenticated() && req.user?.claims?.sub) {
        const userId = req.user.claims.sub;
        const isFavorited = await storage.isFavorited(userId, id);
        return res.json({ ...server, isFavorited });
      }

      res.json(server);
    } catch (error) {
      console.error("Error fetching server:", error);
      res.status(500).json({ message: "Failed to fetch server" });
    }
  });

  // Servers - Admin routes
  const serverInputSchema = insertServerSchema.extend({
    tagIds: z.array(z.number()).optional(),
  });

  app.post("/api/servers", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const parsed = serverInputSchema.parse(req.body);
      const { tagIds, ...serverData } = parsed;
      const server = await storage.createServer(
        { ...serverData, ownerId: req.user.claims.sub },
        tagIds
      );
      res.status(201).json(server);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating server:", error);
      res.status(500).json({ message: "Failed to create server" });
    }
  });

  app.patch("/api/servers/:id", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid server ID" });
      }

      const parsed = serverInputSchema.partial().parse(req.body);
      const { tagIds, ...serverData } = parsed;
      const server = await storage.updateServer(id, serverData, tagIds);

      if (!server) {
        return res.status(404).json({ message: "Server not found" });
      }

      res.json(server);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating server:", error);
      res.status(500).json({ message: "Failed to update server" });
    }
  });

  app.delete("/api/servers/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid server ID" });
      }

      const deleted = await storage.deleteServer(id);
      if (!deleted) {
        return res.status(404).json({ message: "Server not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting server:", error);
      res.status(500).json({ message: "Failed to delete server" });
    }
  });

  // Tags
  app.get("/api/tags", async (_req, res) => {
    try {
      const tags = await storage.getTags();
      res.json(tags);
    } catch (error) {
      console.error("Error fetching tags:", error);
      res.status(500).json({ message: "Failed to fetch tags" });
    }
  });

  app.post("/api/tags", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const parsed = insertServerTagSchema.parse(req.body);
      const tag = await storage.createTag(parsed);
      res.status(201).json(tag);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error creating tag:", error);
      res.status(500).json({ message: "Failed to create tag" });
    }
  });

  app.patch("/api/tags/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid tag ID" });
      }

      const parsed = insertServerTagSchema.partial().parse(req.body);
      const tag = await storage.updateTag(id, parsed);

      if (!tag) {
        return res.status(404).json({ message: "Tag not found" });
      }

      res.json(tag);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0].message });
      }
      console.error("Error updating tag:", error);
      res.status(500).json({ message: "Failed to update tag" });
    }
  });

  app.delete("/api/tags/:id", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid tag ID" });
      }

      const deleted = await storage.deleteTag(id);
      if (!deleted) {
        return res.status(404).json({ message: "Tag not found" });
      }

      res.status(204).send();
    } catch (error) {
      console.error("Error deleting tag:", error);
      res.status(500).json({ message: "Failed to delete tag" });
    }
  });

  // Favorites
  app.get("/api/favorites", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const favoritesData = await storage.getFavorites(userId);
      res.json(favoritesData);
    } catch (error) {
      console.error("Error fetching favorites:", error);
      res.status(500).json({ message: "Failed to fetch favorites" });
    }
  });

  app.post("/api/favorites", isAuthenticated, async (req: any, res) => {
    try {
      const { serverId } = req.body;
      if (!serverId || typeof serverId !== "number") {
        return res.status(400).json({ message: "Invalid server ID" });
      }

      const userId = req.user.claims.sub;
      await storage.addFavorite(userId, serverId);
      res.status(201).json({ success: true });
    } catch (error) {
      console.error("Error adding favorite:", error);
      res.status(500).json({ message: "Failed to add favorite" });
    }
  });

  app.delete("/api/favorites/:serverId", isAuthenticated, async (req: any, res) => {
    try {
      const serverId = parseInt(req.params.serverId);
      if (isNaN(serverId)) {
        return res.status(400).json({ message: "Invalid server ID" });
      }

      const userId = req.user.claims.sub;
      await storage.removeFavorite(userId, serverId);
      res.status(204).send();
    } catch (error) {
      console.error("Error removing favorite:", error);
      res.status(500).json({ message: "Failed to remove favorite" });
    }
  });

  // Admin users list
  app.get("/api/admin/users", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const allUsers = await storage.getAllUsers();
      res.json(allUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ message: "Failed to fetch users" });
    }
  });
}
