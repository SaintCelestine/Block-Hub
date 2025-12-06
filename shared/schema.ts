import { sql, relations } from "drizzle-orm";
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  boolean,
  serial,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  isAdmin: boolean("is_admin").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Server categories/tags table
export const serverTags = pgTable("server_tags", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 50 }).notNull().unique(),
  color: varchar("color", { length: 7 }).default("#22c55e"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Minecraft servers table
export const servers = pgTable("servers", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  ipAddress: varchar("ip_address", { length: 255 }).notNull(),
  port: integer("port").default(25565),
  description: text("description"),
  version: varchar("version", { length: 50 }),
  maxPlayers: integer("max_players").default(100),
  currentPlayers: integer("current_players").default(0),
  iconUrl: varchar("icon_url", { length: 500 }),
  websiteUrl: varchar("website_url", { length: 500 }),
  discordUrl: varchar("discord_url", { length: 500 }),
  isOnline: boolean("is_online").default(true),
  isFeatured: boolean("is_featured").default(false),
  ownerId: varchar("owner_id").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Server to tags junction table (many-to-many)
export const serverToTags = pgTable("server_to_tags", {
  id: serial("id").primaryKey(),
  serverId: integer("server_id").references(() => servers.id, { onDelete: "cascade" }).notNull(),
  tagId: integer("tag_id").references(() => serverTags.id, { onDelete: "cascade" }).notNull(),
});

// User favorites table
export const favorites = pgTable("favorites", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  serverId: integer("server_id").references(() => servers.id, { onDelete: "cascade" }).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  servers: many(servers),
  favorites: many(favorites),
}));

export const serversRelations = relations(servers, ({ one, many }) => ({
  owner: one(users, {
    fields: [servers.ownerId],
    references: [users.id],
  }),
  serverToTags: many(serverToTags),
  favorites: many(favorites),
}));

export const serverTagsRelations = relations(serverTags, ({ many }) => ({
  serverToTags: many(serverToTags),
}));

export const serverToTagsRelations = relations(serverToTags, ({ one }) => ({
  server: one(servers, {
    fields: [serverToTags.serverId],
    references: [servers.id],
  }),
  tag: one(serverTags, {
    fields: [serverToTags.tagId],
    references: [serverTags.id],
  }),
}));

export const favoritesRelations = relations(favorites, ({ one }) => ({
  user: one(users, {
    fields: [favorites.userId],
    references: [users.id],
  }),
  server: one(servers, {
    fields: [favorites.serverId],
    references: [servers.id],
  }),
}));

// Schemas for validation
export const insertUserSchema = createInsertSchema(users).omit({ createdAt: true, updatedAt: true });
export const insertServerSchema = createInsertSchema(servers).omit({ id: true, createdAt: true, updatedAt: true });
export const insertServerTagSchema = createInsertSchema(serverTags).omit({ id: true, createdAt: true });
export const insertFavoriteSchema = createInsertSchema(favorites).omit({ id: true, createdAt: true });

// Types
export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;
export type InsertServer = z.infer<typeof insertServerSchema>;
export type Server = typeof servers.$inferSelect;
export type InsertServerTag = z.infer<typeof insertServerTagSchema>;
export type ServerTag = typeof serverTags.$inferSelect;
export type InsertFavorite = z.infer<typeof insertFavoriteSchema>;
export type Favorite = typeof favorites.$inferSelect;

// Extended types for frontend
export type ServerWithTags = Server & {
  tags: ServerTag[];
  isFavorited?: boolean;
};
