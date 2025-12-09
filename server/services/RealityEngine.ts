/**
 * RealityEngine - Controls physics rules and reality bending in the Matrix
 * 
 * Physics Modes:
 * - normal: Standard physics (bluepills experience)
 * - awakened: Can bend rules slightly (Neo learning)
 * - unlocked: Full Matrix control (The One)
 * - construct: Training program physics (anything goes)
 */

export interface PhysicsRules {
  gravity: number;              // m/s^2 (9.81 = Earth normal)
  maxSpeed: number;             // max movement speed
  jumpHeight: number;           // jump multiplier
  canFly: boolean;              // flight enabled
  canPhase: boolean;            // pass through objects
  bulletTime: boolean;          // slow motion ability
  timeScale: number;            // 1.0 = normal time
  friction: number;             // surface friction
  airResistance: number;        // air drag
  objectManipulation: boolean;  // telekinesis
  codeVision: boolean;          // see Matrix code
}

export interface PhysicsMode {
  name: string;
  description: string;
  rules: PhysicsRules;
}

export const PHYSICS_MODES: Record<string, PhysicsMode> = {
  normal: {
    name: 'Normal',
    description: 'Standard Matrix physics as experienced by bluepills',
    rules: {
      gravity: 9.81,
      maxSpeed: 8,
      jumpHeight: 1.0,
      canFly: false,
      canPhase: false,
      bulletTime: false,
      timeScale: 1.0,
      friction: 0.8,
      airResistance: 0.1,
      objectManipulation: false,
      codeVision: false,
    }
  },
  
  awakened: {
    name: 'Awakened',
    description: 'You begin to see the truth - rules can be bent',
    rules: {
      gravity: 7.0,
      maxSpeed: 15,
      jumpHeight: 3.0,
      canFly: false,
      canPhase: false,
      bulletTime: true,
      timeScale: 1.0,
      friction: 0.6,
      airResistance: 0.05,
      objectManipulation: false,
      codeVision: false,
    }
  },
  
  unlocked: {
    name: 'The One',
    description: 'You are The One - there are no rules',
    rules: {
      gravity: 0,
      maxSpeed: 100,
      jumpHeight: 10.0,
      canFly: true,
      canPhase: true,
      bulletTime: true,
      timeScale: 0.1,
      friction: 0.0,
      airResistance: 0.0,
      objectManipulation: true,
      codeVision: true,
    }
  },
  
  construct: {
    name: 'Construct',
    description: 'Training program - load anything you need',
    rules: {
      gravity: 9.81,
      maxSpeed: 20,
      jumpHeight: 2.0,
      canFly: false,
      canPhase: false,
      bulletTime: true,
      timeScale: 1.0,
      friction: 0.7,
      airResistance: 0.05,
      objectManipulation: true,
      codeVision: true,
    }
  },
  
  agent: {
    name: 'Agent Mode',
    description: 'System-level access - enhanced capabilities',
    rules: {
      gravity: 5.0,
      maxSpeed: 30,
      jumpHeight: 5.0,
      canFly: false,
      canPhase: false,
      bulletTime: true,
      timeScale: 1.0,
      friction: 0.5,
      airResistance: 0.02,
      objectManipulation: false,
      codeVision: true,
    }
  }
};

export interface Ability {
  id: string;
  name: string;
  description: string;
  category: 'movement' | 'combat' | 'perception' | 'manipulation';
  requiredMode: string;
  cooldown: number;
  energyCost: number;
  execute: (context: AbilityContext) => AbilityResult;
}

export interface AbilityContext {
  userId: number;
  currentMode: string;
  position: { x: number; y: number; z: number };
  target?: { x: number; y: number; z: number };
  energy: number;
}

export interface AbilityResult {
  success: boolean;
  message: string;
  effects?: Record<string, unknown>;
  energyUsed: number;
}

