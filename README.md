# The Matrix: A Complete Virtual World Platform

A persistent virtual world demonstrating the seamless integration of **Metaverse/VR**, **Neural Interfaces**, **Large Language Models**, **Voice Cloning**, and **World Simulation** technologies in a Matrix-themed environment.

## Vision

This project creates a **second world for people to inhabit**—not a game, but a persistent virtual reality where users can:
- **Exist** in a shared 3D space with other users
- **Evolve** through physics modes from bluepill to The One
- **Interact** with AI agents who have specialized capabilities
- **Persist** their identity, inventory, and progress across sessions
- **Experience** reality-bending superpowers

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        CLIENT (React + Three.js)                     │
│  ┌─────────────┐  ┌─────────────┐  ┌────────────────────────────┐   │
│  │ 3D Scene    │  │ Voice Input │  │ Conversation UI            │   │
│  │ (R3F/WebXR) │  │ (Web Speech)│  │ (Chat + Tool Results)      │   │
│  └──────┬──────┘  └──────┬──────┘  └───────────┬────────────────┘   │
└─────────┼────────────────┼─────────────────────┼────────────────────┘
          │                │                     │
          ▼                ▼                     ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      EXPRESS SERVER (Node.js)                        │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                     MatrixOrchestrator                        │   │
│  │          Central coordination layer managing all adapters     │   │
│  └──────────────────────────────────────────────────────────────┘   │
│           │              │              │              │             │
│  ┌────────▼────┐  ┌──────▼─────┐  ┌─────▼──────┐  ┌────▼───────┐   │
│  │ XRAdapter   │  │NeuralLink  │  │ LLMAdapter │  │VoiceAdapter│   │
│  │ VR/AR/      │  │  Adapter   │  │ OpenAI     │  │ TTS +      │   │
│  │ Desktop     │  │ BCI Signal │  │ GPT-4o     │  │ Cloning    │   │
│  └─────────────┘  └────────────┘  └────────────┘  └────────────┘   │
│                                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │                    WORLD SIMULATION LAYER                     │   │
│  │  ┌─────────────┐  ┌─────────────┐  ┌────────────────────┐    │   │
│  │  │WorldService │  │RealityEngine│  │PresenceService     │    │   │
│  │  │Zones/NPCs   │  │Physics/     │  │WebSocket Multi-user│    │   │
│  │  │Objects      │  │Abilities    │  │Real-time sync      │    │   │
│  │  └─────────────┘  └─────────────┘  └────────────────────┘    │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                              │                                       │
│                    ┌─────────▼─────────┐                            │
│                    │   PostgreSQL DB    │                            │
│                    │   (Persistent      │                            │
│                    │    World State)    │                            │
│                    └───────────────────┘                            │
└─────────────────────────────────────────────────────────────────────┘
```

## The Five Technology Pillars

### 1. Metaverse/VR (XRAdapter)

**Current Implementation:**
- React Three Fiber 3D environment
- First-person navigation (WASD + mouse)
- Interactive AI agents in 3D space
- Matrix-themed visual effects (code rain, grid floor, particles)

**Future Integration:**
- WebXR API for VR headsets (Quest, Vive, Index)
- AR glasses support (HoloLens, Magic Leap)
- Room-scale tracking
- Hand gesture recognition

### 2. Neural Interface (NeuralLinkAdapter)

**Current Implementation:**
- Mock signal processing for development
- Intent detection simulation
- Focus and emotional state monitoring
- Thought-to-text placeholder

**Future Integration:**
- Neuralink N1 chip connection
- OpenBCI headset support
- EEG attention monitoring
- Direct thought-to-action mapping

### 3. Large Language Models (LLMAdapter)

**Current Implementation:**
- OpenAI GPT-4o integration
- Function calling for agentic tools
- Personality-specific behaviors
- Multi-turn conversation with tool execution

**Agent Tools:**

| Agent | Tool | Description |
|-------|------|-------------|
| **Oracle** | `analyze_probability` | Calculate future outcome probabilities |
| | `read_choice_paths` | See branching decision consequences |
| | `sense_anomaly` | Detect Matrix glitches and awakenings |
| **Smith** | `morph_into_entity` | Take over other entities |
| | `scan_for_targets` | Find absorption targets |
| | `coordinate_copies` | Control all Smith copies |
| | `access_matrix_code` | Read Matrix source code |
| **Architect** | `query_matrix_statistics` | System metrics |
| | `access_previous_iterations` | Historical Matrix data |
| | `calculate_equation` | Predictive modeling |
| | `system_diagnostic` | Subsystem health checks |

### 4. Voice Cloning (VoiceAdapter)

**Current Implementation:**
- OpenAI TTS as default
- Chatterbox voice cloning integration
- Per-agent voice profiles
- Automatic fallback handling

**Voice Profiles:**
```typescript
const voiceProfiles = {
  smith: { exaggeration: 0.6, cfg_weight: 0.4 },    // Cold, menacing
  oracle: { exaggeration: 0.5, cfg_weight: 0.5 },   // Warm, wise
  architect: { exaggeration: 0.3, cfg_weight: 0.6 } // Formal, technical
};
```

### 5. World Simulation Layer (NEW)

The complete persistent world system with zones, physics, abilities, and multi-user presence.

#### Physics Modes

| Mode | Description | Capabilities |
|------|-------------|--------------|
| **Normal** | Standard physics for bluepills | Regular gravity, limited speed, no powers |
| **Awakened** | Neo learning the truth | Reduced gravity, super jump, bullet time |
| **Unlocked** | The One | Flight, phasing, telekinesis, code vision |
| **Construct** | Training program | Full control, load anything |
| **Agent** | System-level access | Enhanced speed, code vision |

#### Abilities System (12 Powers)

**Movement:**
- Super Jump - Leap incredible heights
- Wall Run - Run on vertical surfaces
- Flight - Soar through the Matrix (unlocked only)
- Phase - Pass through solid objects (unlocked only)

**Combat:**
- Bullet Time - Slow perception of time
- Bullet Stop - Halt projectiles mid-flight (unlocked only)
- Matrix Dodge - Enhanced reflexes to dodge any attack

**Perception:**
- Code Vision - See the underlying Matrix code
- Sense Agents - Detect Agent presence
- Focus - Deep concentration to enhance all abilities

**Manipulation:**
- Telekinesis - Move objects with your mind
- Reality Warp - Reshape the Matrix around you

#### Default Zones

1. **The City** - Main urban hub, normal physics, up to 500 users
2. **The Construct** - White training area, full physics control
3. **The Subway** - Underground tunnels, Agents patrol here
4. **The Rooftops** - Awakened physics for building jumps
5. **The Highway** - High-speed chase environment
6. **The Oracle's Kitchen** - Safe haven for conversations
7. **Source** - Machine mainframe (restricted access)

## Database Schema

### Users & Identity
- `users` - User accounts with awakening status
- `avatars` - Avatar customization, physics mode, abilities
- `user_sessions` - Active presence in the Matrix
- `conversations` - Chat history with AI agents

### World
- `zones` - Different areas of the Matrix with physics rules
- `world_objects` - Persistent items in the world
- `npcs` - Non-player characters populating the world

### Progression
- `abilities` - Special powers catalog
- `user_abilities` - Unlocked abilities per user
- `inventory` - Items owned by users

## API Endpoints

### Chat & Agents
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/chat` | POST | Send message to agent |
| `/api/agents` | GET | List available agents |
| `/api/health` | GET | System status |
| `/api/capabilities` | GET | Full system capabilities |

