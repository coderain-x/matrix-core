import { 
  users, zones, worldObjects, inventory, abilities, userAbilities, 
  userSessions, avatars, npcs, conversations,
  type User, type InsertUser, type Zone, type WorldObject, 
  type Inventory, type Ability, type UserSession, type Avatar, type NPC, type Conversation
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, updates: Partial<User>): Promise<User | undefined>;
  
  // Avatars
  getAvatar(userId: number): Promise<Avatar | undefined>;
  createAvatar(userId: number, data: Partial<Avatar>): Promise<Avatar>;
  updateAvatar(userId: number, updates: Partial<Avatar>): Promise<Avatar | undefined>;
  
  // Zones
  getZone(id: number): Promise<Zone | undefined>;
  getZoneByName(name: string): Promise<Zone | undefined>;
  getAllZones(): Promise<Zone[]>;
  getPublicZones(): Promise<Zone[]>;
  createZone(data: Partial<Zone>): Promise<Zone>;
  updateZone(id: number, updates: Partial<Zone>): Promise<Zone | undefined>;
  
  // World Objects
  getWorldObject(id: number): Promise<WorldObject | undefined>;
  getObjectsInZone(zoneId: number): Promise<WorldObject[]>;
  createWorldObject(data: Partial<WorldObject>): Promise<WorldObject>;
  updateWorldObject(id: number, updates: Partial<WorldObject>): Promise<WorldObject | undefined>;
  deleteWorldObject(id: number): Promise<boolean>;
  
  // Inventory
  getUserInventory(userId: number): Promise<Inventory[]>;
  addToInventory(userId: number, item: Partial<Inventory>): Promise<Inventory>;
  updateInventoryItem(id: number, updates: Partial<Inventory>): Promise<Inventory | undefined>;
  removeFromInventory(id: number): Promise<boolean>;
  
  // Abilities
  getAbility(id: number): Promise<Ability | undefined>;
  getAllAbilities(): Promise<Ability[]>;
  getUserAbilities(userId: number): Promise<Ability[]>;
  grantAbility(userId: number, abilityId: number): Promise<boolean>;
  
  // Sessions
  createSession(userId: number, zoneId: number, deviceType: string): Promise<UserSession>;
  getSession(id: number): Promise<UserSession | undefined>;
  getUserActiveSession(userId: number): Promise<UserSession | undefined>;
  getSessionsInZone(zoneId: number): Promise<UserSession[]>;
  updateSession(id: number, updates: Partial<UserSession>): Promise<UserSession | undefined>;
  endSession(id: number): Promise<boolean>;
  
  // NPCs
  getNPCsInZone(zoneId: number): Promise<NPC[]>;
  createNPC(data: Partial<NPC>): Promise<NPC>;
  updateNPC(id: number, updates: Partial<NPC>): Promise<NPC | undefined>;
  
  // Conversations
  getConversation(userId: number, agentId: string): Promise<Conversation | undefined>;
  saveConversation(userId: number, agentId: string, messages: unknown[]): Promise<Conversation>;
}