export const ABILITIES: Record<string, Ability> = {
  // Movement Abilities
  super_jump: {
    id: 'super_jump',
    name: 'Super Jump',
    description: 'Leap incredible heights by bending gravity',
    category: 'movement',
    requiredMode: 'awakened',
    cooldown: 2,
    energyCost: 10,
    execute: (ctx) => ({
      success: ctx.energy >= 10,
      message: ctx.energy >= 10 ? 'You leap into the air' : 'Not enough energy',
      effects: { jumpMultiplier: 5 },
      energyUsed: 10,
    })
  },
  
  wall_run: {
    id: 'wall_run',
    name: 'Wall Run',
    description: 'Defy gravity and run along vertical surfaces',
    category: 'movement',
    requiredMode: 'awakened',
    cooldown: 0,
    energyCost: 5,
    execute: (ctx) => ({
      success: true,
      message: 'Running on the wall',
      effects: { wallRunning: true },
      energyUsed: 5,
    })
  },
  
  flight: {
    id: 'flight',
    name: 'Flight',
    description: 'True freedom - soar through the Matrix',
    category: 'movement',
    requiredMode: 'unlocked',
    cooldown: 0,
    energyCost: 20,
    execute: (ctx) => ({
      success: ctx.currentMode === 'unlocked',
      message: ctx.currentMode === 'unlocked' ? 'You take flight' : 'You have not yet unlocked this ability',
      effects: { flying: true },
      energyUsed: 20,
    })
  },
  
  phase: {
    id: 'phase',
    name: 'Phase',
    description: 'Pass through solid objects',
    category: 'movement',
    requiredMode: 'unlocked',
    cooldown: 5,
    energyCost: 30,
    execute: (ctx) => ({
      success: ctx.currentMode === 'unlocked',
      message: 'Your body becomes intangible',
      effects: { phasing: true, duration: 3 },
      energyUsed: 30,
    })
  },
  
  // Combat Abilities
  bullet_time: {
    id: 'bullet_time',
    name: 'Bullet Time',
    description: 'Slow your perception of time',
    category: 'combat',
    requiredMode: 'awakened',
    cooldown: 10,
    energyCost: 25,
    execute: (ctx) => ({
      success: true,
      message: 'Time slows around you',
      effects: { timeScale: 0.2, duration: 5 },
      energyUsed: 25,
    })
  },
  
  bullet_stop: {
    id: 'bullet_stop',
    name: 'Bullet Stop',
    description: 'Halt projectiles mid-flight',
    category: 'combat',
    requiredMode: 'unlocked',
    cooldown: 15,
    energyCost: 40,
    execute: (ctx) => ({
      success: ctx.currentMode === 'unlocked',
      message: 'Bullets freeze in the air before you',
      effects: { bulletStop: true, radius: 10 },
      energyUsed: 40,
    })
  },
  
  // Perception Abilities
  code_vision: {
    id: 'code_vision',
    name: 'Code Vision',
    description: 'See the underlying Matrix code',
    category: 'perception',
    requiredMode: 'awakened',
    cooldown: 30,
    energyCost: 15,
    execute: (ctx) => ({
      success: true,
      message: 'The code reveals itself to you',
      effects: { codeVision: true, duration: 30 },
      energyUsed: 15,
    })
  },
  
  sense_agents: {
    id: 'sense_agents',
    name: 'Sense Agents',
    description: 'Detect Agent presence in the area',
    category: 'perception',
    requiredMode: 'awakened',
    cooldown: 20,
    energyCost: 10,
    execute: (ctx) => ({
      success: true,
      message: 'You sense the Agents nearby',
      effects: { agentDetection: true, radius: 100 },
      energyUsed: 10,
    })
  },
  
  // Manipulation Abilities
  telekinesis: {
    id: 'telekinesis',
    name: 'Telekinesis',
    description: 'Move objects with your mind',
    category: 'manipulation',
    requiredMode: 'unlocked',
    cooldown: 3,
    energyCost: 20,
    execute: (ctx) => ({
      success: ctx.currentMode === 'unlocked' || ctx.currentMode === 'construct',
      message: 'You reach out with your mind',
      effects: { telekinesis: true, range: 20 },
      energyUsed: 20,
    })
  },
  
  reality_warp: {
    id: 'reality_warp',
    name: 'Reality Warp',
    description: 'Reshape the Matrix around you',
    category: 'manipulation',
    requiredMode: 'unlocked',
    cooldown: 60,
    energyCost: 100,
    execute: (ctx) => ({
      success: ctx.currentMode === 'unlocked' && ctx.energy >= 100,
      message: 'Reality bends to your will',
      effects: { realityWarp: true, radius: 50 },
      energyUsed: 100,
    })
  },
  
  // Additional Combat Ability
  matrix_dodge: {
    id: 'matrix_dodge',
    name: 'Matrix Dodge',
    description: 'Enhanced reflexes allow you to dodge any attack',
    category: 'combat',
    requiredMode: 'awakened',
    cooldown: 5,
    energyCost: 15,
    execute: (ctx) => ({
      success: true,
      message: 'You bend impossibly, dodging the attack',
      effects: { invulnerable: true, duration: 1 },
      energyUsed: 15,
    })
  },
  
  // Additional Perception Ability
  focus: {
    id: 'focus',
    name: 'Focus',
    description: 'Enter deep concentration to enhance all abilities',
    category: 'perception',
    requiredMode: 'awakened',
    cooldown: 45,
    energyCost: 20,
    execute: (ctx) => ({
      success: true,
      message: 'Your mind becomes crystal clear',
      effects: { focus: true, abilityBoost: 1.5, duration: 15 },
      energyUsed: 20,
    })
  }
};

