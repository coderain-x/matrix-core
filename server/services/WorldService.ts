/**
 * WorldService - Manages zones, world objects, NPCs, and world state
 */

import { storage } from '../storage';
import { realityEngine, PHYSICS_MODES } from './RealityEngine';
import type { Zone, WorldObject, NPC } from '@shared/schema';

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
}

export interface ZoneEnvironment {
  skybox?: string;
  fogColor?: string;
  fogDensity?: number;
  ambientLight?: string;
  weather?: string;
  timeOfDay?: number;
}

export const DEFAULT_ZONES = [
  {
    name: 'The City',
    type: 'city',
    description: 'The heart of the Matrix - a sprawling metropolis where billions live unaware of their true nature.',
    isPublic: true,
    maxUsers: 500,
    physicsRules: PHYSICS_MODES.normal.rules,
    environment: {
      skybox: 'city_night',
      fogColor: '#0a1a0a',
      fogDensity: 0.02,
      ambientLight: '#1a3a1a',
      weather: 'clear',
      timeOfDay: 22, // Night time for that Matrix feel
    },
    spawnPoint: { x: 0, y: 0, z: 0 },
  },
  {
    name: 'The Construct',
    type: 'construct',
    description: 'An infinite white loading program. We can load anything we need - training programs, weapons, equipment.',
    isPublic: true,
    maxUsers: 50,
    physicsRules: PHYSICS_MODES.construct.rules,
    environment: {
      skybox: 'white_void',
      fogColor: '#ffffff',
      fogDensity: 0.001,
      ambientLight: '#ffffff',
      weather: 'none',
      timeOfDay: 12,
    },
    spawnPoint: { x: 0, y: 0, z: 0 },
  },
  {
    name: 'The Subway',
    type: 'transit',
    description: 'Underground tunnels connecting different parts of the Matrix. Agents patrol here.',
    isPublic: true,
    maxUsers: 100,
    physicsRules: PHYSICS_MODES.normal.rules,
    environment: {
      skybox: 'underground',
      fogColor: '#0a0a0a',
      fogDensity: 0.05,
      ambientLight: '#2a2a1a',
      weather: 'none',
      timeOfDay: 0,
    },
    spawnPoint: { x: 0, y: -10, z: 0 },
  },
  {
    name: 'The Rooftops',
    type: 'city',
    description: 'High above the city streets. A favorite battleground for those who can leap between buildings.',
    isPublic: true,
    maxUsers: 50,
    physicsRules: PHYSICS_MODES.awakened.rules,
    environment: {
      skybox: 'city_night',
      fogColor: '#0a1a0a',
      fogDensity: 0.01,
      ambientLight: '#1a3a1a',
      weather: 'rain',
      timeOfDay: 23,
    },
    spawnPoint: { x: 0, y: 50, z: 0 },
  },
  {
    name: 'The Highway',
    type: 'highway',
    description: 'Endless roads stretching into the distance. High-speed chases and daring escapes.',
    isPublic: true,
    maxUsers: 100,
    physicsRules: PHYSICS_MODES.normal.rules,
    environment: {
      skybox: 'highway',
      fogColor: '#1a1a1a',
      fogDensity: 0.015,
      ambientLight: '#3a3a3a',
      weather: 'overcast',
      timeOfDay: 14,
    },
    spawnPoint: { x: 0, y: 2, z: 0 },
  },
  {
    name: 'The Oracle\'s Kitchen',
    type: 'interior',
    description: 'A warm, homey apartment where the Oracle dispenses cryptic wisdom and fresh-baked cookies.',
    isPublic: true,
    maxUsers: 10,
    physicsRules: PHYSICS_MODES.normal.rules,
    environment: {
      skybox: 'interior',
      fogColor: '#2a2a1a',
      fogDensity: 0.0,
      ambientLight: '#ffcc88',
      weather: 'none',
      timeOfDay: 10,
    },
    spawnPoint: { x: 0, y: 0, z: 5 },
  },
  {
    name: 'Source',
    type: 'core',
    description: 'The machine mainframe. Only The One can reach this place.',
    isPublic: false,
    maxUsers: 1,
    physicsRules: PHYSICS_MODES.unlocked.rules,
    environment: {
      skybox: 'code',
      fogColor: '#003300',
      fogDensity: 0.1,
      ambientLight: '#00ff00',
      weather: 'code_rain',
      timeOfDay: 0,
    },
    spawnPoint: { x: 0, y: 0, z: 0 },
  },
];

