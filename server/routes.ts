import type { Express } from "express";
import { type Server } from "http";
import { generateAgentResponse } from "./openai";
import { storage } from "./storage";
import { realityEngine, PHYSICS_MODES, ABILITIES } from "./services/RealityEngine";
import { worldService } from "./services/WorldService";
import { presenceService } from "./services/PresenceService";

interface ChatRequest {
  agentId: string;
  message: string;
  history: Array<{ role: "user" | "agent"; content: string }>;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Initialize world and presence services
  await worldService.initialize();
  presenceService.initialize(httpServer);
  
  // ==================== Chat API ====================
  app.post("/api/chat", async (req, res) => {
    try {
      const { agentId, message, history } = req.body as ChatRequest;

      if (!agentId) {
        return res.status(400).json({ 
          error: "Missing agentId",
          response: "No agent selected. Please select an agent to communicate with."
        });
      }
      
      if (!message || typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ 
          error: "Missing or invalid message",
          response: "Please provide a message to send."
        });
      }

      const { response, audioBuffer, toolResults, voiceCloned, audioFormat } = await generateAgentResponse(
        agentId,
        message.trim(),
        Array.isArray(history) ? history : []
      );

      const result: {
        response: string;
        audioUrl?: string;
        voiceCloned?: boolean;
        toolResults?: Array<{
          toolName: string;
          result: string;
          visualization?: string;
        }>;
      } = { response, voiceCloned };

      if (audioBuffer) {
        const mimeType = audioFormat === "wav" ? "audio/wav" : "audio/mp3";
        const audioBase64 = audioBuffer.toString("base64");
        result.audioUrl = `data:${mimeType};base64,${audioBase64}`;
      }

      if (toolResults && toolResults.length > 0) {
        result.toolResults = toolResults;
      }

      return res.json(result);
    } catch (error) {
      console.error("Chat endpoint error:", error);
      return res.status(500).json({ 
        error: "Failed to generate response",
        response: "The connection to the Matrix has been disrupted. Please try again."
      });
    }
  });

  // ==================== Health & System ====================
  app.get("/api/health", async (_req, res) => {
    const hasApiKey = !!process.env.OPENAI_API_KEY;
    
    let ttsStatus = { available: false, voiceSamples: {} };
    try {
      const ttsResponse = await fetch("http://localhost:5001/health");
      if (ttsResponse.ok) {
        const ttsData = await ttsResponse.json();
        ttsStatus = {
          available: ttsData.chatterbox_available,
          voiceSamples: ttsData.voice_samples,
        };
      }
    } catch {
      ttsStatus = { available: false, voiceSamples: {} };
    }
    
    res.json({ 
      status: "ok", 
      timestamp: new Date().toISOString(),
      openai: hasApiKey ? "configured" : "missing",
      voiceCloning: ttsStatus,
      onlineUsers: presenceService.getOnlineUserCount(),
      zonePopulations: Object.fromEntries(presenceService.getZonePopulations()),
    });
  });

  app.get("/api/agents", (_req, res) => {
    const agents = [
      { 
        id: "smith", 
        name: "Agent Smith", 
        description: "A rogue program with morphing abilities",
        tools: ["morph_into_entity", "scan_for_targets", "coordinate_copies", "access_matrix_code"]
      },
      { 
        id: "oracle", 
        name: "The Oracle", 
        description: "A program who can see possible futures",
        tools: ["analyze_probability", "read_choice_paths", "sense_anomaly"]
      },
      { 
        id: "architect", 
        name: "The Architect", 
        description: "The creator of the Matrix with system access",
        tools: ["query_matrix_statistics", "access_previous_iterations", "calculate_equation", "system_diagnostic"]
      },
    ];
    res.json({ agents });
  });

  // ==================== World & Zones ====================
  app.get("/api/zones", async (_req, res) => {
    try {
      const zones = await storage.getPublicZones();
      const populations = presenceService.getZonePopulations();
      
      const zonesWithPopulation = zones.map(zone => ({
        ...zone,
        currentUsers: populations.get(zone.id) || 0,
      }));
      
      res.json({ zones: zonesWithPopulation });
    } catch (error) {
      console.error("Zones endpoint error:", error);
      res.status(500).json({ error: "Failed to fetch zones" });
    }
  });

  app.get("/api/zones/:id", async (req, res) => {
    try {
      const zoneId = parseInt(req.params.id);
      const state = await worldService.getZoneState(zoneId);
      
      if (!state.zone) {
        return res.status(404).json({ error: "Zone not found" });
      }
      
      const users = await worldService.getUsersInZone(zoneId);
      
      res.json({
        ...state,
        users,
      });
    } catch (error) {
      console.error("Zone state endpoint error:", error);
      res.status(500).json({ error: "Failed to fetch zone state" });
    }
  });

  app.post("/api/zones/:id/objects", async (req, res) => {
    try {
      const zoneId = parseInt(req.params.id);
      const objectData = req.body;
      
      const object = await worldService.spawnObject(zoneId, objectData);
      
      // Notify all users in zone
      presenceService.emitToZone(zoneId, 'object_spawned', object);
      
      res.json({ object });
    } catch (error) {
      console.error("Spawn object error:", error);
      res.status(500).json({ error: "Failed to spawn object" });
    }
  });

  // ==================== Physics & Abilities ====================
  app.get("/api/physics/modes", (_req, res) => {
    res.json({ 
      modes: Object.entries(PHYSICS_MODES).map(([id, mode]) => ({
        id,
        name: mode.name,
        description: mode.description,
        rules: mode.rules,
      }))
    });
  });

  app.get("/api/abilities", (_req, res) => {
    const abilities = Object.entries(ABILITIES).map(([id, ability]) => ({
      id,
      name: ability.name,
      description: ability.description,
      category: ability.category,
      requiredMode: ability.requiredMode,
      cooldown: ability.cooldown,
      energyCost: ability.energyCost,
    }));
    
    res.json({ abilities });
  });

  app.get("/api/abilities/:mode", (req, res) => {
    const mode = req.params.mode;
    const available = realityEngine.getAvailableAbilities(mode);
    
    res.json({ 
      mode,
      abilities: available.map(a => ({
        id: a.id,
        name: a.name,
        description: a.description,
        category: a.category,
        cooldown: a.cooldown,
        energyCost: a.energyCost,
      }))
    });
  });

  app.post("/api/abilities/use", (req, res) => {
    try {
      const { userId, abilityId, currentMode, position, target } = req.body;
      
      const result = realityEngine.useAbility(userId, abilityId, {
        currentMode,
        position,
        target,
      });
      
      res.json(result);
    } catch (error) {
      console.error("Ability use error:", error);
      res.status(500).json({ error: "Failed to use ability" });
    }
  });

  // ==================== User Sessions ====================
  app.post("/api/session/start", async (req, res) => {
    try {
      const { userId, zoneId, deviceType } = req.body;
      
      // Get or create default zone
      let targetZoneId = zoneId;
      if (!targetZoneId) {
        const cityZone = await storage.getZoneByName('The City');
        targetZoneId = cityZone?.id || 1;
      }
      
      const session = await storage.createSession(userId, targetZoneId, deviceType || 'desktop');
      const zone = await storage.getZone(targetZoneId);
      const physics = realityEngine.getPhysicsForUser(userId, 'normal');
      
      res.json({
        session,
        zone,
        physics,
        energy: realityEngine.getUserEnergy(userId),
      });
    } catch (error) {
      console.error("Session start error:", error);
      res.status(500).json({ error: "Failed to start session" });
    }
  });

  app.post("/api/session/:id/teleport", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.id);
      const { zoneId, position } = req.body;
      
      const success = await worldService.teleportUser(sessionId, zoneId, position);
      
      if (success) {
        const zone = await storage.getZone(zoneId);
        res.json({ success: true, zone });
      } else {
        res.status(400).json({ error: "Failed to teleport" });
      }
    } catch (error) {
      console.error("Teleport error:", error);
      res.status(500).json({ error: "Failed to teleport" });
    }
  });

  app.post("/api/session/:id/end", async (req, res) => {
    try {
      const sessionId = parseInt(req.params.id);
      await storage.endSession(sessionId);
      res.json({ success: true });
    } catch (error) {
      console.error("Session end error:", error);
      res.status(500).json({ error: "Failed to end session" });
    }
  });

  // ==================== Inventory ====================
  app.get("/api/inventory/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const items = await storage.getUserInventory(userId);
      res.json({ inventory: items });
    } catch (error) {
      console.error("Inventory error:", error);
      res.status(500).json({ error: "Failed to fetch inventory" });
    }
  });

  app.post("/api/inventory/:userId", async (req, res) => {
    try {
      const userId = parseInt(req.params.userId);
      const item = await storage.addToInventory(userId, req.body);
      res.json({ item });
    } catch (error) {
      console.error("Add to inventory error:", error);
      res.status(500).json({ error: "Failed to add item" });
    }
  });

  // ==================== Capabilities (Full System) ====================
  app.get("/api/capabilities", async (_req, res) => {
    try {
      const { getOrchestrator } = await import("./services/MatrixOrchestrator");
      const orchestrator = getOrchestrator();
      
      const systemHealth = await orchestrator.getSystemHealth();
      const capabilities = await orchestrator.getCapabilities();
      
      const response = {
        pillars: {
          metaverse: {
            status: systemHealth.xr?.status || "placeholder",
            features: capabilities.xr.features,
            currentDevice: capabilities.xr.deviceType,
            futureFeatures: ["webxr_vr_headset", "ar_glasses", "room_scale", "hand_tracking", "passthrough"],
          },
          neuralInterface: {
            status: systemHealth.neural?.status || "placeholder",
            features: capabilities.neural.inputTypes.concat(capabilities.neural.outputTypes),
            bandwidth: capabilities.neural.bandwidth,
            futureFeatures: ["real_bci_connection", "neural_feedback", "direct_thought_input"],
            integration: "NeuralLinkAdapter provides mock signal processing - ready for real BCI integration",
          },
          llm: {
            status: systemHealth.llm?.status || "offline",
            provider: "openai",
            models: capabilities.llm.models,
            features: systemHealth.llm?.capabilities || [],
            toolCalling: capabilities.llm.toolCalling,
            streaming: capabilities.llm.streaming,
            agentTools: {
              oracle: ["analyze_probability", "read_choice_paths", "sense_anomaly"],
              smith: ["morph_into_entity", "scan_for_targets", "coordinate_copies", "access_matrix_code"],
              architect: ["query_matrix_statistics", "access_previous_iterations", "calculate_equation", "system_diagnostic"],
            },
          },
          tts: {
            status: systemHealth.voice?.status || "offline",
            features: systemHealth.voice?.capabilities || [],
            voiceCloning: capabilities.voice.cloning,
            languages: capabilities.voice.languages,
            supportedAgents: ["smith", "oracle", "architect"],
            sampleDirectory: "attached_assets/voices/",
          },
        },
        world: {
          zones: (await storage.getAllZones()).length,
          physicsEngines: Object.keys(PHYSICS_MODES),
          abilities: Object.keys(ABILITIES).length,
          onlineUsers: presenceService.getOnlineUserCount(),
        },
        architecture: {
          services: ["MatrixOrchestrator", "NeuralLinkAdapter", "XRAdapter", "VoiceAdapter", "LLMAdapter", "RealityEngine", "WorldService", "PresenceService"],
          patterns: ["adapter_pattern", "event_driven", "modular_services", "websocket_presence"],
          extensibility: "Each adapter can be swapped independently for different providers",
        },
        systemHealth,
      };
      
      res.json(response);
    } catch (error) {
      res.json({
        pillars: {
          metaverse: { status: "active", currentDevice: "desktop" },
          neuralInterface: { status: "placeholder" },
          llm: { status: "active", provider: "openai" },
          tts: { status: "active" },
        },
        world: {
          zones: 0,
          physicsEngines: Object.keys(PHYSICS_MODES),
          abilities: Object.keys(ABILITIES).length,
        },
        architecture: {
          services: ["MatrixOrchestrator", "NeuralLinkAdapter", "XRAdapter", "VoiceAdapter", "LLMAdapter"],
        },
        error: "Orchestrator not initialized",
      });
    }
  });

  return httpServer;
}