export class RealityEngine {
  private activePhysics: Map<number, PhysicsRules> = new Map();
  private cooldowns: Map<string, number> = new Map();
  private energy: Map<number, number> = new Map();
  
  constructor() {
    // Initialize with default physics
  }
  
  getPhysicsForUser(userId: number, mode: string = 'normal'): PhysicsRules {
    const cached = this.activePhysics.get(userId);
    if (cached) return cached;
    
    const physics = PHYSICS_MODES[mode]?.rules || PHYSICS_MODES.normal.rules;
    this.activePhysics.set(userId, physics);
    return physics;
  }
  
  setPhysicsMode(userId: number, mode: string): PhysicsRules {
    const physics = PHYSICS_MODES[mode]?.rules || PHYSICS_MODES.normal.rules;
    this.activePhysics.set(userId, physics);
    return physics;
  }
  
  getZonePhysics(zoneType: string): PhysicsRules {
    switch (zoneType) {
      case 'construct':
        return PHYSICS_MODES.construct.rules;
      case 'training':
        return PHYSICS_MODES.construct.rules;
      default:
        return PHYSICS_MODES.normal.rules;
    }
  }
  
  getUserEnergy(userId: number): number {
    return this.energy.get(userId) ?? 100;
  }
  
  setUserEnergy(userId: number, amount: number): void {
    this.energy.set(userId, Math.max(0, Math.min(100, amount)));
  }
  
  regenEnergy(userId: number, deltaTime: number): void {
    const current = this.getUserEnergy(userId);
    const regenRate = 5; // Energy per second
    this.setUserEnergy(userId, current + regenRate * deltaTime);
  }
  
  canUseAbility(userId: number, abilityId: string, currentMode: string): { canUse: boolean; reason?: string } {
    const ability = ABILITIES[abilityId];
    if (!ability) {
      return { canUse: false, reason: 'Unknown ability' };
    }
    
    // Check mode requirement
    const modeHierarchy = ['normal', 'awakened', 'unlocked'];
    const requiredIndex = modeHierarchy.indexOf(ability.requiredMode);
    const currentIndex = modeHierarchy.indexOf(currentMode);
    
    if (currentMode !== 'construct' && requiredIndex > currentIndex) {
      return { canUse: false, reason: `Requires ${ability.requiredMode} state` };
    }
    
    // Check cooldown
    const cooldownKey = `${userId}:${abilityId}`;
    const cooldownEnd = this.cooldowns.get(cooldownKey) ?? 0;
    if (Date.now() < cooldownEnd) {
      const remaining = Math.ceil((cooldownEnd - Date.now()) / 1000);
      return { canUse: false, reason: `On cooldown: ${remaining}s remaining` };
    }
    
    // Check energy
    const energy = this.getUserEnergy(userId);
    if (energy < ability.energyCost) {
      return { canUse: false, reason: `Not enough energy (need ${ability.energyCost}, have ${energy})` };
    }
    
    return { canUse: true };
  }
  
  useAbility(userId: number, abilityId: string, context: Partial<AbilityContext>): AbilityResult {
    const ability = ABILITIES[abilityId];
    if (!ability) {
      return { success: false, message: 'Unknown ability', energyUsed: 0 };
    }
    
    const fullContext: AbilityContext = {
      userId,
      currentMode: context.currentMode || 'normal',
      position: context.position || { x: 0, y: 0, z: 0 },
      target: context.target,
      energy: this.getUserEnergy(userId),
    };
    
    const canUse = this.canUseAbility(userId, abilityId, fullContext.currentMode);
    if (!canUse.canUse) {
      return { success: false, message: canUse.reason || 'Cannot use ability', energyUsed: 0 };
    }
    
    const result = ability.execute(fullContext);
    
    if (result.success) {
      // Apply energy cost
      this.setUserEnergy(userId, fullContext.energy - result.energyUsed);
      
      // Set cooldown
      if (ability.cooldown > 0) {
        const cooldownKey = `${userId}:${abilityId}`;
        this.cooldowns.set(cooldownKey, Date.now() + ability.cooldown * 1000);
      }
    }
    
    return result;
  }
  
  getAvailableAbilities(mode: string): Ability[] {
    const modeHierarchy = ['normal', 'awakened', 'unlocked'];
    const currentIndex = modeHierarchy.indexOf(mode);
    
    return Object.values(ABILITIES).filter(ability => {
      if (mode === 'construct') return true;
      const requiredIndex = modeHierarchy.indexOf(ability.requiredMode);
      return requiredIndex <= currentIndex;
    });
  }
  
  getAllPhysicsModes(): PhysicsMode[] {
    return Object.values(PHYSICS_MODES);
  }
  
  getAllAbilities(): Ability[] {
    return Object.values(ABILITIES);
  }
}

export const realityEngine = new RealityEngine();
