"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { getPathX, getTerrainHeight } from "@/lib/memories";

function seededRandom(seed: number): number {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const WATER_VERTEX_SHADER = `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const WATER_FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    float wave1 = sin(vWorldPos.x * 1.4 + uTime * 1.1) * cos(vWorldPos.z * 1.2 - uTime * 0.8);
    float wave2 = sin(vWorldPos.x * 2.8 - uTime * 1.5 + vWorldPos.z * 1.9);
    float ripple = (wave1 + wave2 * 0.5) * 0.5 + 0.5;

    vec3 deepCol = vec3(0.08, 0.09, 0.22);
    vec3 skyReflect = vec3(0.42, 0.24, 0.45);
    vec3 moonSpec = vec3(1.0, 0.89, 0.72);

    vec3 col = mix(deepCol, skyReflect, ripple * 0.55);
    float shimmer = pow(max(0.0, ripple), 5.0);
    col += moonSpec * shimmer * 0.48;

    float edgeFade = smoothstep(0.5, 0.28, distance(vUv, vec2(0.5)));
    gl_FragColor = vec4(col, 0.86 * edgeFade);
  }
`;

function createCobblestoneTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#cfc3b4";
    ctx.fillRect(0, 0, 512, 512);

    const rows = 8;
    const cols = 4;
    const rowH = 512 / rows;
    const colW = 512 / cols;

    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (colW * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x = c * colW + offset;
        const y = r * rowH;
        const shade = 212 + Math.floor(seededRandom(r * 13 + c * 7) * 28);
        const warm = Math.floor(seededRandom(r * 5 + c * 11) * 14);
        ctx.fillStyle = `rgb(${shade}, ${shade - 8 - warm / 2}, ${shade - 20 - warm})`;
        ctx.beginPath();
        ctx.roundRect(x + 4, y + 4, colW - 8, rowH - 8, 10);
        ctx.fill();

        ctx.strokeStyle = "rgba(120, 96, 84, 0.35)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.6, 38);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface LanternData {
  x: number;
  z: number;
  side: number;
  hasPointLight: boolean;
}

interface PetalSeed {
  x: number;
  y: number;
  z: number;
  speedY: number;
  driftX: number;
  phase: number;
  scale: number;
}

export function EnvironmentWorld() {
  const curbRef = useRef<THREE.InstancedMesh>(null);
  const pathOrbRef = useRef<THREE.InstancedMesh>(null);
  const grassRef = useRef<THREE.InstancedMesh>(null);
  const flowerStemRef = useRef<THREE.InstancedMesh>(null);
  const flowerHeadRef = useRef<THREE.InstancedMesh>(null);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const canopyRef = useRef<THREE.InstancedMesh>(null);
  const petalRef = useRef<THREE.InstancedMesh>(null);

  const waterMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: WATER_VERTEX_SHADER,
        fragmentShader: WATER_FRAGMENT_SHADER,
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
        },
      }),
    []
  );

  // Sculpted 3D rolling terrain with vertex color gradient
  const terrainGeometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(240, 260, 128, 128);
    geom.rotateX(-Math.PI / 2);
    const pos = geom.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const lowCol = new THREE.Color("#162421");
    const midCol = new THREE.Color("#1c2e2a");
    const highCol = new THREE.Color("#1c1a33");
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i) - 40;
      pos.setZ(i, z);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);

      if (y < 0) {
        tmp.copy(lowCol);
      } else {
        const t = THREE.MathUtils.clamp(y / 5.5, 0, 1);
        tmp.copy(midCol).lerp(highCol, t);
      }
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geom.computeVertexNormals();
    return geom;
  }, []);

  // Continuous curved stone pathway ribbon geometry
  const pathGeometry = useMemo(() => {
    const segments = 160;
    const halfWidth = 2.05;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const z = 17 - t * 110;
      const cx = getPathX(z);

      positions.push(cx - halfWidth, 0.045, z);
      positions.push(cx + halfWidth, 0.045, z);

      uvs.push(0, t);
      uvs.push(1, t);

      if (i < segments) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3)
    );
    geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    return geom;
  }, []);

  const cobbleTexture = useMemo(() => createCobblestoneTexture(), []);

  // Raised stone curbs & glowing golden fairy-light orbs along the path edges
  const curbs = useMemo(() => {
    const list: { x: number; z: number; rot: number }[] = [];
    for (let i = 0; i < 220; i++) {
      const z = 16.5 - i * 0.5;
      const cx = getPathX(z);
      const side = i % 2 === 0 ? -1 : 1;
      list.push({
        x: cx + side * 2.18,
        z,
        rot: (seededRandom(i * 4.7) - 0.5) * 0.3,
      });
    }
    return list;
  }, []);

  const pathOrbs = useMemo(() => {
    const list: { x: number; z: number }[] = [];
    for (let i = 0; i < 64; i++) {
      const z = 14 - i * 1.7;
      const cx = getPathX(z);
      const side = i % 2 === 0 ? -1 : 1;
      list.push({ x: cx + side * 2.38, z });
    }
    return list;
  }, []);

  // Soft meadow grass tufts seated on the sculpted terrain
  const grassBlades = useMemo(() => {
    const list: { x: number; y: number; z: number; sy: number; rot: number }[] =
      [];
    for (let i = 0; i < 650; i++) {
      const z = 20 - seededRandom(i * 1.7 + 3) * 126;
      const cx = getPathX(z);
      const side = seededRandom(i * 2.9) > 0.5 ? 1 : -1;
      const dist = 2.7 + seededRandom(i * 4.1) * 24;
      const x = cx + side * dist;
      if (Math.hypot(x - getPathX(-92), z + 92) < 6.4) continue;
      const y = getTerrainHeight(x, z);
      if (y < -0.25) continue;
      list.push({
        x,
        y,
        z,
        sy: 0.4 + seededRandom(i * 6.3) * 0.7,
        rot: seededRandom(i * 8.1) * Math.PI,
      });
    }
    return list;
  }, []);

  // Romantic roses & twilight blooms along the path borders
  const flowers = useMemo(() => {
    const palette = [
      new THREE.Color("#f9a8d4"),
      new THREE.Color("#fda4af"),
      new THREE.Color("#fde68a"),
      new THREE.Color("#fff1f2"),
      new THREE.Color("#e8b4f8"),
    ];
    const list: {
      x: number;
      y: number;
      z: number;
      s: number;
      color: THREE.Color;
    }[] = [];
    for (let i = 0; i < 320; i++) {
      const z = 18 - seededRandom(i * 3.7 + 11) * 120;
      const cx = getPathX(z);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = 2.55 + seededRandom(i * 5.3 + 2) * 11;
      const x = cx + side * dist;
      if (Math.hypot(x - getPathX(-92), z + 92) < 5.8) continue;
      const y = getTerrainHeight(x, z);
      if (y < -0.2) continue;
      list.push({
        x,
        y,
        z,
        s: 0.75 + seededRandom(i * 7.7) * 0.7,
        color: palette[i % palette.length],
      });
    }
    return list;
  }, []);

  // Multi-canopy Cherry Blossom (Sakura) Trees on the hills
  const trees = useMemo(() => {
    const list: { x: number; y: number; z: number; s: number; rot: number }[] =
      [];
    for (let i = 0; i < 56; i++) {
      const z = 18 - seededRandom(i * 9.3 + 5) * 126;
      const cx = getPathX(z);
      const side = i % 2 === 0 ? 1 : -1;
      const dist = 6.8 + seededRandom(i * 6.1 + 9) * 19;
      const x = cx + side * dist;
      if (Math.hypot(x - getPathX(-92), z + 92) < 9.5) continue;
      const y = getTerrainHeight(x, z);
      if (y < -0.15) continue;
      list.push({
        x,
        y,
        z,
        s: 0.9 + seededRandom(i * 4.9) * 0.85,
        rot: seededRandom(i * 2.3) * Math.PI * 2,
      });
    }
    return list;
  }, []);

  // Ornate wrought-iron garden lanterns along both sides of the winding path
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
        hasPointLight: i % 2 === 0,
      });
    }
    return list;
  }, []);

  // Falling sakura / rose petals drifting gently across the entire garden
  const petalCount = 200;
  const petalSeeds = useMemo<PetalSeed[]>(() => {
    const list: PetalSeed[] = [];
    for (let i = 0; i < petalCount; i++) {
      const z = 18 - seededRandom(i * 3.1 + 2) * 120;
      const cx = getPathX(z);
      list.push({
        x: cx + (seededRandom(i * 5.7 + 4) - 0.5) * 26,
        y: 0.5 + seededRandom(i * 8.3 + 1) * 9.5,
        z,
        speedY: 0.35 + seededRandom(i * 4.1) * 0.45,
        driftX: 0.35 + seededRandom(i * 6.7) * 0.55,
        phase: seededRandom(i * 11.3) * Math.PI * 2,
        scale: 0.08 + seededRandom(i * 9.1) * 0.07,
      });
    }
    return list;
  }, []);

  const petalDummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => {
    const dummy = new THREE.Object3D();

    if (curbRef.current) {
      curbs.forEach((c, i) => {
        dummy.position.set(c.x, 0.08, c.z);
        dummy.rotation.set(0, c.rot, 0);
        dummy.scale.set(0.24, 0.14, 0.46);
        dummy.updateMatrix();
        curbRef.current!.setMatrixAt(i, dummy.matrix);
      });
      curbRef.current.instanceMatrix.needsUpdate = true;
    }

    if (pathOrbRef.current) {
      pathOrbs.forEach((o, i) => {
        dummy.position.set(o.x, 0.22, o.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(0.085);
        dummy.updateMatrix();
        pathOrbRef.current!.setMatrixAt(i, dummy.matrix);
      });
      pathOrbRef.current.instanceMatrix.needsUpdate = true;
    }

    if (grassRef.current) {
      grassBlades.forEach((g, i) => {
        dummy.position.set(g.x, g.y + g.sy * 0.22, g.z);
        dummy.rotation.set(0, g.rot, 0);
        dummy.scale.set(0.24, g.sy, 0.24);
        dummy.updateMatrix();
        grassRef.current!.setMatrixAt(i, dummy.matrix);
      });
      grassRef.current.instanceMatrix.needsUpdate = true;
    }

    if (flowerStemRef.current && flowerHeadRef.current) {
      flowers.forEach((f, i) => {
        dummy.position.set(f.x, f.y + 0.16 * f.s, f.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(0.045, 0.34 * f.s, 0.045);
        dummy.updateMatrix();
        flowerStemRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(f.x, f.y + 0.36 * f.s, f.z);
        dummy.scale.set(0.16 * f.s, 0.11 * f.s, 0.16 * f.s);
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

    if (trunkRef.current && canopyRef.current) {
      const blossomPalette = [
        new THREE.Color("#f5b0cb"),
        new THREE.Color("#fbcfe8"),
        new THREE.Color("#e897b8"),
        new THREE.Color("#fde2e4"),
      ];
      let canopyIndex = 0;
      const clusterOffsets = [
        [0, 3.6, 0, 1.55],
        [1.15, 3.1, 0.65, 1.15],
        [-1.1, 3.2, -0.55, 1.2],
        [0.45, 3.35, -1.1, 1.1],
      ] as const;

      trees.forEach((t, i) => {
        dummy.position.set(t.x, t.y + 1.45 * t.s, t.z);
        dummy.rotation.set(0.05, t.rot, 0.04);
        dummy.scale.set(0.28 * t.s, 2.9 * t.s, 0.28 * t.s);
        dummy.updateMatrix();
        trunkRef.current!.setMatrixAt(i, dummy.matrix);

        clusterOffsets.forEach(([ox, oy, oz, r], cIdx) => {
          const cos = Math.cos(t.rot);
          const sin = Math.sin(t.rot);
          const rx = ox * cos - oz * sin;
          const rz = ox * sin + oz * cos;
          dummy.position.set(t.x + rx * t.s, t.y + oy * t.s, t.z + rz * t.s);
          dummy.rotation.set(0, t.rot + cIdx, 0);
          dummy.scale.set(r * t.s, r * 0.72 * t.s, r * t.s);
          dummy.updateMatrix();
          canopyRef.current!.setMatrixAt(canopyIndex, dummy.matrix);
          canopyRef.current!.setColorAt(
            canopyIndex,
            blossomPalette[(i + cIdx) % blossomPalette.length]
          );
          canopyIndex++;
        });
      });

      trunkRef.current.instanceMatrix.needsUpdate = true;
      canopyRef.current.instanceMatrix.needsUpdate = true;
      if (canopyRef.current.instanceColor) {
        canopyRef.current.instanceColor.needsUpdate = true;
      }
    }
  }, [curbs, pathOrbs, grassBlades, flowers, trees]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    waterMaterial.uniforms.uTime.value = t;

    if (petalRef.current) {
      for (let i = 0; i < petalCount; i++) {
        const p = petalSeeds[i];
        const y = ((p.y - t * p.speedY) % 9.5 + 9.5) % 9.5 + 0.2;
        const x = p.x + Math.sin(t * 0.75 + p.phase) * p.driftX;
        const z = p.z + Math.cos(t * 0.6 + p.phase) * 0.45;
        petalDummy.position.set(x, y, z);
        petalDummy.rotation.set(
          t * 0.9 + p.phase,
          t * 1.1 + p.phase,
          Math.sin(t + p.phase) * 0.6
        );
        petalDummy.scale.set(p.scale, p.scale * 0.25, p.scale * 1.35);
        petalDummy.updateMatrix();
        petalRef.current.setMatrixAt(i, petalDummy.matrix);
      }
      petalRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  const pondX = getPathX(-52) + 12.5;

  return (
    <group>
      {/* Sculpted Rolling Twilight Terrain */}
      <mesh geometry={terrainGeometry} receiveShadow>
        <meshStandardMaterial
          vertexColors
          roughness={0.94}
          metalness={0.02}
        />
      </mesh>

      {/* Tranquil Moonlit Water Pond */}
      <mesh
        position={[pondX, -0.32, -52]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={waterMaterial}
      >
        <circleGeometry args={[12.5, 40]} />
      </mesh>

      {/* Continuous Cobblestone Garden Path */}
      <mesh geometry={pathGeometry} receiveShadow>
        <meshStandardMaterial
          map={cobbleTexture}
          roughness={0.76}
          metalness={0.08}
        />
      </mesh>

      {/* Stone Path Curbs */}
      <instancedMesh ref={curbRef} args={[undefined, undefined, curbs.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#b5a492" roughness={0.85} />
      </instancedMesh>

      {/* Warm Golden Fairy-Light Orbs Lining the Path */}
      <instancedMesh
        ref={pathOrbRef}
        args={[undefined, undefined, pathOrbs.length]}
      >
        <sphereGeometry args={[1, 10, 10]} />
        <meshStandardMaterial
          color="#fff1c4"
          emissive="#f7b955"
          emissiveIntensity={2.4}
          toneMapped={false}
        />
      </instancedMesh>

      {/* Meadow Grass */}
      <instancedMesh
        ref={grassRef}
        args={[undefined, undefined, grassBlades.length]}
      >
        <coneGeometry args={[0.65, 1, 5]} />
        <meshStandardMaterial color="#274038" roughness={0.92} />
      </instancedMesh>

      {/* Romantic Flower Beds */}
      <instancedMesh
        ref={flowerStemRef}
        args={[undefined, undefined, flowers.length]}
      >
        <cylinderGeometry args={[0.4, 0.5, 1, 5]} />
        <meshStandardMaterial color="#2f5242" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={flowerHeadRef}
        args={[undefined, undefined, flowers.length]}
      >
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial
          roughness={0.45}
          emissive="#5c1d3c"
          emissiveIntensity={0.28}
        />
      </instancedMesh>

      {/* Cherry Blossom (Sakura) Trees */}
      <instancedMesh
        ref={trunkRef}
        args={[undefined, undefined, trees.length]}
        castShadow
      >
        <cylinderGeometry args={[0.42, 0.9, 1, 8]} />
        <meshStandardMaterial color="#3c2628" roughness={0.92} />
      </instancedMesh>
      <instancedMesh
        ref={canopyRef}
        args={[undefined, undefined, trees.length * 4]}
        castShadow
      >
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          roughness={0.72}
          emissive="#4a1936"
          emissiveIntensity={0.22}
        />
      </instancedMesh>

      {/* Drifting Falling Sakura & Rose Petals */}
      <instancedMesh ref={petalRef} args={[undefined, undefined, petalCount]}>
        <sphereGeometry args={[1, 6, 6]} />
        <meshStandardMaterial
          color="#fbcfe8"
          emissive="#f472b6"
          emissiveIntensity={0.45}
          roughness={0.4}
        />
      </instancedMesh>

      {/* Ornate Wrought-Iron & Gold Garden Lanterns */}
      {lanterns.map((lantern, idx) => (
        <group
          key={idx}
          position={[lantern.x, 0, lantern.z]}
          rotation={[0, lantern.side > 0 ? Math.PI : 0, 0]}
        >
          {/* Decorative Base */}
          <mesh position={[0, 0.18, 0]}>
            <cylinderGeometry args={[0.14, 0.22, 0.36, 10]} />
            <meshStandardMaterial
              color="#221922"
              metalness={0.65}
              roughness={0.35}
            />
          </mesh>
          {/* Slender Wrought-Iron Post */}
          <mesh position={[0, 1.72, 0]} castShadow>
            <cylinderGeometry args={[0.055, 0.085, 3.1, 8]} />
            <meshStandardMaterial
              color="#261c24"
              metalness={0.65}
              roughness={0.35}
            />
          </mesh>
          {/* Curved Gold-Trimmed Arm */}
          <mesh position={[0.36, 3.16, 0]} rotation={[0, 0, -0.22]}>
            <torusGeometry args={[0.38, 0.032, 8, 16, Math.PI * 0.85]} />
            <meshStandardMaterial
              color="#cfa366"
              metalness={0.75}
              roughness={0.28}
            />
          </mesh>
          {/* Ornate Lantern Crown */}
          <mesh position={[0.7, 2.98, 0]}>
            <coneGeometry args={[0.2, 0.18, 8]} />
            <meshStandardMaterial
              color="#261c24"
              metalness={0.7}
              roughness={0.3}
            />
          </mesh>
          {/* Glowing Warm Glass Lantern */}
          <mesh position={[0.7, 2.74, 0]}>
            <cylinderGeometry args={[0.14, 0.1, 0.32, 8]} />
            <meshStandardMaterial
              color="#fff3cf"
              emissive="#ffbd59"
              emissiveIntensity={2.6}
              toneMapped={false}
            />
          </mesh>
          {/* Soft Volumetric Golden Halo */}
          <mesh position={[0.7, 2.74, 0]}>
            <sphereGeometry args={[0.62, 12, 12]} />
            <meshBasicMaterial
              color="#ffc36e"
              transparent
              opacity={0.14}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
          {lantern.hasPointLight && (
            <pointLight
              position={[0.7, 2.6, 0]}
              color="#ffc474"
              intensity={5.5}
              distance={14}
              decay={2}
            />
          )}
        </group>
      ))}

      {/* Golden Stardust & Fireflies throughout the garden */}
      <Sparkles
        count={160}
        scale={[38, 7, 125]}
        position={[0, 3.2, -40]}
        size={3.2}
        speed={0.35}
        opacity={0.75}
        color="#ffe2a3"
      />
      <Sparkles
        count={80}
        scale={[32, 6, 120]}
        position={[0, 2.8, -42]}
        size={2.6}
        speed={0.25}
        opacity={0.55}
        color="#f9a8d4"
      />
    </group>
  );
}
