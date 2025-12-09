import { useMatrix } from "@/lib/stores/useMatrix";

export function MatrixHUD() {
  const { phase, agents, selectedAgent } = useMatrix();

  if (phase === "conversing") return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-40 font-mono">
      <div className="absolute top-4 left-4 text-green-400 text-sm">
        <h1 className="text-2xl font-bold mb-2 text-green-300">THE MATRIX</h1>
        <p className="text-green-500/70">Virtual Reality - AI Agent World</p>
      </div>

      <div className="absolute top-4 right-4 text-green-400 text-sm text-right">
        <p className="text-green-500/70">Controls:</p>
        <p>WASD - Move</p>
        <p>Mouse - Look</p>
        <p>Click agent - Interact</p>
        <p>ESC - Exit conversation</p>
      </div>

      <div className="absolute bottom-4 left-4 text-green-400 text-sm">
        <p className="text-green-500/70 mb-2">Agents in the Matrix:</p>
        {agents.map((agent) => (
          <div key={agent.id} className="flex items-center gap-2 mb-1">
            <div
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: agent.color }}
            />
            <span>{agent.name}</span>
            {agent.messages.length > 0 && (
              <span className="text-green-500/50 text-xs">
                ({agent.messages.length} messages)
              </span>
            )}
          </div>
        ))}
      </div>

      <div className="absolute bottom-4 right-4 text-green-500/50 text-xs text-right">
        <p>Click anywhere to lock mouse</p>
        <p>Press ESC to unlock</p>
      </div>

      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
        <div className="w-4 h-4 border border-green-400/50 rounded-full flex items-center justify-center">
          <div className="w-1 h-1 bg-green-400 rounded-full" />
        </div>
      </div>

      <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-green-500/30 to-transparent" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-green-500/30 to-transparent" />
      <div className="absolute top-0 bottom-0 left-0 w-px bg-gradient-to-b from-transparent via-green-500/30 to-transparent" />
      <div className="absolute top-0 bottom-0 right-0 w-px bg-gradient-to-b from-transparent via-green-500/30 to-transparent" />
    </div>
  );
}
