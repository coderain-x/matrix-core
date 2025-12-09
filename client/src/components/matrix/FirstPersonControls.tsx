import { useRef, useEffect } from "react";
import { useThree, useFrame } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import * as THREE from "three";
import { useMatrix } from "@/lib/stores/useMatrix";

enum Controls {
  forward = "forward",
  back = "back",
  left = "left",
  right = "right",
}

export function FirstPersonControls() {
  const { camera, gl } = useThree();
  const { phase } = useMatrix();
  
  const moveSpeed = 8;
  const lookSpeed = 0.002;
  
  const euler = useRef(new THREE.Euler(0, 0, 0, "YXZ"));
  const isLocked = useRef(false);

  useEffect(() => {
    const handlePointerLockChange = () => {
      isLocked.current = document.pointerLockElement === gl.domElement;
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!isLocked.current || phase === "conversing") return;

      euler.current.y -= event.movementX * lookSpeed;
      euler.current.x -= event.movementY * lookSpeed;
      euler.current.x = Math.max(-Math.PI / 2, Math.min(Math.PI / 2, euler.current.x));

      camera.quaternion.setFromEuler(euler.current);
    };

    const handleClick = () => {
      if (phase === "exploring" && !isLocked.current) {
        gl.domElement.requestPointerLock();
      }
    };

    document.addEventListener("pointerlockchange", handlePointerLockChange);
    document.addEventListener("mousemove", handleMouseMove);
    gl.domElement.addEventListener("click", handleClick);

    return () => {
      document.removeEventListener("pointerlockchange", handlePointerLockChange);
      document.removeEventListener("mousemove", handleMouseMove);
      gl.domElement.removeEventListener("click", handleClick);
    };
  }, [camera, gl, phase]);

  const [, getControls] = useKeyboardControls<Controls>();

  useFrame((_, delta) => {
    if (phase === "conversing") return;

    const controls = getControls();
    const direction = new THREE.Vector3();

    if (controls.forward) direction.z -= 1;
    if (controls.back) direction.z += 1;
    if (controls.left) direction.x -= 1;
    if (controls.right) direction.x += 1;

    if (direction.length() > 0) {
      direction.normalize();
      direction.applyQuaternion(camera.quaternion);
      direction.y = 0;
      direction.normalize();
      
      camera.position.add(direction.multiplyScalar(moveSpeed * delta));
      
      camera.position.x = Math.max(-40, Math.min(40, camera.position.x));
      camera.position.z = Math.max(-40, Math.min(40, camera.position.z));
    }
  });

  return null;
}

export const controlsMap = [
  { name: Controls.forward, keys: ["KeyW", "ArrowUp"] },
  { name: Controls.back, keys: ["KeyS", "ArrowDown"] },
  { name: Controls.left, keys: ["KeyA", "ArrowLeft"] },
  { name: Controls.right, keys: ["KeyD", "ArrowRight"] },
];
