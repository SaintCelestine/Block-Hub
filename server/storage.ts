import {
  users,
  servers,
  serverTags,
  serverToTags,
  favorites,
  type User,
  type UpsertUser,
  type Server,
  type InsertServer,
  type ServerTag,
  type InsertServerTag,
  type ServerWithTags,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  createUser(user: UpsertUser & { passwordHash?: string | null }): Promise<User>;
  getAllUsers(): Promise<User[]>;
  
  // Server operations
  getServers(): Promise<ServerWithTags[]>;
  getServer(id: number): Promise<ServerWithTags | undefined>;
  getFeaturedServers(): Promise<ServerWithTags[]>;
  createServer(server: InsertServer, tagIds?: number[]): Promise<Server>;
  updateServer(id: number, server: Partial<InsertServer>, tagIds?: number[]): Promise<Server | undefined>;
  deleteServer(id: number): Promise<boolean>;
  
  // Tag operations
  getTags(): Promise<ServerTag[]>;
  getTag(id: number): Promise<ServerTag | undefined>;
  createTag(tag: InsertServerTag): Promise<ServerTag>;
  updateTag(id: number, tag: Partial<InsertServerTag>): Promise<ServerTag | undefined>;
  deleteTag(id: number): Promise<boolean>;
  
  // Favorites operations
  getFavorites(userId: string): Promise<ServerWithTags[]>;
  addFavorite(userId: string, serverId: number): Promise<void>;
  removeFavorite(userId: string, serverId: number): Promise<void>;
  isFavorited(userId: string, serverId: number): Promise<boolean>;
  
  // Stats
  getStats(): Promise<{ servers: number; players: number }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    // Check if this is the first user - make them admin
    const existingUsers = await db.select().from(users).limit(1);
    const isFirstUser = existingUsers.length === 0;
    
    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        isAdmin: isFirstUser ? true : (userData.isAdmin ?? false),
      })
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async createUser(userData: UpsertUser & { passwordHash?: string | null }): Promise<User> {
    // Check if this is the first user - make them admin
    const existingUsers = await db.select().from(users).limit(1);
    const isFirstUser = existingUsers.length === 0;
    
    const [user] = await db
      .insert(users)
      .values({
        ...userData,
        isAdmin: isFirstUser ? true : (userData.isAdmin ?? false),
      })
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users);
  }

  // Server operations
  async getServers(): Promise<ServerWithTags[]> {
    const allServers = await db
      .select()
      .from(servers)
      .orderBy(desc(servers.createdAt));

    const serversWithTags = await Promise.all(
      allServers.map(async (server) => {
        const tags = await this.getServerTags(server.id);
        return { ...server, tags };
      })
    );

    return serversWithTags;
  }

  async getServer(id: number): Promise<ServerWithTags | undefined> {
    const [server] = await db.select().from(servers).where(eq(servers.id, id));
    if (!server) return undefined;

    const tags = await this.getServerTags(id);
    return { ...server, tags };
  }

  async getFeaturedServers(): Promise<ServerWithTags[]> {
    const featuredServers = await db
      .select()
      .from(servers)
      .where(eq(servers.isFeatured, true))
      .orderBy(desc(servers.createdAt));

    const serversWithTags = await Promise.all(
      featuredServers.map(async (server) => {
        const tags = await this.getServerTags(server.id);
        return { ...server, tags };
      })
    );

    return serversWithTags;
  }

  private async getServerTags(serverId: number): Promise<ServerTag[]> {
    const result = await db
      .select({ tag: serverTags })
      .from(serverToTags)
      .innerJoin(serverTags, eq(serverToTags.tagId, serverTags.id))
      .where(eq(serverToTags.serverId, serverId));

    return result.map((r) => r.tag);
  }

  async createServer(serverData: InsertServer, tagIds?: number[]): Promise<Server> {
    const [server] = await db.insert(servers).values(serverData).returning();

    if (tagIds && tagIds.length > 0) {
      await db.insert(serverToTags).values(
        tagIds.map((tagId) => ({ serverId: server.id, tagId }))
      );
    }

    return server;
  }

  async updateServer(
    id: number,
    serverData: Partial<InsertServer>,
    tagIds?: number[]
  ): Promise<Server | undefined> {
    const [updated] = await db
      .update(servers)
      .set({ ...serverData, updatedAt: new Date() })
      .where(eq(servers.id, id))
      .returning();

    if (!updated) return undefined;

    if (tagIds !== undefined) {
      await db.delete(serverToTags).where(eq(serverToTags.serverId, id));
      if (tagIds.length > 0) {
        await db.insert(serverToTags).values(
          tagIds.map((tagId) => ({ serverId: id, tagId }))
        );
      }
    }

    return updated;
  }

  async deleteServer(id: number): Promise<boolean> {
    const result = await db.delete(servers).where(eq(servers.id, id)).returning();
    return result.length > 0;
  }

  // Tag operations
  async getTags(): Promise<ServerTag[]> {
    return db.select().from(serverTags).orderBy(serverTags.name);
  }

  async getTag(id: number): Promise<ServerTag | undefined> {
    const [tag] = await db.select().from(serverTags).where(eq(serverTags.id, id));
    return tag;
  }

  async createTag(tagData: InsertServerTag): Promise<ServerTag> {
    const [tag] = await db.insert(serverTags).values(tagData).returning();
    return tag;
  }

  async updateTag(id: number, tagData: Partial<InsertServerTag>): Promise<ServerTag | undefined> {
    const [updated] = await db
      .update(serverTags)
      .set(tagData)
      .where(eq(serverTags.id, id))
      .returning();
    return updated;
  }

  async deleteTag(id: number): Promise<boolean> {
    const result = await db.delete(serverTags).where(eq(serverTags.id, id)).returning();
    return result.length > 0;
  }

  // Favorites operations
  async getFavorites(userId: string): Promise<ServerWithTags[]> {
    const userFavorites = await db
      .select({ server: servers })
      .from(favorites)
      .innerJoin(servers, eq(favorites.serverId, servers.id))
      .where(eq(favorites.userId, userId))
      .orderBy(desc(favorites.createdAt));

    const serversWithTags = await Promise.all(
      userFavorites.map(async ({ server }) => {
        const tags = await this.getServerTags(server.id);
        return { ...server, tags, isFavorited: true };
      })
    );

    return serversWithTags;
  }

  async addFavorite(userId: string, serverId: number): Promise<void> {
    try {
      await db.insert(favorites).values({ userId, serverId });
    } catch (error: any) {
      // Ignore duplicate key errors (PostgreSQL error code 23505)
      if (error.code !== '23505') {
        throw error;
      }
    }
  }

  async removeFavorite(userId: string, serverId: number): Promise<void> {
    await db
      .delete(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.serverId, serverId)));
  }

  async isFavorited(userId: string, serverId: number): Promise<boolean> {
    const [favorite] = await db
      .select()
      .from(favorites)
      .where(and(eq(favorites.userId, userId), eq(favorites.serverId, serverId)));
    return !!favorite;
  }

  // Stats
  async getStats(): Promise<{ servers: number; players: number }> {
    const serverCount = await db.select({ count: sql<number>`count(*)` }).from(servers);
    const playerSum = await db
      .select({ total: sql<number>`coalesce(sum(${servers.currentPlayers}), 0)` })
      .from(servers);

    return {
      servers: Number(serverCount[0]?.count) || 0,
      players: Number(playerSum[0]?.total) || 0,
    };
  }
}

export const storage = new DatabaseStorage();
