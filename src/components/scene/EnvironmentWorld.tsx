"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getPathX } from "@/lib/memories";

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

interface LanternData {
  x: number;
  z: number;
  side: number;
  hasPointLight: boolean;
}

export function EnvironmentWorld() {
  const stoneRef = useRef<THREE.InstancedMesh>(null);
  const pebbleRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const flowerStemRef = useRef<THREE.InstancedMesh>(null);
  const flowerHeadRef = useRef<THREE.InstancedMesh>(null);
  const treeTrunkRef = useRef<THREE.InstancedMesh>(null);
  const treeCrownRef = useRef<THREE.InstancedMesh>(null);
  const fireflyRef = useRef<THREE.Points>(null);

  // Precompute stones along the winding path (z from 16 to -92)
  const stones = useMemo(() => {
    const list: { x: number; z: number; sx: number; sz: number; rot: number }[] = [];
    for (let i = 0; i < 155; i++) {
      const z = 16 - i * 0.7;
      const cx = getPathX(z);
      const jitterX = (seededRandom(i * 3.1) - 0.5) * 0.7;
      const sx = 1.45 + seededRandom(i * 5.7) * 0.65;
      const sz = 0.62 + seededRandom(i * 7.3) * 0.3;
      const rot = (seededRandom(i * 11.1) - 0.5) * 0.35;
      list.push({ x: cx + jitterX, z, sx, sz, rot });
    }
    return list;
  }, []);

  // Border pebbles lining the stone path
  const pebbles = useMemo(() => {
    const list: { x: number; z: number; s: number; rot: number }[] = [];
    for (let i = 0; i < 180; i++) {
      const z = 16 - i * 0.61;
      const cx = getPathX(z);
      const side = i % 2 === 0 ? -1 : 1;
      const offset = 2.05 + seededRandom(i * 4.3) * 0.55;
      list.push({
        x: cx + side * offset,
        z,
        s: 0.18 + seededRandom(i * 9.2) * 0.22,
        rot: seededRandom(i * 2.1) * Math.PI,
      });
    }
    return list;
  }, []);

  // Soft grass tufts scattered in the meadow (avoiding the path & gazebo)
  const grassBlades = useMemo(() => {
    const list: { x: number; z: number; sy: number; rot: number }[] = [];
    for (let i = 0; i < 520; i++) {
      const z = 20 - seededRandom(i * 1.7 + 3) * 126;
      const cx = getPathX(z);
      const side = seededRandom(i * 2.9) > 0.5 ? 1 : -1;
      const dist = 2.6 + seededRandom(i * 4.1) * 20;
      const x = cx + side * dist;
      // Keep gazebo clearing open
      const gazeboDist = Math.hypot(x - getPathX(-92), z - -92);
      if (gazeboDist < 6.2) continue;
      list.push({
        x,
        z,
        sy: 0.45 + seededRandom(i * 6.3) * 0.65,
        rot: seededRandom(i * 8.1) * Math.PI,
      });
    }
    return list;
  }, []);

  // Stylized flowers in warm romantic hues
  const flowers = useMemo(() => {
    const palette = [
      new THREE.Color("#f6a6c1"),
      new THREE.Color("#ffd584"),
      new THREE.Color("#d8b4fe"),
      new THREE.Color("#ffe7d1"),
      new THREE.Color("#fb7185"),
    ];
    const list: { x: number; z: number; s: number; color: THREE.Color }[] = [];
    for (let i = 0; i < 240; i++) {
      const z = 18 - seededRandom(i * 3.7 + 11) * 120;
      const cx = getPathX(z);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = 2.4 + seededRandom(i * 5.3 + 2) * 10.5;
      const x = cx + side * dist;
      const gazeboDist = Math.hypot(x - getPathX(-92), z - -92);
      if (gazeboDist < 5.6) continue;
      list.push({
        x,
        z,
        s: 0.75 + seededRandom(i * 7.7) * 0.65,
        color: palette[i % palette.length],
      });
    }
    return list;
  }, []);

  // Stylized low-poly trees framing the meadow
  const trees = useMemo(() => {
    const list: { x: number; z: number; s: number }[] = [];
    for (let i = 0; i < 64; i++) {
      const z = 22 - seededRandom(i * 9.3 + 5) * 134;
      const cx = getPathX(z);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = 8.5 + seededRandom(i * 6.1 + 9) * 19;
      const x = cx + side * dist;
      const gazeboDist = Math.hypot(x - getPathX(-92), z - -92);
      if (gazeboDist < 10.5) continue;
      list.push({
        x,
        z,
        s: 0.85 + seededRandom(i * 4.9) * 0.9,
      });
    }
    return list;
  }, []);

  // Hanging lanterns along both sides of the winding path
  const lanterns: LanternData[] = useMemo(() => {
    const list: LanternData[] = [];
    for (let i = 0; i < 14; i++) {
      const z = 10 - i * 7.5;
      const cx = getPathX(z);
      const side = i % 2 === 0 ? -1 : 1;
      list.push({
        x: cx + side * 2.85,
        z,
        side,
        hasPointLight: i % 3 === 0,
      });
    }
    return list;
  }, []);

  // Floating animated fireflies
  const fireflyCount = 130;
  const { fireflyPositions, fireflySeeds } = useMemo(() => {
    const positions = new Float32Array(fireflyCount * 3);
    const seeds = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      const z = 16 - seededRandom(i * 3.3 + 1) * 116;
      const cx = getPathX(z);
      const x = cx + (seededRandom(i * 5.1 + 7) - 0.5) * 18;
      const y = 0.6 + seededRandom(i * 8.9 + 2) * 3.8;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      seeds[i * 3] = x;
      seeds[i * 3 + 1] = y;
      seeds[i * 3 + 2] = seededRandom(i * 11.7) * Math.PI * 2;
    }
    return { fireflyPositions: positions, fireflySeeds: seeds };
  }, []);

  // Populate instanced meshes once
  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (stoneRef.current) {
      stones.forEach((s, i) => {
        dummy.position.set(s.x, 0.03, s.z);
        dummy.rotation.set(0, s.rot, 0);
        dummy.scale.set(s.sx, 0.08, s.sz);
        dummy.updateMatrix();
        stoneRef.current!.setMatrixAt(i, dummy.matrix);
      });
      stoneRef.current.instanceMatrix.needsUpdate = true;
    }

    if (pebbleRef.current) {
      pebbles.forEach((p, i) => {
        dummy.position.set(p.x, p.s * 0.35, p.z);
        dummy.rotation.set(0, p.rot, 0);
        dummy.scale.set(p.s * 1.2, p.s * 0.7, p.s);
        dummy.updateMatrix();
        pebbleRef.current!.setMatrixAt(i, dummy.matrix);
      });
      pebbleRef.current.instanceMatrix.needsUpdate = true;
    }

    if (grassRef.current) {
      grassBlades.forEach((g, i) => {
        dummy.position.set(g.x, g.sy * 0.25, g.z);
        dummy.rotation.set(0, g.rot, 0);
        dummy.scale.set(0.28, g.sy, 0.28);
        dummy.updateMatrix();
        grassRef.current!.setMatrixAt(i, dummy.matrix);
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flowerStemRef.current && flowerHeadRef.current) {
      flowers.forEach((f, i) => {
        dummy.position.set(f.x, 0.18 * f.s, f.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.05, 0.36 * f.s, 0.05);
        dummy.updateMatrix();
        flowerStemRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(f.x, 0.38 * f.s, f.z);
        dummy.scale.set(0.14 * f.s, 0.1 * f.s, 0.14 * f.s);
        dummy.updateMatrix();
        flowerHeadRef.current!.setMatrixAt(i, dummy.matrix);
        flowerHeadRef.current!.setColorAt(i, f.color);
      });
      flowerStemRef.current.instanceMatrix.needsUpdate = true;
      flowerHeadRef.current.instanceMatrix.needsUpdate = true;
      if (flowerHeadRef.current.instanceColor) {
        flowerHeadRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (treeTrunkRef.current && treeCrownRef.current) {
      trees.forEach((t, i) => {
        dummy.position.set(t.x, 1.1 * t.s, t.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.32 * t.s, 2.2 * t.s, 0.32 * t.s);
        dummy.updateMatrix();
        treeTrunkRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, 3.0 * t.s, t.z);
        dummy.scale.set(1.55 * t.s, 1.95 * t.s, 1.55 * t.s);
        dummy.updateMatrix();
        treeCrownRef.current!.setMatrixAt(i, dummy.matrix);
      });
      treeTrunkRef.current.instanceMatrix.needsUpdate = true;
      treeCrownRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [stones, pebbles, grassBlades, flowers, trees]);

  // Animate fireflies gently
  useFrame(({ clock }) => {
    if (!fireflyRef.current) return;
    const t = clock.elapsedTime;
    const pos = fireflyRef.current.geometry.attributes
      .position as THREE.BufferAttribute;
    for (let i = 0; i < fireflyCount; i++) {
      const baseX = fireflySeeds[i * 3];
      const baseY = fireflySeeds[i * 3 + 1];
      const phase = fireflySeeds[i * 3 + 2];
      pos.setX(i, baseX + Math.sin(t * 0.7 + phase) * 0.65);
      pos.setY(i, baseY + Math.sin(t * 1.15 + phase * 1.3) * 0.38);
    }
    pos.needsUpdate = true;
  });

  return (
    <group>
      {/* Meadow Ground */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -40]} receiveShadow>
        <planeGeometry args={[240, 260]} />
        <meshStandardMaterial color="#1f2e2b" roughness={0.95} metalness={0.0} />
      </mesh>

      {/* Winding Light-Stone Path */}
      <instancedMesh
        ref={stoneRef}
        args={[undefined, undefined, stones.length]}
        receiveShadow
      >
        <cylinderGeometry args={[1, 1.06, 1, 10]} />
        <meshStandardMaterial color="#e7dccb" roughness={0.82} metalness={0.04} />
      </instancedMesh>

      {/* Border Pebbles */}
      <instancedMesh ref={pebbleRef} args={[undefined, undefined, pebbles.length]}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#bcae9c" roughness={0.88} />
      </instancedMesh>

      {/* Stylized Soft Grass */}
      <instancedMesh ref={grassRef} args={[undefined, undefined, grassBlades.length]}>
        <coneGeometry args={[0.7, 1, 5]} />
        <meshStandardMaterial color="#2f4d43" roughness={0.9} />
      </instancedMesh>

      {/* Stylized Flowers */}
      <instancedMesh
        ref={flowerStemRef}
        args={[undefined, undefined, flowers.length]}
      >
        <cylinderGeometry args={[0.4, 0.5, 1, 5]} />
        <meshStandardMaterial color="#3c6652" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={flowerHeadRef}
        args={[undefined, undefined, flowers.length]}
      >
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={0.5} emissive="#4d2438" emissiveIntensity={0.22} />
      </instancedMesh>

      {/* Low-Poly Stylized Trees */}
      <instancedMesh
        ref={treeTrunkRef}
        args={[undefined, undefined, trees.length]}
        castShadow
      >
        <cylinderGeometry args={[0.7, 1, 1, 6]} />
        <meshStandardMaterial color="#4a342c" roughness={0.95} />
      </instancedMesh>
      <instancedMesh
        ref={treeCrownRef}
        args={[undefined, undefined, trees.length]}
        castShadow
      >
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial color="#273e3b" roughness={0.88} />
      </instancedMesh>

      {/* Hanging Warm Lanterns along the path */}
      {lanterns.map((lantern, idx) => (
        <group
          key={idx}
          position={[lantern.x, 0, lantern.z]}
          rotation={[0, lantern.side > 0 ? Math.PI : 0, 0]}
        >
          {/* Wooden Post */}
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.1, 3.0, 6]} />
            <meshStandardMaterial color="#51382c" roughness={0.9} />
          </mesh>
          {/* Hanging Arm */}
          <mesh position={[0.38, 2.88, 0]} rotation={[0, 0, -0.18]}>
            <boxGeometry args={[0.85, 0.08, 0.08]} />
            <meshStandardMaterial color="#51382c" roughness={0.9} />
          </mesh>
          {/* Lantern Cap */}
          <mesh position={[0.72, 2.66, 0]}>
            <coneGeometry args={[0.2, 0.16, 6]} />
            <meshStandardMaterial color="#2b1e24" roughness={0.6} metalness={0.3} />
          </mesh>
          {/* Glowing Golden Lantern Glass */}
          <mesh position={[0.72, 2.45, 0]}>
            <cylinderGeometry args={[0.13, 0.11, 0.3, 8]} />
            <meshStandardMaterial
              color="#ffe5a3"
              emissive="#ffbe5c"
              emissiveIntensity={2.2}
              toneMapped={false}
            />
          </mesh>
          {/* Soft Warm Halo */}
          <mesh position={[0.72, 2.45, 0]}>
            <sphereGeometry args={[0.52, 12, 12]} />
            <meshBasicMaterial
              color="#ffbe63"
              transparent
              opacity={0.14}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          {lantern.hasPointLight && (
            <pointLight
              position={[0.72, 2.35, 0]}
              color="#ffbf6b"
              intensity={4.5}
              distance={13}
              decay={2}
            />
          )}
        </group>
      ))}

      {/* Animated Floating Fireflies */}
      <points ref={fireflyRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[fireflyPositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#ffe394"
          size={0.22}
          transparent
          opacity={0.88}
          sizeAttenuation
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