export const DEFAULT_NPCS = [
  // City NPCs
  { name: 'Business Man', npcType: 'citizen', personality: { demeanor: 'busy', awareness: 0 } },
  { name: 'Office Worker', npcType: 'citizen', personality: { demeanor: 'tired', awareness: 0 } },
  { name: 'Street Vendor', npcType: 'citizen', personality: { demeanor: 'friendly', awareness: 0 } },
  { name: 'Police Officer', npcType: 'citizen', personality: { demeanor: 'alert', awareness: 0.1 } },
  
  // Special NPCs
  { name: 'Agent Brown', npcType: 'agent', personality: { demeanor: 'hostile', awareness: 1.0, targetPriority: 'redpills' } },
  { name: 'Agent Jones', npcType: 'agent', personality: { demeanor: 'hostile', awareness: 1.0, targetPriority: 'redpills' } },
  { name: 'The Merovingian', npcType: 'exile', personality: { demeanor: 'arrogant', awareness: 0.9 } },
  { name: 'Seraph', npcType: 'program', personality: { demeanor: 'protective', awareness: 0.8 } },
];

export class WorldService {
  private initialized = false;
  
  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    console.log('[WorldService] Initializing world...');
    
    // Create default zones if they don't exist
    for (const zoneData of DEFAULT_ZONES) {
      const existing = await storage.getZoneByName(zoneData.name);
      if (!existing) {
        await storage.createZone(zoneData);
        console.log(`[WorldService] Created zone: ${zoneData.name}`);
      }
    }
    
    // Get the main city zone for NPCs
    const cityZone = await storage.getZoneByName('The City');
    if (cityZone) {
      const existingNPCs = await storage.getNPCsInZone(cityZone.id);
      if (existingNPCs.length === 0) {
        // Spawn default NPCs
        for (const npcData of DEFAULT_NPCS) {
          await storage.createNPC({
            ...npcData,
            zoneId: cityZone.id,
            currentPosition: this.randomPosition(),
            schedule: this.generateNPCSchedule(npcData.npcType),
          });
        }
        console.log(`[WorldService] Spawned ${DEFAULT_NPCS.length} NPCs in The City`);
      }
    }
    
    this.initialized = true;
    console.log('[WorldService] World initialized');
  }
  
  private randomPosition(): { x: number; y: number; z: number } {
    return {
      x: (Math.random() - 0.5) * 100,
      y: 0,
      z: (Math.random() - 0.5) * 100,
    };
  }
  
  private generateNPCSchedule(npcType: string): Record<string, unknown> {
    if (npcType === 'agent') {
      return {
        behavior: 'patrol',
        routes: ['subway', 'city', 'rooftops'],
        alertLevel: 'monitoring',
      };
    }
    
    if (npcType === 'citizen') {
      return {
        behavior: 'daily_routine',
        work: { start: 9, end: 17 },
        home: { start: 18, end: 8 },
      };
    }
    
    return { behavior: 'static' };
  }
  
  async getZoneState(zoneId: number): Promise<{
    zone: Zone | undefined;
    objects: WorldObject[];
    npcs: NPC[];
    physics: unknown;
  }> {
    const zone = await storage.getZone(zoneId);
    if (!zone) {
      return { zone: undefined, objects: [], npcs: [], physics: null };
    }
    
    const objects = await storage.getObjectsInZone(zoneId);
    const npcs = await storage.getNPCsInZone(zoneId);
    const physics = realityEngine.getZonePhysics(zone.type);
    
    return { zone, objects, npcs, physics };
  }
  
  async spawnObject(zoneId: number, objectData: Partial<WorldObject>): Promise<WorldObject> {
    return storage.createWorldObject({
      ...objectData,
      zoneId,
    });
  }
  
  async moveObject(objectId: number, position: { x: number; y: number; z: number }): Promise<WorldObject | undefined> {
    return storage.updateWorldObject(objectId, { position });
  }
  
  async getUsersInZone(zoneId: number): Promise<{ userId: number; position: unknown }[]> {
    const sessions = await storage.getSessionsInZone(zoneId);
    return sessions.map(s => ({
      userId: s.userId,
      position: s.position,
    }));
  }
  
  async teleportUser(sessionId: number, zoneId: number, position?: SpawnPoint): Promise<boolean> {
    const zone = await storage.getZone(zoneId);
    if (!zone) return false;
    
    const spawnPoint = position || (zone.spawnPoint as SpawnPoint);
    await storage.updateSession(sessionId, {
      zoneId,
      position: spawnPoint,
    });
    
    return true;
  }
  
  async createPersonalSpace(userId: number, name: string): Promise<Zone> {
    return storage.createZone({
      name: `${name}'s Space`,
      type: 'personal',
      description: `Personal construct space for ${name}`,
      isPublic: false,
      ownerId: userId,
      maxUsers: 10,
      physicsRules: PHYSICS_MODES.construct.rules,
      environment: {
        skybox: 'white_void',
        fogColor: '#ffffff',
        fogDensity: 0.001,
        ambientLight: '#ffffff',
      },
      spawnPoint: { x: 0, y: 0, z: 0 },
    });
  }
}

export const worldService = new WorldService();