### World
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/zones` | GET | List all public zones |
| `/api/zones/:id` | GET | Get zone state (objects, NPCs, users) |
| `/api/zones/:id/objects` | POST | Spawn object in zone |

### Physics & Abilities
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/physics/modes` | GET | List physics modes |
| `/api/abilities` | GET | List all abilities |
| `/api/abilities/:mode` | GET | Available abilities for mode |
| `/api/abilities/use` | POST | Use an ability |

### Sessions
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/session/start` | POST | Start a Matrix session |
| `/api/session/:id/teleport` | POST | Teleport to zone |
| `/api/session/:id/end` | POST | End session |

### Inventory
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/inventory/:userId` | GET | Get user's items |
| `/api/inventory/:userId` | POST | Add item to inventory |

## WebSocket Presence

Connect to `/ws/presence` for real-time features:

### Messages (Client to Server)
```json
{ "type": "join", "payload": { "userId": 1, "sessionId": 1, "zoneId": 1 } }
{ "type": "position", "payload": { "position": {x,y,z}, "rotation": {x,y,z} } }
{ "type": "chat", "payload": { "message": "Hello", "channel": "zone" } }
{ "type": "zone_change", "payload": { "zoneId": 2 } }
{ "type": "ability_use", "payload": { "abilityId": "bullet_time" } }
```

### Messages (Server to Client)
```json
{ "type": "zone_state", "payload": { "zoneId": 1, "users": [...] } }
{ "type": "user_joined", "payload": { "userId": 2, "position": {x,y,z} } }
{ "type": "user_left", "payload": { "userId": 2 } }
{ "type": "position", "payload": { "userId": 2, "position": {x,y,z} } }
{ "type": "ability_used", "payload": { "userId": 1, "abilityId": "flight" } }
```

