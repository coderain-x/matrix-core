import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Text, Billboard } from "@react-three/drei";
import * as THREE from "three";
import { Agent, useMatrix } from "@/lib/stores/useMatrix";

interface MatrixAgentProps {
  agent: Agent;
}

export function MatrixAgent({ agent }: MatrixAgentProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const { selectAgent, selectedAgent, isSpeaking } = useMatrix();
  
  const isSelected = selectedAgent?.id === agent.id;
  
  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 2 + agent.position[0]) * 0.1;
    }
    if (glowRef.current) {
      const scale = 1 + Math.sin(state.clock.elapsedTime * 3) * 0.1;
      glowRef.current.scale.setScalar(scale);
    }
  });

  const handleClick = () => {
    if (!isSelected) {
      selectAgent(agent);
    }
  };

  return (
    <group position={agent.position}>
      <mesh
        ref={glowRef}
        position={[0, 1, 0]}
      >
        <sphereGeometry args={[1.2, 16, 16]} />
        <meshBasicMaterial
          color={agent.color}
          transparent
          opacity={hovered || isSelected ? 0.3 : 0.1}
        />
      </mesh>

      <mesh
        ref={meshRef}
        position={[0, 1, 0]}
        onClick={handleClick}
        onPointerOver={() => {
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "default";
        }}
      >
        <capsuleGeometry args={[0.4, 1.2, 8, 16]} />
        <meshStandardMaterial
          color={isSelected ? "#ffffff" : agent.color}
          emissive={agent.color}
          emissiveIntensity={hovered || isSelected ? 0.8 : 0.3}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>

      <mesh position={[0, 2.3, 0]}>
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshStandardMaterial
          color={isSelected ? "#ffffff" : agent.color}
          emissive={agent.color}
          emissiveIntensity={hovered || isSelected ? 0.8 : 0.3}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>

      {(isSelected && isSpeaking) && (
        <group position={[0, 2.8, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[0, 0.15 * i, 0]}>
              <ringGeometry args={[0.3 + i * 0.15, 0.35 + i * 0.15, 16]} />
              <meshBasicMaterial
                color={agent.color}
                transparent
                opacity={0.5 - i * 0.15}
                side={THREE.DoubleSide}
              />
            </mesh>
          ))}
        </group>
      )}

      <Billboard position={[0, 3.2, 0]}>
        <Text
          fontSize={0.4}
          color={agent.color}
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#000000"
        >
          {agent.name}
        </Text>
      </Billboard>

      {hovered && !isSelected && (
        <Billboard position={[0, 3.7, 0]}>
          <Text
            fontSize={0.2}
            color="#888888"
            anchorX="center"
            anchorY="middle"
          >
            Click to interact
          </Text>
        </Billboard>
      )}
    </group>
  );
}
