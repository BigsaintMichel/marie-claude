"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { MemoryStep, getPathTangentAngle } from "@/lib/memories";

interface MemoryArchProps {
  step: MemoryStep;
  isNearby: boolean;
  isVisited: boolean;
  onSelect: (stepId: number) => void;
}

export function MemoryArch({
  step,
  isNearby,
  isVisited,
  onSelect,
}: MemoryArchProps) {
  const crystalRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const rotationY = getPathTangentAngle(step.position[2]);
  const accentColor = isVisited ? "#f8c97e" : isNearby ? "#fda4af" : "#f5c28b";

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (crystalRef.current) {
      crystalRef.current.rotation.y = t * 0.9;
      crystalRef.current.position.y =
        (step.isGazebo ? 2.15 : 4.25) + Math.sin(t * 2.1 + step.id) * 0.16;
    }
    if (ringRef.current) {
      const pulse = isNearby ? 1 + Math.sin(t * 3.5) * 0.08 : 1;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  if (step.isGazebo) {
    // Final Floral Gazebo under the stars (Kiosque fleuri sous les étoiles)
    const pillarAngles = [0, 1, 2, 3, 4, 5].map((i) => (i * Math.PI * 2) / 6);
    const blossomPositions = [
      [0, 4.35, 0],
      [2.1, 3.65, 1.2],
      [-2.1, 3.65, 1.2],
      [2.1, 3.65, -1.2],
      [-2.1, 3.65, -1.2],
      [0, 3.7, 2.4],
      [0, 3.7, -2.4],
      [1.3, 4.05, 1.8],
      [-1.3, 4.05, -1.8],
    ] as const;

    return (
      <group
        position={step.position}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(step.id);
        }}
      >
        {/* Elevated Circular Stone Platform */}
        <mesh position={[0, 0.14, 0]} receiveShadow>
          <cylinderGeometry args={[4.6, 5.0, 0.28, 24]} />
          <meshStandardMaterial color="#ebe2d4" roughness={0.78} />
        </mesh>
        <mesh position={[0, 0.29, 0]} receiveShadow>
          <cylinderGeometry args={[4.1, 4.2, 0.06, 24]} />
          <meshStandardMaterial color="#f5ede1" roughness={0.72} />
        </mesh>

        {/* Glowing Proximity Floor Ring */}
        <mesh
          ref={ringRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.34, 0]}
        >
          <ringGeometry args={[1.5, 1.85, 36]} />
          <meshBasicMaterial
            color={isNearby ? "#fda4af" : "#f8c97e"}
            transparent
            opacity={isNearby ? 0.72 : 0.35}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 6 Slender Pillars */}
        {pillarAngles.map((angle, i) => {
          const px = Math.cos(angle) * 3.55;
          const pz = Math.sin(angle) * 3.55;
          return (
            <group key={i} position={[px, 0.28, pz]}>
              <mesh position={[0, 1.75, 0]} castShadow>
                <cylinderGeometry args={[0.13, 0.16, 3.5, 10]} />
                <meshStandardMaterial color="#f2e8da" roughness={0.7} />
              </mesh>
              {/* Hanging fairy bulb on each pillar */}
              <mesh position={[0, 3.15, 0]}>
                <sphereGeometry args={[0.12, 10, 10]} />
                <meshStandardMaterial
                  color="#ffe4a8"
                  emissive="#ffbd59"
                  emissiveIntensity={2.2}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        })}

        {/* Upper Ring Beam */}
        <mesh position={[0, 3.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.55, 0.14, 10, 32]} />
          <meshStandardMaterial color="#efe3d2" roughness={0.72} />
        </mesh>

        {/* Open Trellis Dome */}
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            position={[0, 3.75, 0]}
            rotation={[0, (i * Math.PI) / 3, 0]}
          >
            <torusGeometry args={[3.55, 0.08, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#e8d6be" roughness={0.75} />
          </mesh>
        ))}

        {/* Blossoms crowning the gazebo */}
        {blossomPositions.map(([bx, by, bz], i) => (
          <mesh key={i} position={[bx, by, bz]}>
            <dodecahedronGeometry args={[0.55, 1]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? "#f9a8d4" : "#fde68a"}
              emissive={i % 2 === 0 ? "#be185d" : "#b45309"}
              emissiveIntensity={0.28}
              roughness={0.6}
            />
          </mesh>
        ))}

        {/* Levitating Heart-Glow Crystal */}
        <mesh ref={crystalRef} position={[0, 2.15, 0]}>
          <octahedronGeometry args={[0.45, 0]} />
          <meshStandardMaterial
            color="#fda4af"
            emissive="#fb7185"
            emissiveIntensity={isNearby ? 2.6 : 1.6}
            toneMapped={false}
            roughness={0.2}
          />
        </mesh>

        {/* Warm Gazebo Light */}
        <pointLight
          position={[0, 3.1, 0]}
          color="#ffd199"
          intensity={10}
          distance={20}
          decay={2}
        />
      </group>
    );
  }

  // Standard Luminous Memory Arch (Steps 0 - 4)
  return (
    <group
      position={step.position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(step.id);
      }}
    >
      {/* Left Stone Pillar */}
      <mesh position={[-2.35, 1.75, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.28, 3.5, 8]} />
        <meshStandardMaterial color="#e8dfd2" roughness={0.8} />
      </mesh>
      {/* Right Stone Pillar */}
      <mesh position={[2.35, 1.75, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.28, 3.5, 8]} />
        <meshStandardMaterial color="#e8dfd2" roughness={0.8} />
      </mesh>

      {/* Luminous Arch Curve */}
      <mesh position={[0, 3.45, 0]}>
        <torusGeometry args={[2.35, 0.2, 10, 28, Math.PI]} />
        <meshStandardMaterial
          color="#efe6d8"
          emissive={accentColor}
          emissiveIntensity={isNearby ? 0.5 : 0.22}
          roughness={0.68}
        />
      </mesh>

      {/* Fairy Bulbs on Arch */}
      {[-1.7, -0.9, 0, 0.9, 1.7].map((angleOffset, i) => {
        const theta = Math.PI / 2 + angleOffset * 0.72;
        const bx = Math.cos(theta) * 2.35;
        const by = 3.45 + Math.sin(theta) * 2.35;
        return (
          <mesh key={i} position={[bx, by, 0.22]}>
            <sphereGeometry args={[0.09, 8, 8]} />
            <meshStandardMaterial
              color="#fff1c4"
              emissive="#ffbe5c"
              emissiveIntensity={2.2}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {/* Floating Memory Crystal at the Apex */}
      <mesh ref={crystalRef} position={[0, 4.25, 0]}>
        <octahedronGeometry args={[0.3, 0]} />
        <meshStandardMaterial
          color={accentColor}
          emissive={accentColor}
          emissiveIntensity={isNearby ? 2.6 : 1.4}
          toneMapped={false}
          roughness={0.2}
        />
      </mesh>

      {/* Soft Glowing Ground Ring */}
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.08, 0]}
      >
        <ringGeometry args={[1.35, 1.6, 32]} />
        <meshBasicMaterial
          color={accentColor}
          transparent
          opacity={isNearby ? 0.65 : 0.22}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Warm Accent Light when nearby */}
      {isNearby && (
        <pointLight
          position={[0, 2.8, 0]}
          color="#ffd199"
          intensity={6}
          distance={12}
          decay={2}
        />
      )}
    </group>
  );
}
