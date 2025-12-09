import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export function MatrixEnvironment() {
  const particlesRef = useRef<THREE.Points>(null);

  const particleCount = 500;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 80;
    positions[i * 3 + 1] = Math.random() * 30;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 80;

    const intensity = 0.3 + Math.random() * 0.7;
    colors[i * 3] = 0;
    colors[i * 3 + 1] = intensity;
    colors[i * 3 + 2] = 0;
  }

  useFrame((state) => {
    if (particlesRef.current) {
      particlesRef.current.rotation.y = state.clock.elapsedTime * 0.01;
    }
  });

  return (
    <>
      <ambientLight intensity={0.1} color="#003300" />
      <directionalLight
        position={[10, 20, 10]}
        intensity={0.5}
        color="#00ff00"
        castShadow
      />
      <pointLight position={[0, 10, 0]} intensity={0.8} color="#00ff00" distance={50} />
      
      <fog attach="fog" args={["#000000", 10, 60]} />

      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particleCount}
            array={positions}
            itemSize={3}
          />
          <bufferAttribute
            attach="attributes-color"
            count={particleCount}
            array={colors}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.1}
          vertexColors
          transparent
          opacity={0.6}
          sizeAttenuation
        />
      </points>

      {[-30, 30].map((x) =>
        [-30, 0, 30].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 10, z]}>
            <boxGeometry args={[0.5, 20, 0.5]} />
            <meshStandardMaterial
              color="#001100"
              emissive="#00ff00"
              emissiveIntensity={0.2}
            />
          </mesh>
        ))
      )}
    </>
  );
}