export class DatabaseStorage implements IStorage {
  // Users
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const [user] = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return user;
  }

  // Avatars
  async getAvatar(userId: number): Promise<Avatar | undefined> {
    const [avatar] = await db.select().from(avatars).where(eq(avatars.userId, userId));
    return avatar;
  }

  async createAvatar(userId: number, data: Partial<Avatar>): Promise<Avatar> {
    const [avatar] = await db.insert(avatars).values({ userId, ...data }).returning();
    return avatar;
  }

  async updateAvatar(userId: number, updates: Partial<Avatar>): Promise<Avatar | undefined> {
    const [avatar] = await db.update(avatars).set(updates).where(eq(avatars.userId, userId)).returning();
    return avatar;
  }

  // Zones
  async getZone(id: number): Promise<Zone | undefined> {
    const [zone] = await db.select().from(zones).where(eq(zones.id, id));
    return zone;
  }

  async getZoneByName(name: string): Promise<Zone | undefined> {
    const [zone] = await db.select().from(zones).where(eq(zones.name, name));
    return zone;
  }

  async getAllZones(): Promise<Zone[]> {
    return db.select().from(zones);
  }

  async getPublicZones(): Promise<Zone[]> {
    return db.select().from(zones).where(eq(zones.isPublic, true));
  }

  async createZone(data: Partial<Zone>): Promise<Zone> {
    const [zone] = await db.insert(zones).values(data as Zone).returning();
    return zone;
  }

  async updateZone(id: number, updates: Partial<Zone>): Promise<Zone | undefined> {
    const [zone] = await db.update(zones).set(updates).where(eq(zones.id, id)).returning();
    return zone;
  }

  // World Objects
  async getWorldObject(id: number): Promise<WorldObject | undefined> {
    const [obj] = await db.select().from(worldObjects).where(eq(worldObjects.id, id));
    return obj;
  }

  async getObjectsInZone(zoneId: number): Promise<WorldObject[]> {
    return db.select().from(worldObjects).where(eq(worldObjects.zoneId, zoneId));
  }

  async createWorldObject(data: Partial<WorldObject>): Promise<WorldObject> {
    const [obj] = await db.insert(worldObjects).values(data as WorldObject).returning();
    return obj;
  }

  async updateWorldObject(id: number, updates: Partial<WorldObject>): Promise<WorldObject | undefined> {
    const [obj] = await db.update(worldObjects).set(updates).where(eq(worldObjects.id, id)).returning();
    return obj;
  }

  async deleteWorldObject(id: number): Promise<boolean> {
    const result = await db.delete(worldObjects).where(eq(worldObjects.id, id));
    return true;
  }

  // Inventory
  async getUserInventory(userId: number): Promise<Inventory[]> {
    return db.select().from(inventory).where(eq(inventory.userId, userId));
  }

  async addToInventory(userId: number, item: Partial<Inventory>): Promise<Inventory> {
    const [inv] = await db.insert(inventory).values({ userId, ...item } as Inventory).returning();
    return inv;
  }

  async updateInventoryItem(id: number, updates: Partial<Inventory>): Promise<Inventory | undefined> {
    const [inv] = await db.update(inventory).set(updates).where(eq(inventory.id, id)).returning();
    return inv;
  }

  async removeFromInventory(id: number): Promise<boolean> {
    await db.delete(inventory).where(eq(inventory.id, id));
    return true;
  }

  // Abilities
  async getAbility(id: number): Promise<Ability | undefined> {
    const [ability] = await db.select().from(abilities).where(eq(abilities.id, id));
    return ability;
  }

  async getAllAbilities(): Promise<Ability[]> {
    return db.select().from(abilities);
  }

  async getUserAbilities(userId: number): Promise<Ability[]> {
    const userAbilityList = await db.select()
      .from(userAbilities)
      .where(eq(userAbilities.userId, userId));
    
    const abilityIds = userAbilityList.map(ua => ua.abilityId);
    if (abilityIds.length === 0) return [];
    
    return db.select().from(abilities).where(eq(abilities.id, abilityIds[0]));
  }

  async grantAbility(userId: number, abilityId: number): Promise<boolean> {
    await db.insert(userAbilities).values({ userId, abilityId });
    return true;
  }

  // Sessions
  async createSession(userId: number, zoneId: number, deviceType: string): Promise<UserSession> {
    const [session] = await db.insert(userSessions).values({
      userId,
      zoneId,
      deviceType,
      status: 'active',
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
    }).returning();
    return session;
  }

  async getSession(id: number): Promise<UserSession | undefined> {
    const [session] = await db.select().from(userSessions).where(eq(userSessions.id, id));
    return session;
  }

  async getUserActiveSession(userId: number): Promise<UserSession | undefined> {
    const [session] = await db.select()
      .from(userSessions)
      .where(and(eq(userSessions.userId, userId), eq(userSessions.status, 'active')))
      .orderBy(desc(userSessions.connectedAt))
      .limit(1);
    return session;
  }

  async getSessionsInZone(zoneId: number): Promise<UserSession[]> {
    return db.select()
      .from(userSessions)
      .where(and(eq(userSessions.zoneId, zoneId), eq(userSessions.status, 'active')));
  }

  async updateSession(id: number, updates: Partial<UserSession>): Promise<UserSession | undefined> {
    const [session] = await db.update(userSessions)
      .set({ ...updates, lastActivityAt: new Date() })
      .where(eq(userSessions.id, id))
      .returning();
    return session;
  }

  async endSession(id: number): Promise<boolean> {
    await db.update(userSessions)
      .set({ status: 'jacked_out' })
      .where(eq(userSessions.id, id));
    return true;
  }

  // NPCs
  async getNPCsInZone(zoneId: number): Promise<NPC[]> {
    return db.select().from(npcs).where(eq(npcs.zoneId, zoneId));
  }

  async createNPC(data: Partial<NPC>): Promise<NPC> {
    const [npc] = await db.insert(npcs).values(data as NPC).returning();
    return npc;
  }

  async updateNPC(id: number, updates: Partial<NPC>): Promise<NPC | undefined> {
    const [npc] = await db.update(npcs).set(updates).where(eq(npcs.id, id)).returning();
    return npc;
  }

  // Conversations
  async getConversation(userId: number, agentId: string): Promise<Conversation | undefined> {
    const [conv] = await db.select()
      .from(conversations)
      .where(and(eq(conversations.userId, userId), eq(conversations.agentId, agentId)))
      .orderBy(desc(conversations.lastMessageAt))
      .limit(1);
    return conv;
  }

  async saveConversation(userId: number, agentId: string, messages: unknown[]): Promise<Conversation> {
    const existing = await this.getConversation(userId, agentId);
    
    if (existing) {
      const [conv] = await db.update(conversations)
        .set({ messages, lastMessageAt: new Date() })
        .where(eq(conversations.id, existing.id))
        .returning();
      return conv;
    } else {
      const [conv] = await db.insert(conversations)
        .values({ userId, agentId, messages })
        .returning();
      return conv;
    }
  }
}

