"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { MemoryStep, getPathTangentAngle } from "@/lib/memories";

interface MemoryArchProps {
  step: MemoryStep;
  isNearby: boolean;
  isVisited: boolean;
  onSelect: (stepId: number) => void;
}

function createHeartGeometry(scale = 0.28): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.25 * scale);
  shape.bezierCurveTo(
    0,
    0.55 * scale,
    -0.55 * scale,
    0.55 * scale,
    -0.55 * scale,
    0.15 * scale
  );
  shape.bezierCurveTo(
    -0.55 * scale,
    -0.25 * scale,
    0,
    -0.55 * scale,
    0,
    -0.85 * scale
  );
  shape.bezierCurveTo(
    0,
    -0.55 * scale,
    0.55 * scale,
    -0.25 * scale,
    0.55 * scale,
    0.15 * scale
  );
  shape.bezierCurveTo(
    0.55 * scale,
    0.55 * scale,
    0,
    0.55 * scale,
    0,
    0.25 * scale
  );

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.24 * scale,
    bevelEnabled: true,
    bevelSegments: 4,
    steps: 1,
    bevelSize: 0.08 * scale,
    bevelThickness: 0.08 * scale,
  });
  geom.center();
  return geom;
}

export function MemoryArch({
  step,
  isNearby,
  isVisited,
  onSelect,
}: MemoryArchProps) {
  const heartRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  const heartGeometry = useMemo(
    () => createHeartGeometry(step.isGazebo ? 0.85 : 0.52),
    [step.isGazebo]
  );

  const rotationY = getPathTangentAngle(step.position[2]);
  const glowColor = isVisited ? "#f5cc84" : isNearby ? "#fda4af" : "#f4c38e";

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (heartRef.current) {
      heartRef.current.rotation.y = t * 0.85;
      heartRef.current.position.y =
        (step.isGazebo ? 2.25 : 4.25) + Math.sin(t * 2.0 + step.id) * 0.14;
    }
    if (ringRef.current) {
      const pulse = isNearby ? 1 + Math.sin(t * 3.2) * 0.07 : 1;
      ringRef.current.scale.set(pulse, pulse, 1);
    }
  });

  if (step.isGazebo) {
    // Grand Marble & Gold Floral Pavilion under the Stars
    const pillarAngles = Array.from({ length: 8 }, (_, i) => (i * Math.PI * 2) / 8);
    const blossomClusters = [
      [0, 5.15, 0, 0.72],
      [2.5, 4.15, 1.5, 0.62],
      [-2.5, 4.15, 1.5, 0.62],
      [2.5, 4.15, -1.5, 0.62],
      [-2.5, 4.15, -1.5, 0.62],
      [0, 4.2, 2.9, 0.65],
      [0, 4.2, -2.9, 0.65],
      [1.7, 4.65, 2.0, 0.55],
      [-1.7, 4.65, -2.0, 0.55],
      [-1.7, 4.65, 2.0, 0.55],
      [1.7, 4.65, -2.0, 0.55],
    ] as const;

    return (
      <group
        position={step.position}
        onClick={(e) => {
          e.stopPropagation();
          onSelect(step.id);
        }}
      >
        {/* Two-Tier Marble Pavilion Steps */}
        <mesh position={[0, 0.12, 0]} receiveShadow>
          <cylinderGeometry args={[5.4, 5.8, 0.24, 36]} />
          <meshStandardMaterial color="#e8dfd4" roughness={0.62} metalness={0.06} />
        </mesh>
        <mesh position={[0, 0.3, 0]} receiveShadow>
          <cylinderGeometry args={[4.6, 4.85, 0.18, 36]} />
          <meshStandardMaterial color="#f5eee6" roughness={0.55} metalness={0.08} />
        </mesh>

        {/* Inlaid Champagne-Gold Floor Ring */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.4, 0]}>
          <ringGeometry args={[3.4, 3.55, 48]} />
          <meshStandardMaterial
            color="#e2ba78"
            metalness={0.85}
            roughness={0.22}
          />
        </mesh>

        {/* Glowing Proximity Floor Aura */}
        <mesh
          ref={ringRef}
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.41, 0]}
        >
          <ringGeometry args={[1.55, 1.88, 40]} />
          <meshBasicMaterial
            color={isNearby ? "#fda4af" : "#f5cc84"}
            transparent
            opacity={isNearby ? 0.78 : 0.38}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* 8 Classical Marble Columns with Gold Bases & Capitals */}
        {pillarAngles.map((angle, i) => {
          const px = Math.cos(angle) * 4.0;
          const pz = Math.sin(angle) * 4.0;
          return (
            <group key={i} position={[px, 0.38, pz]}>
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.22, 0.26, 0.2, 12]} />
                <meshStandardMaterial color="#e2ba78" metalness={0.75} roughness={0.28} />
              </mesh>
              <mesh position={[0, 1.95, 0]} castShadow>
                <cylinderGeometry args={[0.14, 0.17, 3.55, 14]} />
                <meshStandardMaterial color="#f6efe7" roughness={0.55} />
              </mesh>
              <mesh position={[0, 3.72, 0]}>
                <cylinderGeometry args={[0.24, 0.16, 0.18, 12]} />
                <meshStandardMaterial color="#e2ba78" metalness={0.75} roughness={0.28} />
              </mesh>
              {/* Warm Fairy Bulb */}
              <mesh position={[0, 3.35, 0]}>
                <sphereGeometry args={[0.11, 10, 10]} />
                <meshStandardMaterial
                  color="#fff3cf"
                  emissive="#ffbd59"
                  emissiveIntensity={2.5}
                  toneMapped={false}
                />
              </mesh>
            </group>
          );
        })}

        {/* Upper Marble & Gold Entablature Ring */}
        <mesh position={[0, 4.18, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[4.0, 0.16, 12, 42]} />
          <meshStandardMaterial color="#f2e8dc" roughness={0.58} />
        </mesh>
        <mesh position={[0, 4.32, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[4.0, 0.06, 10, 42]} />
          <meshStandardMaterial color="#e2ba78" metalness={0.82} roughness={0.22} />
        </mesh>

        {/* Ornate Wrought-Gold Dome Ribs */}
        {[0, 1, 2, 3].map((i) => (
          <mesh
            key={i}
            position={[0, 4.2, 0]}
            rotation={[0, (i * Math.PI) / 4, 0]}
          >
            <torusGeometry args={[4.0, 0.075, 10, 32, Math.PI]} />
            <meshStandardMaterial
              color="#dfb87a"
              metalness={0.78}
              roughness={0.26}
            />
          </mesh>
        ))}

        {/* Blooming Rose Garlands Crowning the Dome */}
        {blossomClusters.map(([bx, by, bz, r], i) => (
          <mesh key={i} position={[bx, by, bz]}>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? "#f9a8d4" : "#fde68a"}
              emissive={i % 2 === 0 ? "#be185d" : "#b45309"}
              emissiveIntensity={0.32}
              roughness={0.55}
            />
          </mesh>
        ))}

        {/* Hanging Warm Golden Chandelier Orb */}
        <mesh position={[0, 4.2, 0]}>
          <sphereGeometry args={[0.26, 14, 14]} />
          <meshStandardMaterial
            color="#fff6db"
            emissive="#ffc46b"
            emissiveIntensity={2.8}
            toneMapped={false}
          />
        </mesh>

        {/* Sculpted Levitating Rose-Gold 3D Heart */}
        <mesh ref={heartRef} geometry={heartGeometry} position={[0, 2.25, 0]}>
          <meshStandardMaterial
            color="#fda4af"
            emissive="#fb7185"
            emissiveIntensity={isNearby ? 2.4 : 1.5}
            metalness={0.45}
            roughness={0.18}
            toneMapped={false}
          />
        </mesh>

        {/* Starlight Aura inside the Pavilion */}
        <Sparkles
          count={55}
          scale={[7.5, 4.5, 7.5]}
          position={[0, 2.5, 0]}
          size={3.5}
          speed={0.45}
          color="#ffe3a8"
        />

        <pointLight
          position={[0, 3.6, 0]}
          color="#ffd4a0"
          intensity={12}
          distance={24}
          decay={2}
        />
      </group>
    );
  }

  // Classical Marble & Brushed-Gold Romantic Floral Arch (Steps 0 - 4)
  return (
    <group
      position={step.position}
      rotation={[0, rotationY, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(step.id);
      }}
    >
      {/* Left & Right Classical Pedestals + Fluted Marble Pillars */}
      {[-2.45, 2.45].map((px, sideIdx) => (
        <group key={sideIdx} position={[px, 0, 0]}>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.68, 0.44, 0.68]} />
            <meshStandardMaterial color="#e8dfd3" roughness={0.68} />
          </mesh>
          <mesh position={[0, 0.48, 0]}>
            <cylinderGeometry args={[0.24, 0.28, 0.14, 12]} />
            <meshStandardMaterial color="#e2ba78" metalness={0.78} roughness={0.26} />
          </mesh>
          <mesh position={[0, 2.02, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.22, 3.05, 14]} />
            <meshStandardMaterial color="#f4ede4" roughness={0.58} />
          </mesh>
          <mesh position={[0, 3.55, 0]}>
            <cylinderGeometry args={[0.28, 0.2, 0.18, 12]} />
            <meshStandardMaterial color="#e2ba78" metalness={0.78} roughness={0.26} />
          </mesh>
          {/* Rose Clusters Climbing Pillar */}
          <mesh position={[sideIdx === 0 ? 0.16 : -0.16, 2.8, 0.18]}>
            <icosahedronGeometry args={[0.32, 1]} />
            <meshStandardMaterial
              color="#f9a8d4"
              emissive="#9d174d"
              emissiveIntensity={0.25}
              roughness={0.6}
            />
          </mesh>
          <mesh position={[sideIdx === 0 ? 0.14 : -0.14, 1.5, 0.2]}>
            <icosahedronGeometry args={[0.26, 1]} />
            <meshStandardMaterial
              color="#fbcfe8"
              emissive="#be185d"
              emissiveIntensity={0.2}
              roughness={0.6}
            />
          </mesh>
        </group>
      ))}

      {/* Outer Marble Arch */}
      <mesh position={[0, 3.55, 0]}>
        <torusGeometry args={[2.45, 0.2, 12, 36, Math.PI]} />
        <meshStandardMaterial
          color="#f3ebe0"
          emissive={glowColor}
          emissiveIntensity={isNearby ? 0.35 : 0.12}
          roughness={0.58}
        />
      </mesh>

      {/* Inner Brushed-Gold Arch Trim */}
      <mesh position={[0, 3.55, 0]}>
        <torusGeometry args={[2.22, 0.06, 10, 36, Math.PI]} />
        <meshStandardMaterial
          color="#e4bc7a"
          metalness={0.85}
          roughness={0.22}
          emissive="#d99a4e"
          emissiveIntensity={isNearby ? 0.6 : 0.25}
        />
      </mesh>

      {/* Warm Fairy Lights Draped Along the Arch */}
      {[-1.85, -1.25, -0.62, 0, 0.62, 1.25, 1.85].map((angleOffset, i) => {
        const theta = Math.PI / 2 + angleOffset * 0.72;
        const bx = Math.cos(theta) * 2.42;
        const by = 3.55 + Math.sin(theta) * 2.42;
        return (
          <mesh key={i} position={[bx, by, 0.22]}>
            <sphereGeometry args={[0.085, 8, 8]} />
            <meshStandardMaterial
              color="#fff4d2"
              emissive="#ffbd59"
              emissiveIntensity={2.4}
              toneMapped={false}
            />
          </mesh>
        );
      })}

      {/* Sculpted Levitating 3D Heart at the Arch Apex */}
      <mesh ref={heartRef} geometry={heartGeometry} position={[0, 4.25, 0]}>
        <meshStandardMaterial
          color={glowColor}
          emissive={glowColor}
          emissiveIntensity={isNearby ? 2.5 : 1.35}
          metalness={0.5}
          roughness={0.2}
          toneMapped={false}
        />
      </mesh>

      {/* Glowing Ground Proximity Ring */}
      <mesh
        ref={ringRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.08, 0]}
      >
        <ringGeometry args={[1.38, 1.62, 36]} />
        <meshBasicMaterial
          color={glowColor}
          transparent
          opacity={isNearby ? 0.72 : 0.24}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
        />
      </mesh>

      {isNearby && (
        <pointLight
          position={[0, 3.0, 0]}
          color="#ffd4a0"
          intensity={7}
          distance={14}
          decay={2}
        />
      )}
    </group>
  );
}