## Directory Structure

```
├── client/
│   └── src/
│       ├── components/
│       │   ├── matrix/           # 3D scene components
│       │   │   ├── MatrixScene.tsx
│       │   │   ├── MatrixAgent.tsx
│       │   │   ├── ConversationUI.tsx
│       │   │   └── FirstPersonControls.tsx
│       │   └── ui/               # UI components
│       └── lib/
│           └── stores/           # Zustand state
│
├── server/
│   ├── services/
│   │   ├── types.ts              # Shared type definitions
│   │   ├── MatrixOrchestrator.ts # Central coordinator
│   │   ├── RealityEngine.ts      # Physics modes & abilities
│   │   ├── WorldService.ts       # Zones, objects, NPCs
│   │   ├── PresenceService.ts    # WebSocket multi-user
│   │   └── adapters/
│   │       ├── BaseAdapter.ts
│   │       ├── NeuralLinkAdapter.ts
│   │       ├── XRAdapter.ts
│   │       ├── VoiceAdapter.ts
│   │       └── LLMAdapter.ts
│   ├── agentTools.ts             # Tool definitions
│   ├── openai.ts                 # LLM integration
│   ├── ttsService.ts             # TTS routing
│   ├── storage.ts                # Database operations
│   ├── db.ts                     # Database connection
│   └── routes.ts                 # API endpoints
│
├── shared/
│   └── schema.ts                 # Drizzle ORM schema
│
├── tts_service/
│   └── main.py                   # Chatterbox TTS server
│
└── attached_assets/
    └── voices/                   # Voice samples for cloning
```

## Future Roadmap

### Phase 1: Enhanced 3D World
- [ ] Actual building models and city layout
- [ ] Vehicle system (cars, motorcycles)
- [ ] Day/night cycle
- [ ] Weather effects

### Phase 2: VR Integration
- [ ] WebXR VR headset support
- [ ] Hand tracking for gestures
- [ ] Spatial audio positioning
- [ ] Room-scale navigation

### Phase 3: Neural Integration
- [ ] OpenBCI headset connection
- [ ] EEG attention detection
- [ ] Thought-to-command mapping
- [ ] Emotional state feedback

### Phase 4: Social Features
- [ ] Friend lists and messaging
- [ ] Group zones and events
- [ ] Trading system
- [ ] Guilds/Crews

### Phase 5: Gameplay Loops
- [ ] Missions and quests
- [ ] Agent encounters
- [ ] PvP combat zones
- [ ] Leaderboards and achievements

## Getting Started

### Prerequisites
- Node.js 18+
- Python 3.10+ (for voice cloning)
- PostgreSQL database
- OpenAI API key

### Installation

```bash
# Install dependencies
npm install

# Push database schema
npm run db:push

# Set environment variable
export OPENAI_API_KEY=your_key_here

# Start the application
npm run dev
```

### Voice Cloning Setup (Optional)

1. Install Chatterbox:
```bash
pip install git+https://github.com/resemble-ai/chatterbox.git
```

2. Add voice samples to `attached_assets/voices/`:
   - `smith.wav` - Agent Smith voice (10+ seconds)
   - `oracle.wav` - The Oracle voice
   - `architect.wav` - The Architect voice

3. Start TTS service:
```bash
python tts_service/main.py
```

## Controls

| Key | Action |
|-----|--------|
| W/Arrow Up | Move forward |
| S/Arrow Down | Move backward |
| A/Arrow Left | Strafe left |
| D/Arrow Right | Strafe right |
| Mouse | Look around |
| Click on agent | Start conversation |
| ESC | Exit conversation / unlock mouse |

## Technology Stack

- **Frontend:** React, Three.js, React Three Fiber, Zustand, Tailwind CSS
- **Backend:** Express.js, TypeScript, Drizzle ORM
- **Database:** PostgreSQL (Neon-backed)
- **Real-time:** WebSocket for multi-user presence
- **AI:** OpenAI GPT-4o with Function Calling
- **Voice:** Web Speech API, Chatterbox TTS, OpenAI TTS
- **3D:** React Three Fiber, Drei

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `OPENAI_API_KEY` | Required for AI conversations |
| `SESSION_SECRET` | Session encryption key |
| `TTS_SERVICE_URL` | Optional, defaults to http://localhost:5001 |

## License

MIT License - Feel free to use this as a foundation for your own convergent technology projects.

---

*"The Matrix is everywhere. It is all around us... It is the world that has been pulled over your eyes to blind you from the truth."* - Morpheus
