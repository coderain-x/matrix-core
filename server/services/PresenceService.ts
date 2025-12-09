/**
 * PresenceService - WebSocket-based real-time presence and sync
 * Handles multi-user awareness, position updates, and world events
 */

import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import { storage } from '../storage';

interface ClientConnection {
  ws: WebSocket;
  userId: number;
  sessionId: number;
  zoneId: number;
  lastPosition: { x: number; y: number; z: number };
  lastRotation: { x: number; y: number; z: number };
  isAlive: boolean;
}

interface PresenceMessage {
  type: string;
  payload: unknown;
  timestamp: number;
}

interface PositionUpdate {
  userId: number;
  position: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number };
}

interface ChatMessage {
  userId: number;
  message: string;
  channel: 'local' | 'zone' | 'global';
}

interface WorldEvent {
  type: string;
  data: unknown;
  zoneId?: number;
}

export class PresenceService {
  private wss: WebSocketServer | null = null;
  private connections: Map<number, ClientConnection> = new Map();
  private zoneSubscriptions: Map<number, Set<number>> = new Map(); // zoneId -> Set<userId>
  private heartbeatInterval: NodeJS.Timeout | null = null;
  
  initialize(server: Server): void {
    this.wss = new WebSocketServer({ 
      server, 
      path: '/ws/presence' 
    });
    
    this.wss.on('connection', (ws, req) => {
      console.log('[PresenceService] New WebSocket connection');
      
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString()) as PresenceMessage;
          this.handleMessage(ws, message);
        } catch (err) {
          console.error('[PresenceService] Failed to parse message:', err);
        }
      });
      
      ws.on('close', () => {
        this.handleDisconnect(ws);
      });
      
      ws.on('pong', () => {
        const connection = this.findConnectionBySocket(ws);
        if (connection) {
          connection.isAlive = true;
        }
      });
    });
    
    // Heartbeat to detect dead connections
    this.heartbeatInterval = setInterval(() => {
      this.connections.forEach((conn, userId) => {
        if (!conn.isAlive) {
          console.log(`[PresenceService] Terminating dead connection for user ${userId}`);
          conn.ws.terminate();
          this.connections.delete(userId);
          this.removeFromZone(userId, conn.zoneId);
          return;
        }
        
        conn.isAlive = false;
        conn.ws.ping();
      });
    }, 30000);
    
    console.log('[PresenceService] WebSocket server initialized on /ws/presence');
  }
  
  private findConnectionBySocket(ws: WebSocket): ClientConnection | undefined {
    for (const conn of Array.from(this.connections.values())) {
      if (conn.ws === ws) return conn;
    }
    return undefined;
  }
  
  private async handleMessage(ws: WebSocket, message: PresenceMessage): Promise<void> {
    switch (message.type) {
      case 'join':
        await this.handleJoin(ws, message.payload as { userId: number; sessionId: number; zoneId: number });
        break;
        
      case 'position':
        await this.handlePositionUpdate(ws, message.payload as PositionUpdate);
        break;
        
      case 'chat':
        await this.handleChat(ws, message.payload as ChatMessage);
        break;
        
      case 'zone_change':
        await this.handleZoneChange(ws, message.payload as { zoneId: number });
        break;
        
      case 'world_event':
        await this.handleWorldEvent(ws, message.payload as WorldEvent);
        break;
        
      case 'ability_use':
        await this.handleAbilityUse(ws, message.payload as { abilityId: string; target?: unknown });
        break;
        
      default:
        console.log(`[PresenceService] Unknown message type: ${message.type}`);
    }
  }
  
  private async handleJoin(ws: WebSocket, payload: { userId: number; sessionId: number; zoneId: number }): Promise<void> {
    const { userId, sessionId, zoneId } = payload;
    
    // Remove any existing connection for this user
    const existing = this.connections.get(userId);
    if (existing) {
      existing.ws.close();
      this.removeFromZone(userId, existing.zoneId);
    }
    
    // Create new connection
    const connection: ClientConnection = {
      ws,
      userId,
      sessionId,
      zoneId,
      lastPosition: { x: 0, y: 0, z: 0 },
      lastRotation: { x: 0, y: 0, z: 0 },
      isAlive: true,
    };
    
    this.connections.set(userId, connection);
    this.addToZone(userId, zoneId);
    
    // Get other users in zone
    const othersInZone = this.getUsersInZone(zoneId).filter(id => id !== userId);
    const otherPositions = await Promise.all(
      othersInZone.map(async (id) => {
        const conn = this.connections.get(id);
        return conn ? {
          userId: id,
          position: conn.lastPosition,
          rotation: conn.lastRotation,
        } : null;
      })
    );
    
    // Send current zone state to new user
    this.sendToUser(userId, {
      type: 'zone_state',
      payload: {
        zoneId,
        users: otherPositions.filter(Boolean),
      },
      timestamp: Date.now(),
    });
    
    // Notify others of new user
    this.broadcastToZone(zoneId, {
      type: 'user_joined',
      payload: { userId, position: connection.lastPosition },
      timestamp: Date.now(),
    }, userId);
    
    console.log(`[PresenceService] User ${userId} joined zone ${zoneId}`);
  }
  
  private async handlePositionUpdate(ws: WebSocket, payload: PositionUpdate): Promise<void> {
    const connection = this.findConnectionBySocket(ws);
    if (!connection) return;
    
    connection.lastPosition = payload.position;
    connection.lastRotation = payload.rotation;
    
    // Update session in database (throttled - only every few seconds)
    await storage.updateSession(connection.sessionId, {
      position: payload.position,
      rotation: payload.rotation,
    });
    
    // Broadcast to others in same zone
    this.broadcastToZone(connection.zoneId, {
      type: 'position',
      payload: {
        userId: connection.userId,
        position: payload.position,
        rotation: payload.rotation,
      },
      timestamp: Date.now(),
    }, connection.userId);
  }
  
  private async handleChat(ws: WebSocket, payload: ChatMessage): Promise<void> {
    const connection = this.findConnectionBySocket(ws);
    if (!connection) return;
    
    const message: PresenceMessage = {
      type: 'chat',
      payload: {
        userId: connection.userId,
        message: payload.message,
        channel: payload.channel,
      },
      timestamp: Date.now(),
    };
    
    switch (payload.channel) {
      case 'local':
        // Send to users within a certain radius (simplified: same zone)
        this.broadcastToZone(connection.zoneId, message);
        break;
        
      case 'zone':
        this.broadcastToZone(connection.zoneId, message);
        break;
        
      case 'global':
        this.broadcastToAll(message);
        break;
    }
  }
  
  private async handleZoneChange(ws: WebSocket, payload: { zoneId: number }): Promise<void> {
    const connection = this.findConnectionBySocket(ws);
    if (!connection) return;
    
    const oldZoneId = connection.zoneId;
    const newZoneId = payload.zoneId;
    
    // Notify old zone
    this.broadcastToZone(oldZoneId, {
      type: 'user_left',
      payload: { userId: connection.userId },
      timestamp: Date.now(),
    }, connection.userId);
    
    // Update connection
    this.removeFromZone(connection.userId, oldZoneId);
    connection.zoneId = newZoneId;
    this.addToZone(connection.userId, newZoneId);
    
    // Update session
    await storage.updateSession(connection.sessionId, { zoneId: newZoneId });
    
    // Get new zone state
    const othersInZone = this.getUsersInZone(newZoneId).filter(id => id !== connection.userId);
    const otherPositions = othersInZone.map(id => {
      const conn = this.connections.get(id);
      return conn ? {
        userId: id,
        position: conn.lastPosition,
        rotation: conn.lastRotation,
      } : null;
    }).filter(Boolean);
    
    // Send new zone state
    this.sendToUser(connection.userId, {
      type: 'zone_state',
      payload: {
        zoneId: newZoneId,
        users: otherPositions,
      },
      timestamp: Date.now(),
    });
    
    // Notify new zone
    this.broadcastToZone(newZoneId, {
      type: 'user_joined',
      payload: { 
        userId: connection.userId,
        position: connection.lastPosition,
      },
      timestamp: Date.now(),
    }, connection.userId);
    
    console.log(`[PresenceService] User ${connection.userId} moved from zone ${oldZoneId} to ${newZoneId}`);
  }
  
  private async handleWorldEvent(ws: WebSocket, payload: WorldEvent): Promise<void> {
    const connection = this.findConnectionBySocket(ws);
    if (!connection) return;
    
    const message: PresenceMessage = {
      type: 'world_event',
      payload: {
        ...payload,
        sourceUserId: connection.userId,
      },
      timestamp: Date.now(),
    };
    
    if (payload.zoneId) {
      this.broadcastToZone(payload.zoneId, message);
    } else {
      this.broadcastToZone(connection.zoneId, message);
    }
  }
  
  private async handleAbilityUse(ws: WebSocket, payload: { abilityId: string; target?: unknown }): Promise<void> {
    const connection = this.findConnectionBySocket(ws);
    if (!connection) return;
    
    // Broadcast ability use to zone for visual effects
    this.broadcastToZone(connection.zoneId, {
      type: 'ability_used',
      payload: {
        userId: connection.userId,
        abilityId: payload.abilityId,
        position: connection.lastPosition,
        target: payload.target,
      },
      timestamp: Date.now(),
    });
  }
  
  private handleDisconnect(ws: WebSocket): void {
    const connection = this.findConnectionBySocket(ws);
    if (!connection) return;
    
    const { userId, zoneId, sessionId } = connection;
    
    // Notify zone
    this.broadcastToZone(zoneId, {
      type: 'user_left',
      payload: { userId },
      timestamp: Date.now(),
    }, userId);
    
    // Clean up
    this.connections.delete(userId);
    this.removeFromZone(userId, zoneId);
    
    // End session
    storage.endSession(sessionId).catch(console.error);
    
    console.log(`[PresenceService] User ${userId} disconnected`);
  }
  
  private addToZone(userId: number, zoneId: number): void {
    if (!this.zoneSubscriptions.has(zoneId)) {
      this.zoneSubscriptions.set(zoneId, new Set());
    }
    this.zoneSubscriptions.get(zoneId)!.add(userId);
  }
  
  private removeFromZone(userId: number, zoneId: number): void {
    const zone = this.zoneSubscriptions.get(zoneId);
    if (zone) {
      zone.delete(userId);
      if (zone.size === 0) {
        this.zoneSubscriptions.delete(zoneId);
      }
    }
  }
  
  private getUsersInZone(zoneId: number): number[] {
    return Array.from(this.zoneSubscriptions.get(zoneId) || []);
  }
  
  private sendToUser(userId: number, message: PresenceMessage): void {
    const connection = this.connections.get(userId);
    if (connection && connection.ws.readyState === WebSocket.OPEN) {
      connection.ws.send(JSON.stringify(message));
    }
  }
  
  private broadcastToZone(zoneId: number, message: PresenceMessage, excludeUserId?: number): void {
    const users = this.getUsersInZone(zoneId);
    const data = JSON.stringify(message);
    
    for (const userId of users) {
      if (userId !== excludeUserId) {
        const connection = this.connections.get(userId);
        if (connection && connection.ws.readyState === WebSocket.OPEN) {
          connection.ws.send(data);
        }
      }
    }
  }
  
  private broadcastToAll(message: PresenceMessage, excludeUserId?: number): void {
    const data = JSON.stringify(message);
    
    for (const [userId, connection] of Array.from(this.connections.entries())) {
      if (userId !== excludeUserId && connection.ws.readyState === WebSocket.OPEN) {
        connection.ws.send(data);
      }
    }
  }
  
  // Public API for other services
  getOnlineUserCount(): number {
    return this.connections.size;
  }
  
  getZonePopulations(): Map<number, number> {
    const populations = new Map<number, number>();
    for (const [zoneId, users] of Array.from(this.zoneSubscriptions.entries())) {
      populations.set(zoneId, users.size);
    }
    return populations;
  }
  
  isUserOnline(userId: number): boolean {
    return this.connections.has(userId);
  }
  
  emitToUser(userId: number, eventType: string, data: unknown): void {
    this.sendToUser(userId, {
      type: eventType,
      payload: data,
      timestamp: Date.now(),
    });
  }
  
  emitToZone(zoneId: number, eventType: string, data: unknown): void {
    this.broadcastToZone(zoneId, {
      type: eventType,
      payload: data,
      timestamp: Date.now(),
    });
  }
  
  shutdown(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }
    
    if (this.wss) {
      this.wss.close();
    }
    
    console.log('[PresenceService] Shut down');
  }
}

export const presenceService = new PresenceService();
