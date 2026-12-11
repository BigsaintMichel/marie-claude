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
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);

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

      const nextX = groupRef.current.position.x + nx * speed * delta;
      const nextZ = groupRef.current.position.z - ny * speed * delta;

      const clampedZ = THREE.MathUtils.clamp(nextZ, -97.5, 16.5);
      const pathCenterX = getPathX(clampedZ);
      const clampedX = THREE.MathUtils.clamp(
        nextX,
        pathCenterX - 11.5,
        pathCenterX + 11.5
      );

      groupRef.current.position.set(clampedX, 0, clampedZ);

      const targetYaw = Math.atan2(nx, -ny);
      let diff = targetYaw - currentYawRef.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      currentYawRef.current += diff * Math.min(1, delta * 10);
      groupRef.current.rotation.y = currentYawRef.current;

      walkCycleRef.current += delta * 10.2 * clampedMag;
      const swing = Math.sin(walkCycleRef.current) * 0.52 * clampedMag;
      const bob = Math.abs(Math.sin(walkCycleRef.current)) * 0.08 * clampedMag;

      if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
      if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.65;
      if (rightArmRef.current)
        rightArmRef.current.rotation.x = -0.35 + swing * 0.25;
      if (bodyRef.current) bodyRef.current.position.y = bob;
    } else {
      const damp = Math.min(1, delta * 9);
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
          -0.25,
          damp
        );
      }
      if (bodyRef.current) {
        bodyRef.current.position.y = THREE.MathUtils.lerp(
          bodyRef.current.position.y,
          Math.sin(performance.now() * 0.0024) * 0.024,
          damp
        );
      }
    }

    playerPosRef.current.copy(groupRef.current.position);

    let foundStep: number | null = null;
    for (const step of MEMORY_STEPS) {
      const dist = Math.hypot(
        groupRef.current.position.x - step.position[0],
        groupRef.current.position.z - step.position[2]
      );
      const radius = step.isGazebo ? 6.2 : 4.3;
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.055, 0]}>
        <circleGeometry args={[0.46, 20]} />
        <meshBasicMaterial color="#07030e" transparent opacity={0.38} />
      </mesh>

      <group ref={bodyRef}>
        {/* Flowing Flared Velvet Evening Dress Skirt */}
        <mesh position={[0, 0.56, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.4, 0.62, 18]} />
          <meshStandardMaterial color="#b85d79" roughness={0.68} />
        </mesh>

        {/* Gold Waist Ribbon */}
        <mesh position={[0, 0.86, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.18, 0.026, 8, 20]} />
          <meshStandardMaterial
            color="#e7c384"
            metalness={0.8}
            roughness={0.24}
          />
        </mesh>

        {/* Bodice & Soft Champagne Shawl */}
        <mesh position={[0, 1.0, 0]} castShadow>
          <cylinderGeometry args={[0.18, 0.17, 0.28, 16]} />
          <meshStandardMaterial color="#c96d88" roughness={0.68} />
        </mesh>
        <mesh position={[0, 1.12, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[0.21, 0.06, 10, 20]} />
          <meshStandardMaterial color="#f8e8d4" roughness={0.8} />
        </mesh>

        {/* Rounded Sculpted Head */}
        <mesh position={[0, 1.42, 0]} castShadow>
          <sphereGeometry args={[0.29, 22, 22]} />
          <meshStandardMaterial color="#7d4f38" roughness={0.68} />
        </mesh>

        {/* Hair + Elegant Bun + Golden Hairpin */}
        <mesh position={[0, 1.49, -0.04]} castShadow>
          <sphereGeometry args={[0.3, 20, 20]} />
          <meshStandardMaterial color="#1a1219" roughness={0.82} />
        </mesh>
        <mesh position={[0, 1.74, -0.1]} castShadow>
          <sphereGeometry args={[0.15, 16, 16]} />
          <meshStandardMaterial color="#1a1219" roughness={0.82} />
        </mesh>
        <mesh position={[0, 1.65, -0.08]} rotation={[Math.PI / 2.2, 0, 0]}>
          <torusGeometry args={[0.13, 0.022, 8, 18]} />
          <meshStandardMaterial
            color="#e8c382"
            metalness={0.82}
            roughness={0.22}
          />
        </mesh>

        {/* Expressive Eyes */}
        <mesh position={[-0.095, 1.42, 0.255]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color="#140c16" roughness={0.18} />
        </mesh>
        <mesh position={[0.095, 1.42, 0.255]}>
          <sphereGeometry args={[0.032, 10, 10]} />
          <meshStandardMaterial color="#140c16" roughness={0.18} />
        </mesh>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.25, 1.04, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.24, 6, 10]} />
            <meshStandardMaterial color="#c96d88" roughness={0.72} />
          </mesh>
        </group>

        {/* Right Arm Holding a Glowing Miniature Romantic Lantern */}
        <group ref={rightArmRef} position={[0.25, 1.04, 0]} rotation={[-0.25, 0, 0]}>
          <mesh position={[0, -0.18, 0]} castShadow>
            <capsuleGeometry args={[0.055, 0.24, 6, 10]} />
            <meshStandardMaterial color="#c96d88" roughness={0.72} />
          </mesh>
          {/* Handheld Glowing Golden Lantern */}
          <group position={[0.02, -0.44, 0.12]}>
            <mesh position={[0, 0.1, 0]}>
              <cylinderGeometry args={[0.05, 0.07, 0.04, 8]} />
              <meshStandardMaterial color="#e2ba78" metalness={0.8} roughness={0.25} />
            </mesh>
            <mesh>
              <cylinderGeometry args={[0.065, 0.055, 0.15, 8]} />
              <meshStandardMaterial
                color="#fff6d6"
                emissive="#ffc15e"
                emissiveIntensity={2.8}
                toneMapped={false}
              />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.24, 10, 10]} />
              <meshBasicMaterial
                color="#ffc76b"
                transparent
                opacity={0.18}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </mesh>
            <pointLight
              color="#ffd18a"
              intensity={4.2}
              distance={10}
              decay={2}
            />
          </group>
        </group>

        {/* Legs */}
        <mesh ref={leftLegRef} position={[-0.1, 0.22, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.22, 6, 8]} />
          <meshStandardMaterial color="#2b1b28" roughness={0.82} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.1, 0.22, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.22, 6, 8]} />
          <meshStandardMaterial color="#2b1b28" roughness={0.82} />
        </mesh>
      </group>
    </group>
  );
}
