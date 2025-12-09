import { useEffect, useRef, useState } from "react";
import { useMatrix } from "@/lib/stores/useMatrix";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mic, MicOff, X, Volume2, Send, AlertCircle, Zap, Eye, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ToolResult } from "@/lib/stores/useMatrix";

interface SpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface SpeechRecognitionResultList {
  length: number;
  [index: number]: SpeechRecognitionResult;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  [index: number]: SpeechRecognitionAlternative;
}

interface SpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionInterface {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
}

declare global {
  interface Window {
    SpeechRecognition: new () => SpeechRecognitionInterface;
    webkitSpeechRecognition: new () => SpeechRecognitionInterface;
  }
}

export function ConversationUI() {
  const {
    selectedAgent,
    selectAgent,
    isListening,
    isSpeaking,
    isProcessing,
    transcript,
    setIsListening,
    setIsSpeaking,
    setIsProcessing,
    setTranscript,
    addMessage,
    agents,
  } = useMatrix();

  const [textInput, setTextInput] = useState("");
  const [speechSupported, setSpeechSupported] = useState(true);
  const [audioRef, setAudioRef] = useState<HTMLAudioElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInterface | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentAgent = selectedAgent
    ? agents.find((a) => a.id === selectedAgent.id)
    : null;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [currentAgent?.messages]);

  useEffect(() => {
    const hasSpeechRecognition = 
      "webkitSpeechRecognition" in window || "SpeechRecognition" in window;
    
    setSpeechSupported(hasSpeechRecognition);
    
    if (!hasSpeechRecognition) {
      console.warn("Speech recognition not supported in this browser");
      return;
    }

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;
      recognitionRef.current.lang = "en-US";

      recognitionRef.current.onresult = (event: SpeechRecognitionEvent) => {
        let finalTranscript = "";
        let interimTranscript = "";

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcriptText = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            finalTranscript += transcriptText;
          } else {
            interimTranscript += transcriptText;
          }
        }

        setTranscript(interimTranscript || finalTranscript);

        if (finalTranscript) {
          handleSendMessage(finalTranscript);
        }
      };

      recognitionRef.current.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error("Speech recognition error:", event.error);
        setIsListening(false);
        setTranscript("");
      };

      recognitionRef.current.onend = () => {
        const state = useMatrix.getState();
        if (state.isListening && recognitionRef.current) {
          try {
            recognitionRef.current.start();
          } catch (e) {
            console.error("Failed to restart speech recognition:", e);
            setIsListening(false);
          }
        }
      };
    } catch (e) {
      console.error("Failed to initialize speech recognition:", e);
      setSpeechSupported(false);
    }

    return () => {
      try {
        recognitionRef.current?.stop();
      } catch (e) {
        console.error("Error stopping speech recognition:", e);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef) {
        audioRef.pause();
        audioRef.src = "";
      }
    };
  }, [audioRef]);

  const toggleListening = () => {
    if (!speechSupported || !recognitionRef.current) {
      console.warn("Speech recognition not available");
      return;
    }

    if (isListening) {
      try {
        recognitionRef.current.stop();
      } catch (e) {
        console.error("Error stopping recognition:", e);
      }
      setIsListening(false);
      setTranscript("");
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch (e) {
        console.error("Failed to start speech recognition:", e);
        setIsListening(false);
      }
    }
  };

  const handleSendMessage = async (text: string) => {
    if (!selectedAgent || !text.trim() || isProcessing) return;

    const messageText = text.trim();
    setTranscript("");
    setTextInput("");
    setIsListening(false);
    
    try {
      recognitionRef.current?.stop();
    } catch (e) {
      console.error("Error stopping recognition:", e);
    }
    
    addMessage(selectedAgent.id, { role: "user", content: messageText });
    setIsProcessing(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: selectedAgent.id,
          message: messageText,
          history: currentAgent?.messages || [],
        }),
      });

      const data = await response.json();
      setIsProcessing(false);
      
      if (!response.ok) {
        throw new Error(data.error || "Failed to get response");
      }
      
      addMessage(selectedAgent.id, { 
        role: "agent", 
        content: data.response,
        toolResults: data.toolResults,
      });

      if (data.audioUrl) {
        try {
          setIsSpeaking(true);
          const audio = new Audio(data.audioUrl);
          setAudioRef(audio);
          
          audio.onended = () => {
            setIsSpeaking(false);
            setAudioRef(null);
          };
          
          audio.onerror = (e) => {
            console.error("Audio playback error:", e);
            setIsSpeaking(false);
            setAudioRef(null);
          };
          
          await audio.play();
        } catch (audioError) {
          console.error("Failed to play audio:", audioError);
          setIsSpeaking(false);
          setAudioRef(null);
        }
      }
    } catch (error) {
      console.error("Error sending message:", error);
      setIsProcessing(false);
      addMessage(selectedAgent.id, {
        role: "agent",
        content: "I seem to be experiencing... interference. Please try again.",
      });
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (textInput.trim()) {
      handleSendMessage(textInput);
    }
  };

  const handleClose = () => {
    try {
      recognitionRef.current?.stop();
    } catch (e) {
      console.error("Error stopping recognition:", e);
    }
    
    if (audioRef) {
      audioRef.pause();
      audioRef.src = "";
      setAudioRef(null);
    }
    
    setIsListening(false);
    setIsProcessing(false);
    setIsSpeaking(false);
    setTranscript("");
    setTextInput("");
    selectAgent(null);
  };

  if (!selectedAgent) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      <div className="absolute inset-0 bg-black/40 pointer-events-auto" onClick={handleClose} />
      
      <div className="absolute bottom-0 left-0 right-0 p-4 pointer-events-auto">
        <div 
          className="max-w-2xl mx-auto bg-black/90 border border-green-500/50 rounded-lg overflow-hidden backdrop-blur-sm"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between p-3 border-b border-green-500/30">
            <div className="flex items-center gap-3">
              <div
                className="w-3 h-3 rounded-full animate-pulse"
                style={{ backgroundColor: selectedAgent.color }}
              />
              <span className="text-green-400 font-mono font-bold">
                {selectedAgent.name}
              </span>
              {isSpeaking && (
                <Volume2 className="w-4 h-4 text-green-400 animate-pulse" />
              )}
              {isProcessing && (
                <span className="text-green-500/50 text-xs animate-pulse">thinking...</span>
              )}
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="text-green-400 hover:text-green-300 hover:bg-green-900/30"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>

          <div className="h-64 overflow-y-auto p-4 space-y-3 font-mono text-sm">
            {currentAgent?.messages.length === 0 && (
              <p className="text-green-500/50 text-center italic">
                {speechSupported 
                  ? `Speak or type to begin conversation with ${selectedAgent.name}`
                  : `Type to begin conversation with ${selectedAgent.name}`}
              </p>
            )}
            
            {currentAgent?.messages.map((message) => (
              <div key={message.id} className="space-y-2">
                {message.toolResults && message.toolResults.length > 0 && (
                  <div className="mr-8 space-y-2">
                    {message.toolResults.map((tool, idx) => (
                      <div
                        key={idx}
                        className="bg-green-950/50 border border-green-600/30 rounded p-2 text-xs"
                      >
                        <div className="flex items-center gap-2 text-green-500 mb-1">
                          {tool.toolName.includes("probability") || tool.toolName.includes("sense") ? (
                            <Eye className="w-3 h-3" />
                          ) : tool.toolName.includes("morph") || tool.toolName.includes("scan") ? (
                            <Zap className="w-3 h-3" />
                          ) : (
                            <Terminal className="w-3 h-3" />
                          )}
                          <span className="font-bold uppercase">
                            {tool.toolName.replace(/_/g, " ")}
                          </span>
                        </div>
                        {tool.visualization && (
                          <div className="text-green-400/70 italic mb-1">
                            {tool.visualization}
                          </div>
                        )}
                        <pre className="whitespace-pre-wrap text-green-300/80 font-mono text-[10px] leading-tight max-h-32 overflow-y-auto">
                          {tool.result}
                        </pre>
                      </div>
                    ))}
                  </div>
                )}
                <div
                  className={cn(
                    "p-2 rounded",
                    message.role === "user"
                      ? "bg-green-900/30 text-green-300 ml-8"
                      : "bg-black/50 text-green-400 mr-8 border-l-2"
                  )}
                  style={{
                    borderLeftColor:
                      message.role === "agent" ? selectedAgent.color : undefined,
                  }}
                >
                  <span className="text-xs text-green-500/50 block mb-1">
                    {message.role === "user" ? "You" : selectedAgent.name}
                  </span>
                  {message.content}
                </div>
              </div>
            ))}
            
            {transcript && (
              <div className="p-2 rounded bg-green-900/20 text-green-300/70 ml-8 italic">
                <span className="text-xs text-green-500/50 block mb-1">Listening...</span>
                {transcript}
              </div>
            )}
            
            {isProcessing && (
              <div className="p-2 rounded bg-black/50 text-green-400/50 mr-8 animate-pulse">
                <span className="text-xs text-green-500/50 block mb-1">
                  {selectedAgent.name}
                </span>
                <span className="inline-flex gap-1">
                  <span className="animate-bounce" style={{ animationDelay: "0ms" }}>.</span>
                  <span className="animate-bounce" style={{ animationDelay: "150ms" }}>.</span>
                  <span className="animate-bounce" style={{ animationDelay: "300ms" }}>.</span>
                </span>
              </div>
            )}
            
            <div ref={messagesEndRef} />
          </div>

          <div className="p-3 border-t border-green-500/30">
            <form onSubmit={handleTextSubmit} className="flex items-center gap-3">
              {speechSupported ? (
                <Button
                  type="button"
                  onClick={toggleListening}
                  disabled={isProcessing || isSpeaking}
                  className={cn(
                    "rounded-full w-10 h-10 flex-shrink-0 transition-all",
                    isListening
                      ? "bg-red-600 hover:bg-red-700 animate-pulse"
                      : "bg-green-600 hover:bg-green-700"
                  )}
                >
                  {isListening ? (
                    <MicOff className="w-4 h-4" />
                  ) : (
                    <Mic className="w-4 h-4" />
                  )}
                </Button>
              ) : (
                <div className="w-10 h-10 flex-shrink-0 rounded-full bg-gray-600 flex items-center justify-center" title="Voice input not supported in this browser">
                  <AlertCircle className="w-4 h-4 text-gray-400" />
                </div>
              )}
              
              <Input
                ref={inputRef}
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={isListening ? "Listening..." : "Type your message..."}
                disabled={isProcessing || isSpeaking || isListening}
                className="flex-1 bg-black/50 border-green-500/30 text-green-400 placeholder:text-green-500/30 focus:border-green-500 font-mono"
              />
              
              <Button
                type="submit"
                disabled={!textInput.trim() || isProcessing || isSpeaking}
                className="bg-green-600 hover:bg-green-700 rounded-full w-10 h-10 flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </Button>
            </form>
            
            <div className="text-center mt-2">
              <span className="text-green-500/50 text-xs font-mono">
                {!speechSupported
                  ? "Voice input not available - type your message"
                  : isListening
                  ? "Listening... speak now or click mic to stop"
                  : isProcessing
                  ? "Processing your message..."
                  : isSpeaking
                  ? "Agent is speaking..."
                  : "Click mic to speak or type a message"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
