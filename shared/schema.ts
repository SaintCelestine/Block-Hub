import { sql, relations } from "drizzle-orm";
import {
  index,
  pgTable,
  text,
  integer,
  timestamp,
  boolean,
  serial,
  primaryKey,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table
export const sessions = pgTable(
  "sessions",
  {
    sid: text("sid").primaryKey(),
    sess: text("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table
export const users = pgTable("users", {
  id: text("id").primaryKey().$defaultFn(() => {
    // Generate UUID v4
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }),
  email: text("email").unique().notNull(),
  passwordHash: text("password_hash"), // Hashed password (nullable for OAuth users)
  firstName: text("first_name"),
  lastName: text("last_name"),
  profileImageUrl: text("profile_image_url"),
  isAdmin: boolean("is_admin").default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Server categories/tags table
export const serverTags = pgTable("server_tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  color: text("color").default("#22c55e"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Minecraft servers table
export const servers = pgTable("servers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  ipAddress: text("ip_address").notNull(),
  port: integer("port").default(25565),
  description: text("description"),
  version: text("version"),
  maxPlayers: integer("max_players").default(100),
  currentPlayers: integer("current_players").default(0),
  iconUrl: text("icon_url"),
  websiteUrl: text("website_url"),
  discordUrl: text("discord_url"),
  isOnline: boolean("is_online").default(false),
  isFeatured: boolean("is_featured").default(false),
  ownerId: text("owner_id").references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Server to tags junction table (many-to-many)
export const serverToTags = pgTable(
  "server_to_tags",
  {
    serverId: integer("server_id").references(() => servers.id, { onDelete: "cascade" }).notNull(),
    tagId: integer("tag_id").references(() => serverTags.id, { onDelete: "cascade" }).notNull(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.serverId, table.tagId] }),
  })
);

// User favorites table
export const favorites = pgTable(
  "favorites",
  {
    userId: text("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
    serverId: integer("server_id").references(() => servers.id, { onDelete: "cascade" }).notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    pk: primaryKey({ columns: [table.userId, table.serverId] }),
  })
);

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
export const insertFavoriteSchema = createInsertSchema(favorites).omit({ createdAt: true });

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
