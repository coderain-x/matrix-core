import { useRef, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface DigitalRainProps {
  count?: number;
}

export function DigitalRain({ count = 200 }: DigitalRainProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  
  const characters = useMemo(() => {
    const chars: { position: THREE.Vector3; speed: number; char: string }[] = [];
    const matrixChars = "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン0123456789";
    
    for (let i = 0; i < count; i++) {
      chars.push({
        position: new THREE.Vector3(
          (Math.random() - 0.5) * 60,
          Math.random() * 30,
          (Math.random() - 0.5) * 60
        ),
        speed: 0.5 + Math.random() * 1.5,
        char: matrixChars[Math.floor(Math.random() * matrixChars.length)],
      });
    }
    return chars;
  }, [count]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  
  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    characters.forEach((char, i) => {
      char.position.y -= char.speed * delta * 3;
      
      if (char.position.y < -5) {
        char.position.y = 25 + Math.random() * 10;
        char.position.x = (Math.random() - 0.5) * 60;
        char.position.z = (Math.random() - 0.5) * 60;
      }
      
      dummy.position.copy(char.position);
      dummy.lookAt(state.camera.position);
      dummy.updateMatrix();
      meshRef.current!.setMatrixAt(i, dummy.matrix);
    });
    
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <planeGeometry args={[0.3, 0.3]} />
      <meshBasicMaterial color="#00ff00" transparent opacity={0.6} side={THREE.DoubleSide} />
    </instancedMesh>
  );
}
