import os
import io
import base64
from pathlib import Path
from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel

app = FastAPI(title="Matrix TTS Service")

VOICE_SAMPLES_DIR = Path("attached_assets/voices")
VOICE_SAMPLES_DIR.mkdir(parents=True, exist_ok=True)

chatterbox_model = None
chatterbox_available = False

AGENT_VOICE_MAPPINGS = {
    "smith": {
        "sample_file": "smith.wav",
        "exaggeration": 0.6,
        "cfg_weight": 0.4,
        "description": "Agent Smith - cold, menacing, deliberate"
    },
    "oracle": {
        "sample_file": "oracle.wav", 
        "exaggeration": 0.5,
        "cfg_weight": 0.5,
        "description": "The Oracle - warm, wise, grandmotherly"
    },
    "architect": {
        "sample_file": "architect.wav",
        "exaggeration": 0.3,
        "cfg_weight": 0.6,
        "description": "The Architect - formal, technical, superior"
    }
}

class TTSRequest(BaseModel):
    text: str
    agent_id: str
    exaggeration: Optional[float] = None
    cfg_weight: Optional[float] = None

class TTSResponse(BaseModel):
    audio_base64: str
    format: str = "wav"
    voice_cloned: bool = False
    message: Optional[str] = None

def init_chatterbox():
    global chatterbox_model, chatterbox_available
    try:
        from chatterbox.tts import ChatterboxTTS  # type: ignore
        print("Loading Chatterbox TTS model...")
        device = "cuda" if os.environ.get("CUDA_VISIBLE_DEVICES") else "cpu"
        chatterbox_model = ChatterboxTTS.from_pretrained(device=device)
        chatterbox_available = True
        print(f"Chatterbox TTS loaded successfully on {device}")
    except ImportError:
        print("Chatterbox not installed. Voice cloning will not be available.")
        print("To enable voice cloning, install: pip install git+https://github.com/resemble-ai/chatterbox.git")
        chatterbox_available = False
    except Exception as e:
        print(f"Failed to load Chatterbox: {e}")
        chatterbox_available = False

@app.on_event("startup")
async def startup():
    init_chatterbox()
    print(f"Voice samples directory: {VOICE_SAMPLES_DIR.absolute()}")
    samples = list(VOICE_SAMPLES_DIR.glob("*.wav"))
    if samples:
        print(f"Found voice samples: {[s.name for s in samples]}")
    else:
        print("No voice samples found. Add .wav files for each agent to enable voice cloning.")

@app.get("/health")
async def health():
    return {
        "status": "ok",
        "chatterbox_available": chatterbox_available,
        "voice_samples": {
            agent: (VOICE_SAMPLES_DIR / config["sample_file"]).exists()
            for agent, config in AGENT_VOICE_MAPPINGS.items()
        }
    }

@app.get("/voices")
async def list_voices():
    samples = []
    for agent_id, config in AGENT_VOICE_MAPPINGS.items():
        sample_path = VOICE_SAMPLES_DIR / config["sample_file"]
        samples.append({
            "agent_id": agent_id,
            "sample_file": config["sample_file"],
            "exists": sample_path.exists(),
            "description": config["description"]
        })
    return {"voices": samples, "samples_directory": str(VOICE_SAMPLES_DIR.absolute())}

@app.post("/synthesize", response_model=TTSResponse)
async def synthesize(request: TTSRequest):
    global chatterbox_model, chatterbox_available
    
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty")
    
    agent_config = AGENT_VOICE_MAPPINGS.get(request.agent_id)
    if not agent_config:
        raise HTTPException(status_code=400, detail=f"Unknown agent: {request.agent_id}")
    
    sample_path = VOICE_SAMPLES_DIR / agent_config["sample_file"]
    
    if chatterbox_available and chatterbox_model is not None and sample_path.exists():
        tmp_path = None
        try:
            import torchaudio as ta  # type: ignore
            import tempfile
            
            exaggeration = request.exaggeration or agent_config["exaggeration"]
            cfg_weight = request.cfg_weight or agent_config["cfg_weight"]
            
            wav = chatterbox_model.generate(
                request.text,
                audio_prompt_path=str(sample_path),
                exaggeration=exaggeration,
                cfg_weight=cfg_weight
            )
            
            with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
                tmp_path = tmp.name
            
            ta.save(tmp_path, wav, chatterbox_model.sr)
            
            with open(tmp_path, "rb") as f:
                audio_bytes = f.read()
            
            audio_base64 = base64.b64encode(audio_bytes).decode("utf-8")
            
            return TTSResponse(
                audio_base64=audio_base64,
                format="wav",
                voice_cloned=True,
                message=f"Voice cloned from {agent_config['sample_file']}"
            )
            
        except Exception as e:
            print(f"Chatterbox synthesis failed: {e}")
            return TTSResponse(
                audio_base64="",
                format="wav",
                voice_cloned=False,
                message=f"Voice cloning failed: {str(e)}. Falling back to standard TTS."
            )
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.unlink(tmp_path)
                except Exception:
                    pass
    
    if not chatterbox_available:
        return TTSResponse(
            audio_base64="",
            format="wav",
            voice_cloned=False,
            message="Chatterbox not available. Please install chatterbox-tts for voice cloning."
        )
    
    if not sample_path.exists():
        return TTSResponse(
            audio_base64="",
            format="wav",
            voice_cloned=False,
            message=f"Voice sample not found: {agent_config['sample_file']}. Please add a voice sample to {VOICE_SAMPLES_DIR}"
        )
    
    return TTSResponse(
        audio_base64="",
        format="wav",
        voice_cloned=False,
        message="TTS not available"
    )

@app.post("/upload_voice/{agent_id}")
async def upload_voice_sample(agent_id: str, audio: bytes):
    if agent_id not in AGENT_VOICE_MAPPINGS:
        raise HTTPException(status_code=400, detail=f"Unknown agent: {agent_id}")
    
    sample_path = VOICE_SAMPLES_DIR / AGENT_VOICE_MAPPINGS[agent_id]["sample_file"]
    
    with open(sample_path, "wb") as f:
        f.write(audio)
    
    return {"message": f"Voice sample saved for {agent_id}", "path": str(sample_path)}

if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("TTS_PORT", "5001"))
    uvicorn.run(app, host="0.0.0.0", port=port)
