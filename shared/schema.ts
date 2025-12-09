import { pgTable, text, serial, integer, boolean, timestamp, jsonb, real, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Users - Identity in the Matrix
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name"),
  avatarType: text("avatar_type").default("human"),
  avatarColor: text("avatar_color").default("#00ff00"),
  isAwakened: boolean("is_awakened").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  lastLoginAt: timestamp("last_login_at"),
});

// Avatar customization and state
export const avatars = pgTable("avatars", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  modelType: text("model_type").default("humanoid"),
  height: real("height").default(1.8),
  primaryColor: text("primary_color").default("#00ff00"),
  secondaryColor: text("secondary_color").default("#003300"),
  accessories: jsonb("accessories").default([]),
  abilities: jsonb("abilities").default([]),
  physicsMode: text("physics_mode").default("normal"),
});

// World Zones - Different areas of the Matrix
export const zones = pgTable("zones", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  type: text("type").notNull(), // city, construct, personal, training, highway
  description: text("description"),
  isPublic: boolean("is_public").default(true),
  ownerId: integer("owner_id").references(() => users.id),
  maxUsers: integer("max_users").default(100),
  physicsRules: jsonb("physics_rules").default({}),
  environment: jsonb("environment").default({}),
  spawnPoint: jsonb("spawn_point").default({ x: 0, y: 0, z: 0 }),
  createdAt: timestamp("created_at").defaultNow(),
});

// World Objects - Persistent items in the world
export const worldObjects = pgTable("world_objects", {
  id: serial("id").primaryKey(),
  zoneId: integer("zone_id").references(() => zones.id).notNull(),
  ownerId: integer("owner_id").references(() => users.id),
  objectType: text("object_type").notNull(), // building, vehicle, furniture, weapon, item
  name: text("name").notNull(),
  modelPath: text("model_path"),
  position: jsonb("position").default({ x: 0, y: 0, z: 0 }),
  rotation: jsonb("rotation").default({ x: 0, y: 0, z: 0 }),
  scale: jsonb("scale").default({ x: 1, y: 1, z: 1 }),
  properties: jsonb("properties").default({}),
  isInteractable: boolean("is_interactable").default(true),
  isPhysicsEnabled: boolean("is_physics_enabled").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// User Inventory - Items owned by users
export const inventory = pgTable("inventory", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  itemType: text("item_type").notNull(),
  itemName: text("item_name").notNull(),
  quantity: integer("quantity").default(1),
  properties: jsonb("properties").default({}),
  isEquipped: boolean("is_equipped").default(false),
  acquiredAt: timestamp("acquired_at").defaultNow(),
});

// Abilities - Special powers users can unlock
export const abilities = pgTable("abilities", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description"),
  category: text("category").notNull(), // movement, combat, perception, manipulation
  requiredAwakening: boolean("required_awakening").default(false),
  cooldownSeconds: integer("cooldown_seconds").default(0),
  energyCost: integer("energy_cost").default(0),
  effects: jsonb("effects").default({}),
});

// User Abilities - Junction table for unlocked abilities
export const userAbilities = pgTable("user_abilities", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  abilityId: integer("ability_id").references(() => abilities.id).notNull(),
  unlockedAt: timestamp("unlocked_at").defaultNow(),
  masteryLevel: integer("mastery_level").default(1),
});

// User Sessions - Track active presence in the Matrix
export const userSessions = pgTable("user_sessions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  zoneId: integer("zone_id").references(() => zones.id),
  position: jsonb("position").default({ x: 0, y: 0, z: 0 }),
  rotation: jsonb("rotation").default({ x: 0, y: 0, z: 0 }),
  status: text("status").default("active"), // active, idle, away, jacked_out
  deviceType: text("device_type").default("desktop"),
  connectedAt: timestamp("connected_at").defaultNow(),
  lastActivityAt: timestamp("last_activity_at").defaultNow(),
});

// Conversations - Store chat history with AI agents
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  agentId: text("agent_id").notNull(),
  messages: jsonb("messages").default([]),
  startedAt: timestamp("started_at").defaultNow(),
  lastMessageAt: timestamp("last_message_at").defaultNow(),
});

// NPCs - Non-player characters populating the world
export const npcs = pgTable("npcs", {
  id: serial("id").primaryKey(),
  zoneId: integer("zone_id").references(() => zones.id).notNull(),
  name: text("name").notNull(),
  npcType: text("npc_type").notNull(), // citizen, agent, program, exile
  personality: jsonb("personality").default({}),
  schedule: jsonb("schedule").default({}),
  currentPosition: jsonb("current_position").default({ x: 0, y: 0, z: 0 }),
  behaviorState: text("behavior_state").default("idle"),
  isInteractable: boolean("is_interactable").default(true),
});

// Relations
export const usersRelations = relations(users, ({ one, many }) => ({
  avatar: one(avatars, { fields: [users.id], references: [avatars.userId] }),
  inventory: many(inventory),
  abilities: many(userAbilities),
  sessions: many(userSessions),
  conversations: many(conversations),
  ownedZones: many(zones),
  ownedObjects: many(worldObjects),
}));

export const zonesRelations = relations(zones, ({ one, many }) => ({
  owner: one(users, { fields: [zones.ownerId], references: [users.id] }),
  objects: many(worldObjects),
  npcs: many(npcs),
  sessions: many(userSessions),
}));

export const worldObjectsRelations = relations(worldObjects, ({ one }) => ({
  zone: one(zones, { fields: [worldObjects.zoneId], references: [zones.id] }),
  owner: one(users, { fields: [worldObjects.ownerId], references: [users.id] }),
}));

// Insert schemas
export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  displayName: true,
});

export const insertZoneSchema = createInsertSchema(zones).omit({
  id: true,
  createdAt: true,
});

export const insertWorldObjectSchema = createInsertSchema(worldObjects).omit({
  id: true,
  createdAt: true,
});

export const insertInventorySchema = createInsertSchema(inventory).omit({
  id: true,
  acquiredAt: true,
});

export const insertAbilitySchema = createInsertSchema(abilities).omit({
  id: true,
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Zone = typeof zones.$inferSelect;
export type WorldObject = typeof worldObjects.$inferSelect;
export type Inventory = typeof inventory.$inferSelect;
export type Ability = typeof abilities.$inferSelect;
export type UserSession = typeof userSessions.$inferSelect;
export type Avatar = typeof avatars.$inferSelect;
export type NPC = typeof npcs.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
