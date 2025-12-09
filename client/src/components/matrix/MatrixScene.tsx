import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { KeyboardControls } from "@react-three/drei";
import { useMatrix } from "@/lib/stores/useMatrix";
import { GridFloor } from "./GridFloor";
import { DigitalRain } from "./DigitalRain";
import { MatrixEnvironment } from "./MatrixEnvironment";
import { MatrixAgent } from "./MatrixAgent";
import { FirstPersonControls, controlsMap } from "./FirstPersonControls";

export function MatrixScene() {
  const { agents } = useMatrix();

  return (
    <KeyboardControls map={controlsMap}>
      <Canvas
        shadows
        camera={{
          position: [0, 2, 10],
          fov: 75,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
        }}
        style={{ background: "#000000" }}
      >
        <color attach="background" args={["#000000"]} />
        
        <Suspense fallback={null}>
          <MatrixEnvironment />
          <GridFloor />
          <DigitalRain count={300} />
          
          {agents.map((agent) => (
            <MatrixAgent key={agent.id} agent={agent} />
          ))}
          
          <FirstPersonControls />
        </Suspense>
      </Canvas>
    </KeyboardControls>
  );
}
