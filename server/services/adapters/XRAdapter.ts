import { BaseAdapter } from "./BaseAdapter";
import type { ServiceHealth, ServiceConfig, XRState, ControllerState } from "../types";

export interface XRConfig extends ServiceConfig {
  defaultDevice?: "desktop" | "mobile" | "vr_headset" | "ar_glasses";
  roomScale?: boolean;
  handTrackingEnabled?: boolean;
  eyeTrackingEnabled?: boolean;
}

export interface XRSession {
  id: string;
  userId: string;
  deviceType: XRState["deviceType"];
  startTime: number;
  spatialAnchor: { x: number; y: number; z: number };
}

export interface SpatialAudio {
  sourceId: string;
  position: { x: number; y: number; z: number };
  audioData: Buffer | string;
  volume: number;
  spatialize: boolean;
}

export class XRAdapter extends BaseAdapter {
  private sessions: Map<string, XRSession>;
  private deviceCapabilities: Map<string, string[]>;

  constructor(config: XRConfig) {
    super(config);
    this.sessions = new Map();
    this.deviceCapabilities = new Map([
      ["desktop", ["keyboard", "mouse", "gamepad", "webgl2"]],
      ["mobile", ["touch", "accelerometer", "gyroscope", "webgl2"]],
      ["vr_headset", ["6dof_tracking", "hand_tracking", "controllers", "spatial_audio", "passthrough"]],
      ["ar_glasses", ["6dof_tracking", "hand_tracking", "eye_tracking", "spatial_mapping", "anchors"]],
    ]);
  }

  async initialize(): Promise<void> {
    console.log("[XRAdapter] Initializing XR interface...");
    
    if (!this.config.enabled) {
      this.updateHealth("offline", "XR interface disabled in configuration");
      return;
    }

    this.updateHealth("healthy", "XR interface ready", [
      "webxr",
      "spatial_audio",
      "hand_tracking",
      "room_scale",
      "passthrough",
    ]);
    
    console.log("[XRAdapter] XR interface initialized");
  }

  async shutdown(): Promise<void> {
    const sessionIds = Array.from(this.sessions.keys());
    for (const sessionId of sessionIds) {
      await this.endSession(sessionId);
    }
    this.updateHealth("offline", "XR interface shutdown");
  }

  async getHealth(): Promise<ServiceHealth> {
    return this.health;
  }

  async createSession(userId: string, deviceType: XRState["deviceType"]): Promise<XRSession> {
    const session: XRSession = {
      id: `xr-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      userId,
      deviceType,
      startTime: Date.now(),
      spatialAnchor: { x: 0, y: 0, z: 0 },
    };
    
    this.sessions.set(session.id, session);
    console.log(`[XRAdapter] Created XR session: ${session.id} for device: ${deviceType}`);
    
    return session;
  }

  async endSession(sessionId: string): Promise<void> {
    if (this.sessions.has(sessionId)) {
      this.sessions.delete(sessionId);
      console.log(`[XRAdapter] Ended XR session: ${sessionId}`);
    }
  }

  async getSessionState(sessionId: string): Promise<XRState | null> {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    return {
      deviceType: session.deviceType,
      spatialPosition: { x: 0, y: 1.6, z: 0 },
      spatialRotation: { x: 0, y: 0, z: 0, w: 1 },
      handTracking: session.deviceType === "vr_headset" || session.deviceType === "ar_glasses",
      eyeTracking: session.deviceType === "ar_glasses",
      controllers: this.getMockControllers(session.deviceType),
    };
  }

  async getDeviceCapabilities(deviceType: XRState["deviceType"]): Promise<string[]> {
    return this.deviceCapabilities.get(deviceType) || [];
  }

  async playSpatialAudio(sessionId: string, audio: SpatialAudio): Promise<boolean> {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    console.log(`[XRAdapter] Playing spatial audio at position:`, audio.position);
    return true;
  }

  async setAgentPosition(
    sessionId: string,
    agentId: string,
    position: { x: number; y: number; z: number }
  ): Promise<void> {
    console.log(`[XRAdapter] Setting agent ${agentId} position in session ${sessionId}:`, position);
  }

  async requestHandPose(sessionId: string): Promise<{
    left?: { fingers: number[][] };
    right?: { fingers: number[][] };
  } | null> {
    const session = this.sessions.get(sessionId);
    if (!session || !["vr_headset", "ar_glasses"].includes(session.deviceType)) {
      return null;
    }

    return {
      left: { fingers: this.generateMockFingerPose() },
      right: { fingers: this.generateMockFingerPose() },
    };
  }

  async requestEyeGaze(sessionId: string): Promise<{
    origin: { x: number; y: number; z: number };
    direction: { x: number; y: number; z: number };
  } | null> {
    const session = this.sessions.get(sessionId);
    if (!session || session.deviceType !== "ar_glasses") {
      return null;
    }

    return {
      origin: { x: 0, y: 1.6, z: 0 },
      direction: { x: 0, y: 0, z: -1 },
    };
  }

  private getMockControllers(deviceType: XRState["deviceType"]): ControllerState[] {
    if (deviceType !== "vr_headset") return [];

    return [
      {
        hand: "left",
        position: { x: -0.3, y: 1.0, z: -0.3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        buttons: { trigger: false, grip: false, a: false, b: false, thumbstick: false },
        axes: { thumbstickX: 0, thumbstickY: 0 },
      },
      {
        hand: "right",
        position: { x: 0.3, y: 1.0, z: -0.3 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        buttons: { trigger: false, grip: false, a: false, b: false, thumbstick: false },
        axes: { thumbstickX: 0, thumbstickY: 0 },
      },
    ];
  }

  private generateMockFingerPose(): number[][] {
    return Array(5).fill(null).map(() => 
      Array(4).fill(null).map(() => Math.random() * Math.PI * 0.5)
    );
  }
}

export const createXRAdapter = (config: Partial<XRConfig> = {}): XRAdapter => {
  return new XRAdapter({
    enabled: config.enabled ?? true,
    defaultDevice: config.defaultDevice ?? "desktop",
    roomScale: config.roomScale ?? true,
    handTrackingEnabled: config.handTrackingEnabled ?? true,
    eyeTrackingEnabled: config.eyeTrackingEnabled ?? true,
  });
};