// For backward compatibility during transition
export class MemStorage implements IStorage {
  private usersMap: Map<number, User>;
  private avatarsMap: Map<number, Avatar>;
  private zonesMap: Map<number, Zone>;
  private objectsMap: Map<number, WorldObject>;
  private inventoryMap: Map<number, Inventory>;
  private abilitiesMap: Map<number, Ability>;
  private sessionsMap: Map<number, UserSession>;
  private npcsMap: Map<number, NPC>;
  private conversationsMap: Map<string, Conversation>;
  private currentId: number;

  constructor() {
    this.usersMap = new Map();
    this.avatarsMap = new Map();
    this.zonesMap = new Map();
    this.objectsMap = new Map();
    this.inventoryMap = new Map();
    this.abilitiesMap = new Map();
    this.sessionsMap = new Map();
    this.npcsMap = new Map();
    this.conversationsMap = new Map();
    this.currentId = 1;
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.usersMap.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.usersMap.values()).find(u => u.username === username);
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { 
      ...insertUser, 
      id, 
      displayName: insertUser.displayName || null,
      avatarType: 'human',
      avatarColor: '#00ff00',
      isAwakened: false,
      createdAt: new Date(),
      lastLoginAt: null
    };
    this.usersMap.set(id, user);
    return user;
  }

  async updateUser(id: number, updates: Partial<User>): Promise<User | undefined> {
    const user = this.usersMap.get(id);
    if (user) {
      const updated = { ...user, ...updates };
      this.usersMap.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async getAvatar(userId: number): Promise<Avatar | undefined> {
    return Array.from(this.avatarsMap.values()).find(a => a.userId === userId);
  }

  async createAvatar(userId: number, data: Partial<Avatar>): Promise<Avatar> {
    const id = this.currentId++;
    const avatar: Avatar = {
      id,
      userId,
      modelType: data.modelType || 'humanoid',
      height: data.height || 1.8,
      primaryColor: data.primaryColor || '#00ff00',
      secondaryColor: data.secondaryColor || '#003300',
      accessories: data.accessories || [],
      abilities: data.abilities || [],
      physicsMode: data.physicsMode || 'normal',
    };
    this.avatarsMap.set(id, avatar);
    return avatar;
  }

  async updateAvatar(userId: number, updates: Partial<Avatar>): Promise<Avatar | undefined> {
    const avatar = await this.getAvatar(userId);
    if (avatar) {
      const updated = { ...avatar, ...updates };
      this.avatarsMap.set(avatar.id, updated);
      return updated;
    }
    return undefined;
  }

  async getZone(id: number): Promise<Zone | undefined> {
    return this.zonesMap.get(id);
  }

  async getZoneByName(name: string): Promise<Zone | undefined> {
    return Array.from(this.zonesMap.values()).find(z => z.name === name);
  }

  async getAllZones(): Promise<Zone[]> {
    return Array.from(this.zonesMap.values());
  }

  async getPublicZones(): Promise<Zone[]> {
    return Array.from(this.zonesMap.values()).filter(z => z.isPublic);
  }

  async createZone(data: Partial<Zone>): Promise<Zone> {
    const id = this.currentId++;
    const zone: Zone = {
      id,
      name: data.name || `Zone ${id}`,
      type: data.type || 'city',
      description: data.description || null,
      isPublic: data.isPublic ?? true,
      ownerId: data.ownerId || null,
      maxUsers: data.maxUsers || 100,
      physicsRules: data.physicsRules || {},
      environment: data.environment || {},
      spawnPoint: data.spawnPoint || { x: 0, y: 0, z: 0 },
      createdAt: new Date(),
    };
    this.zonesMap.set(id, zone);
    return zone;
  }

  async updateZone(id: number, updates: Partial<Zone>): Promise<Zone | undefined> {
    const zone = this.zonesMap.get(id);
    if (zone) {
      const updated = { ...zone, ...updates };
      this.zonesMap.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async getWorldObject(id: number): Promise<WorldObject | undefined> {
    return this.objectsMap.get(id);
  }

  async getObjectsInZone(zoneId: number): Promise<WorldObject[]> {
    return Array.from(this.objectsMap.values()).filter(o => o.zoneId === zoneId);
  }

  async createWorldObject(data: Partial<WorldObject>): Promise<WorldObject> {
    const id = this.currentId++;
    const obj: WorldObject = {
      id,
      zoneId: data.zoneId || 1,
      ownerId: data.ownerId || null,
      objectType: data.objectType || 'item',
      name: data.name || `Object ${id}`,
      modelPath: data.modelPath || null,
      position: data.position || { x: 0, y: 0, z: 0 },
      rotation: data.rotation || { x: 0, y: 0, z: 0 },
      scale: data.scale || { x: 1, y: 1, z: 1 },
      properties: data.properties || {},
      isInteractable: data.isInteractable ?? true,
      isPhysicsEnabled: data.isPhysicsEnabled ?? true,
      createdAt: new Date(),
    };
    this.objectsMap.set(id, obj);
    return obj;
  }

  async updateWorldObject(id: number, updates: Partial<WorldObject>): Promise<WorldObject | undefined> {
    const obj = this.objectsMap.get(id);
    if (obj) {
      const updated = { ...obj, ...updates };
      this.objectsMap.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async deleteWorldObject(id: number): Promise<boolean> {
    return this.objectsMap.delete(id);
  }

  async getUserInventory(userId: number): Promise<Inventory[]> {
    return Array.from(this.inventoryMap.values()).filter(i => i.userId === userId);
  }

  async addToInventory(userId: number, item: Partial<Inventory>): Promise<Inventory> {
    const id = this.currentId++;
    const inv: Inventory = {
      id,
      userId,
      itemType: item.itemType || 'item',
      itemName: item.itemName || `Item ${id}`,
      quantity: item.quantity || 1,
      properties: item.properties || {},
      isEquipped: item.isEquipped ?? false,
      acquiredAt: new Date(),
    };
    this.inventoryMap.set(id, inv);
    return inv;
  }

  async updateInventoryItem(id: number, updates: Partial<Inventory>): Promise<Inventory | undefined> {
    const inv = this.inventoryMap.get(id);
    if (inv) {
      const updated = { ...inv, ...updates };
      this.inventoryMap.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async removeFromInventory(id: number): Promise<boolean> {
    return this.inventoryMap.delete(id);
  }

  async getAbility(id: number): Promise<Ability | undefined> {
    return this.abilitiesMap.get(id);
  }

  async getAllAbilities(): Promise<Ability[]> {
    return Array.from(this.abilitiesMap.values());
  }

  async getUserAbilities(userId: number): Promise<Ability[]> {
    return [];
  }

  async grantAbility(userId: number, abilityId: number): Promise<boolean> {
    return true;
  }

  async createSession(userId: number, zoneId: number, deviceType: string): Promise<UserSession> {
    const id = this.currentId++;
    const session: UserSession = {
      id,
      userId,
      zoneId,
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      status: 'active',
      deviceType,
      connectedAt: new Date(),
      lastActivityAt: new Date(),
    };
    this.sessionsMap.set(id, session);
    return session;
  }

  async getSession(id: number): Promise<UserSession | undefined> {
    return this.sessionsMap.get(id);
  }

  async getUserActiveSession(userId: number): Promise<UserSession | undefined> {
    return Array.from(this.sessionsMap.values()).find(s => s.userId === userId && s.status === 'active');
  }

  async getSessionsInZone(zoneId: number): Promise<UserSession[]> {
    return Array.from(this.sessionsMap.values()).filter(s => s.zoneId === zoneId && s.status === 'active');
  }

  async updateSession(id: number, updates: Partial<UserSession>): Promise<UserSession | undefined> {
    const session = this.sessionsMap.get(id);
    if (session) {
      const updated = { ...session, ...updates, lastActivityAt: new Date() };
      this.sessionsMap.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async endSession(id: number): Promise<boolean> {
    const session = this.sessionsMap.get(id);
    if (session) {
      session.status = 'jacked_out';
      return true;
    }
    return false;
  }

  async getNPCsInZone(zoneId: number): Promise<NPC[]> {
    return Array.from(this.npcsMap.values()).filter(n => n.zoneId === zoneId);
  }

  async createNPC(data: Partial<NPC>): Promise<NPC> {
    const id = this.currentId++;
    const npc: NPC = {
      id,
      zoneId: data.zoneId || 1,
      name: data.name || `NPC ${id}`,
      npcType: data.npcType || 'citizen',
      personality: data.personality || {},
      schedule: data.schedule || {},
      currentPosition: data.currentPosition || { x: 0, y: 0, z: 0 },
      behaviorState: data.behaviorState || 'idle',
      isInteractable: data.isInteractable ?? true,
    };
    this.npcsMap.set(id, npc);
    return npc;
  }

  async updateNPC(id: number, updates: Partial<NPC>): Promise<NPC | undefined> {
    const npc = this.npcsMap.get(id);
    if (npc) {
      const updated = { ...npc, ...updates };
      this.npcsMap.set(id, updated);
      return updated;
    }
    return undefined;
  }

  async getConversation(userId: number, agentId: string): Promise<Conversation | undefined> {
    return this.conversationsMap.get(`${userId}:${agentId}`);
  }

  async saveConversation(userId: number, agentId: string, messages: unknown[]): Promise<Conversation> {
    const key = `${userId}:${agentId}`;
    const existing = this.conversationsMap.get(key);
    
    if (existing) {
      const updated: Conversation = { ...existing, messages, lastMessageAt: new Date() };
      this.conversationsMap.set(key, updated);
      return updated;
    } else {
      const id = this.currentId++;
      const conv: Conversation = {
        id,
        userId,
        agentId,
        messages,
        startedAt: new Date(),
        lastMessageAt: new Date(),
      };
      this.conversationsMap.set(key, conv);
      return conv;
    }
  }
}

// Use database storage when available, otherwise fall back to memory
export const storage = new DatabaseStorage();
