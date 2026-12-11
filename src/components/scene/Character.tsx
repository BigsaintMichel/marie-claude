"use client";

import { MutableRefObject, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MEMORY_STEPS, SPAWN_POSITION, getPathX } from "@/lib/memories";

export interface InputVector {
  x: number;
  y: number;
}

interface CharacterProps {
  unlocked: boolean;
  modalOpen: boolean;
  inputRef: MutableRefObject<InputVector>;
  playerPosRef: MutableRefObject<THREE.Vector3>;
  onNearbyStepChange: (stepId: number | null) => void;
}

export function Character({
  unlocked,
  modalOpen,
  inputRef,
  playerPosRef,
  onNearbyStepChange,
}: CharacterProps) {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  const walkCycleRef = useRef(0);
  const currentYawRef = useRef(Math.PI);
  const lastNearbyRef = useRef<number | null>(null);

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);

    const input = unlocked && !modalOpen ? inputRef.current : { x: 0, y: 0 };
    const mag = Math.hypot(input.x, input.y);
    const speed = 6.2;

    if (mag > 0.05) {
      const clampedMag = Math.min(mag, 1);
      const nx = (input.x / mag) * clampedMag;
      const ny = (input.y / mag) * clampedMag;

      // Move in world XZ (ny > 0 = forward toward -Z)
      const nextX = groupRef.current.position.x + nx * speed * delta;
      const nextZ = groupRef.current.position.z - ny * speed * delta;

      // Soft open-world bounds around the winding path
      const clampedZ = THREE.MathUtils.clamp(nextZ, -97.5, 16.5);
      const pathCenterX = getPathX(clampedZ);
      const clampedX = THREE.MathUtils.clamp(
        nextX,
        pathCenterX - 13.5,
        pathCenterX + 13.5
      );

      groupRef.current.position.set(clampedX, 0, clampedZ);

      // Smoothly rotate character to face walking direction
      const targetYaw = Math.atan2(nx, -ny);
      let diff = targetYaw - currentYawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      currentYawRef.current += diff * Math.min(1, delta * 10);
      groupRef.current.rotation.y = currentYawRef.current;

      // Fluid walking animation
      walkCycleRef.current += delta * 10.5 * clampedMag;
      const swing = Math.sin(walkCycleRef.current) * 0.58 * clampedMag;
      const bob = Math.abs(Math.sin(walkCycleRef.current)) * 0.09 * clampedMag;

      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.75;
      if (rightArmRef.current) rightArmRef.current.rotation.x = swing * 0.75;
      if (bodyRef.current) bodyRef.current.position.y = bob;
    } else {
      // Gentle idle settle & subtle breathing
      const damp = Math.min(1, delta * 10);
      if (leftLegRef.current) {
        leftLegRef.current.rotation.x = THREE.MathUtils.lerp(
          leftLegRef.current.rotation.x,
          0,
          damp
        );
      }
      if (rightLegRef.current) {
        rightLegRef.current.rotation.x = THREE.MathUtils.lerp(
          rightLegRef.current.rotation.x,
          0,
          damp
        );
      }
      if (leftArmRef.current) {
        leftArmRef.current.rotation.x = THREE.MathUtils.lerp(
          leftArmRef.current.rotation.x,
          0,
          damp
        );
      }
      if (rightArmRef.current) {
        rightArmRef.current.rotation.x = THREE.MathUtils.lerp(
          rightArmRef.current.rotation.x,
          0,
          damp
        );
      }
      if (bodyRef.current) {
        bodyRef.current.position.y = THREE.MathUtils.lerp(
          bodyRef.current.position.y,
          Math.sin(performance.now() * 0.0025) * 0.025,
          damp
        );
      }
    }

    // Sync shared ref for camera
    playerPosRef.current.copy(groupRef.current.position);

    // Check proximity to the 6 memory milestones
    let foundStep: number | null = null;
    for (const step of MEMORY_STEPS) {
      const dist = Math.hypot(
        groupRef.current.position.x - step.position[0],
        groupRef.current.position.z - step.position[2]
      );
      const radius = step.isGazebo ? 6.0 : 4.2;
      if (dist <= radius) {
        foundStep = step.id;
        break;
      }
    }

    if (foundStep !== lastNearbyRef.current) {
      lastNearbyRef.current = foundStep;
      onNearbyStepChange(foundStep);
    }
  });

  return (
    <group
      ref={groupRef}
      position={SPAWN_POSITION}
      rotation={[0, Math.PI, 0]}
    >
      {/* Soft Ground Contact Shadow */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.05, 0]}>
        <circleGeometry args={[0.42, 18]} />
        <meshBasicMaterial color="#090512" transparent opacity={0.35} />
      </mesh>

      <group ref={bodyRef}>
        {/* Cute Knit Dress / Coat Torso (soft rose/cream palette) */}
        <mesh position={[0, 0.74, 0]} castShadow>
          <cylinderGeometry args={[0.21, 0.34, 0.64, 14]} />
          <meshStandardMaterial color="#e8a5b8" roughness={0.78} />
        </mesh>

        {/* Cozy Cream Scarf Collar */}
        <mesh position={[0, 1.05, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.2, 0.065, 8, 16]} />
          <meshStandardMaterial color="#fcebd5" roughness={0.85} />
        </mesh>

        {/* Rounded Stylized Head (Animal Crossing / Monument Valley inspired) */}
        <mesh position={[0, 1.38, 0]} castShadow>
          <sphereGeometry args={[0.31, 18, 18]} />
          <meshStandardMaterial color="#7d4f38" roughness={0.72} />
        </mesh>

        {/* Hair Crown + Cute Top Bun */}
        <mesh position={[0, 1.46, -0.04]} castShadow>
          <sphereGeometry args={[0.32, 16, 16]} />
          <meshStandardMaterial color="#1d141c" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.72, -0.1]} castShadow>
          <sphereGeometry args={[0.16, 14, 14]} />
          <meshStandardMaterial color="#1d141c" roughness={0.85} />
        </mesh>
        {/* Golden Hair Ribbon */}
        <mesh position={[0, 1.62, -0.08]} rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[0.14, 0.025, 8, 16]} />
          <meshStandardMaterial
            color="#f8c97e"
            emissive="#f59e0b"
            emissiveIntensity={0.4}
          />
        </mesh>

        {/* Expressive Eyes (facing +Z in local space, rotated PI at spawn to face -Z) */}
        <mesh position={[-0.1, 1.38, 0.27]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#160f1a" roughness={0.2} />
        </mesh>
        <mesh position={[0.1, 1.38, 0.27]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshStandardMaterial color="#160f1a" roughness={0.2} />
        </mesh>

        {/* Rosy Cheeks */}
        <mesh position={[-0.17, 1.32, 0.25]}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color="#f472b6" roughness={0.9} transparent opacity={0.55} />
        </mesh>
        <mesh position={[0.17, 1.32, 0.25]}>
          <sphereGeometry args={[0.042, 8, 8]} />
          <meshStandardMaterial color="#f472b6" roughness={0.9} transparent opacity={0.55} />
        </mesh>

        {/* Arms */}
        <mesh ref={leftArmRef} position={[-0.29, 0.82, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.26, 6, 8]} />
          <meshStandardMaterial color="#e8a5b8" roughness={0.8} />
        </mesh>
        <mesh ref={rightArmRef} position={[0.29, 0.82, 0]} castShadow>
          <capsuleGeometry args={[0.065, 0.26, 6, 8]} />
          <meshStandardMaterial color="#e8a5b8" roughness={0.8} />
        </mesh>

        {/* Legs */}
        <mesh ref={leftLegRef} position={[-0.11, 0.25, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.26, 6, 8]} />
          <meshStandardMaterial color="#3b2638" roughness={0.85} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.11, 0.25, 0]} castShadow>
          <capsuleGeometry args={[0.07, 0.26, 6, 8]} />
          <meshStandardMaterial color="#3b2638" roughness={0.85} />
        </mesh>
      </group>

      {/* Soft warm personal glow around the character */}
      <pointLight
        position={[0, 1.6, 0.4]}
        color="#ffd7a8"
        intensity={2.4}
        distance={7.5}
        decay={2}
      />
    </group>
  );
}
