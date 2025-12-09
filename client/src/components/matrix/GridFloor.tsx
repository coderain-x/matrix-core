import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export function GridFloor() {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
    }
  });

  const vertexShader = `
    varying vec2 vUv;
    varying vec3 vPosition;
    
    void main() {
      vUv = uv;
      vPosition = position;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;

  const fragmentShader = `
    uniform float uTime;
    varying vec2 vUv;
    varying vec3 vPosition;
    
    void main() {
      vec2 grid = abs(fract(vPosition.xz * 0.5 - 0.5) - 0.5) / fwidth(vPosition.xz * 0.5);
      float line = min(grid.x, grid.y);
      float gridLine = 1.0 - min(line, 1.0);
      
      float pulse = sin(uTime * 2.0 - length(vPosition.xz) * 0.1) * 0.3 + 0.7;
      
      float dist = length(vPosition.xz);
      float fade = 1.0 - smoothstep(20.0, 40.0, dist);
      
      vec3 color = vec3(0.0, 1.0, 0.0) * gridLine * pulse * fade;
      float alpha = gridLine * fade * 0.8;
      
      gl_FragColor = vec4(color, alpha);
    }
  `;

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.5, 0]}>
      <planeGeometry args={[100, 100, 100, 100]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        uniforms={{
          uTime: { value: 0 },
        }}
      />
    </mesh>
  );
}
