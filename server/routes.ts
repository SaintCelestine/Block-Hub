import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated, isAdmin } from "./googleAuth";
import { insertServerSchema, insertServerTagSchema } from "@shared/schema";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { wsManager } from "./websocket";

export async function registerRoutes(server: Server, app: Express): Promise<void> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Registration route
  app.post("/api/auth/register", async (req: any, res) => {
    try {
      const { email, password, firstName, lastName } = req.body;

      if (!email || !password || !firstName || !lastName) {
        return res.status(400).json({ message: "Email, password, first name, and last name are required" });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: "Password must be at least 6 characters long" });
      }

      // Check if user already exists
      const existingUser = await storage.getUserByEmail(email);
      
      if (existingUser) {
        return res.status(400).json({ message: "User with this email already exists" });
      }

      // Hash the password
      const passwordHash = await bcrypt.hash(password, 10);

      // Generate a unique ID
      const userId = `user-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // Check if this is the first user (becomes admin)
      const allUsers = await storage.getAllUsers();
      const isFirstUser = allUsers.length === 0;

      // Create the user (first user becomes admin)
      const newUser = await storage.createUser({
        id: userId,
        email,
        passwordHash,
        firstName,
        lastName,
        profileImageUrl: null,
        isAdmin: isFirstUser,
      });

      res.status(201).json({ 
        message: "Account created successfully. Please log in.",
        user: { id: newUser.id, email: newUser.email, firstName: newUser.firstName, lastName: newUser.lastName }
      });
    } catch (error) {
      console.error("Error registering user:", error);
      res.status(500).json({ message: "Failed to register user" });
    }
  });

  // Login route (email/password)
  app.post("/api/auth/login", async (req: any, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({ message: "Email and password are required" });
      }

      // Find user by email
      const user = await storage.getUserByEmail(email);

      if (!user || !user.passwordHash) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Verify password
      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Create session
      const sessionUser = {
        claims: { 
          sub: user.id, 
          email: user.email, 
          first_name: user.firstName, 
          last_name: user.lastName 
        },
        access_token: "local-token",
        refresh_token: "local-refresh-token",
        expires_at: Math.floor(Date.now() / 1000) + 3600 * 24 * 7, // 7 days
      };

      (req as any).login(sessionUser, (err: any) => {
        if (err) {
          console.error("Error logging in:", err);
          return res.status(500).json({ message: "Failed to log in" });
        }
        res.json({ 
          message: "Logged in successfully",
          user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, isAdmin: user.isAdmin }
        });
      });
    } catch (error) {
      console.error("Error logging in:", error);
      res.status(500).json({ message: "Failed to log in" });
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
      
      // Broadcast server creation to all clients
      const serverWithTags = await storage.getServer(server.id);
      if (serverWithTags) {
        wsManager.broadcastServerCreated(serverWithTags);
        const stats = await storage.getStats();
        wsManager.broadcastStatsUpdate(stats);
      }
      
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

      // Broadcast server update to all clients
      const serverWithTags = await storage.getServer(id);
      if (serverWithTags) {
        wsManager.broadcastServerUpdate(serverWithTags);
        const stats = await storage.getStats();
        wsManager.broadcastStatsUpdate(stats);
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

      // Broadcast server deletion to all clients
      wsManager.broadcastServerDeleted(id);
      const stats = await storage.getStats();
      wsManager.broadcastStatsUpdate(stats);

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

  // Server monitoring endpoints
  app.post("/api/servers/:id/check", isAuthenticated, isAdmin, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid server ID" });
      }

      const { updateServerStatus, queryServer } = await import("./monitor");
      const server = await storage.getServer(id);
      
      if (!server) {
        return res.status(404).json({ message: "Server not found" });
      }

      const status = await queryServer(server);
      await updateServerStatus(id);
      
      // WebSocket broadcast is handled in updateServerStatus

      res.json({ 
        message: "Server status updated",
        status,
        server: await storage.getServer(id)
      });
    } catch (error) {
      console.error("Error checking server:", error);
      res.status(500).json({ message: "Failed to check server status" });
    }
  });

  app.post("/api/admin/check-all-servers", isAuthenticated, isAdmin, async (_req, res) => {
    try {
      const { checkAllServers } = await import("./monitor");
      // Run in background, don't wait for completion
      checkAllServers().catch(console.error);
      
      res.json({ message: "Server status check initiated. This may take a few moments." });
    } catch (error) {
      console.error("Error initiating server check:", error);
      res.status(500).json({ message: "Failed to initiate server check" });
    }
  });
}
