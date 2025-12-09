import { Suspense, useEffect, useState } from "react";
import "@fontsource/inter";
import { MatrixScene } from "./components/matrix/MatrixScene";
import { MatrixHUD } from "./components/matrix/MatrixHUD";
import { ConversationUI } from "./components/matrix/ConversationUI";
import { useMatrix } from "./lib/stores/useMatrix";

function LoadingScreen() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          return 100;
        }
        return prev + Math.random() * 15;
      });
    }, 100);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="fixed inset-0 bg-black flex flex-col items-center justify-center font-mono">
      <div className="text-green-400 text-4xl mb-8 animate-pulse">THE MATRIX</div>
      <div className="text-green-500 text-sm mb-4">Initializing virtual reality...</div>
      <div className="w-64 h-2 bg-green-900/30 rounded-full overflow-hidden">
        <div
          className="h-full bg-green-500 transition-all duration-200"
          style={{ width: `${Math.min(progress, 100)}%` }}
        />
      </div>
      <div className="text-green-500/50 text-xs mt-4">
        {progress < 30
          ? "Loading environment..."
          : progress < 60
          ? "Spawning agents..."
          : progress < 90
          ? "Establishing neural link..."
          : "Ready."}
      </div>
    </div>
  );
}

function App() {
  const [isLoaded, setIsLoaded] = useState(false);
  const { phase } = useMatrix();

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoaded(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const { selectAgent } = useMatrix.getState();
        selectAgent(null);
        document.exitPointerLock();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  if (!isLoaded) {
    return <LoadingScreen />;
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-black">
      <Suspense fallback={<LoadingScreen />}>
        <MatrixScene />
      </Suspense>
      <MatrixHUD />
      <ConversationUI />
    </div>
  );
}

export default App;
