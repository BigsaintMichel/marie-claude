"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Stars } from "@react-three/drei";
import * as THREE from "three";

const SKY_VERTEX_SHADER = `
  varying vec3 vWorldPosition;
  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPosition = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

const SKY_FRAGMENT_SHADER = `
  uniform vec3 uZenithColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uRoseGlow;
  uniform vec3 uGoldGlow;
  varying vec3 vWorldPosition;

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);

    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.28, h));
    col = mix(col, uZenithColor, smoothstep(0.22, 0.78, h));

    // Romantic twilight rose-gold glow toward the horizon ahead (-Z)
    float forwardBias = smoothstep(-0.4, 1.0, -dir.z);
    float horizonRose = exp(-h * 5.2) * forwardBias;
    float horizonGold = exp(-h * 11.0) * pow(forwardBias, 2.0);
    col += uRoseGlow * horizonRose * 0.42;
    col += uGoldGlow * horizonGold * 0.36;

    // Subtle starry nebula band arching overhead
    float band = exp(-pow((dir.x * 0.55 + dir.y * 0.8 - 0.35) * 4.0, 2.0));
    col += vec3(0.24, 0.12, 0.32) * band * smoothstep(0.1, 0.5, h) * 0.35;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function TwilightSky() {
  const haloInnerRef = useRef<THREE.Mesh>(null);
  const haloOuterRef = useRef<THREE.Mesh>(null);

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uZenithColor: { value: new THREE.Color("#060818") },
          uMidColor: { value: new THREE.Color("#211138") },
          uHorizonColor: { value: new THREE.Color("#632b54") },
          uRoseGlow: { value: new THREE.Color("#d86c8f") },
          uGoldGlow: { value: new THREE.Color("#f6b98e") },
        },
      }),
    []
  );

  // Distant mountain silhouette ring around the horizon
  const mountainGeometry = useMemo(() => {
    const geom = new THREE.CylinderGeometry(165, 172, 34, 64, 1, true);
    const pos = geom.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      if (y > 0) {
        const x = pos.getX(i);
        const z = pos.getZ(i);
        const angle = Math.atan2(z, x);
        const ridge =
          Math.sin(angle * 5) * 7.5 +
          Math.cos(angle * 11 + 1.2) * 4.2 +
          Math.sin(angle * 19) * 2.1;
        pos.setY(i, 6 + Math.max(0, ridge));
      } else {
        pos.setY(i, -12);
      }
    }
    geom.computeVertexNormals();
    return geom;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (haloInnerRef.current) {
      haloInnerRef.current.scale.setScalar(1 + Math.sin(t * 0.7) * 0.03);
    }
    if (haloOuterRef.current) {
      haloOuterRef.current.scale.setScalar(1 + Math.cos(t * 0.5) * 0.05);
    }
  });

  return (
    <group>
      {/* Gradient Twilight Sky Dome */}
      <mesh material={skyMaterial}>
        <sphereGeometry args={[240, 36, 28]} />
      </mesh>

      {/* Distant Mountain Horizon Silhouette */}
      <mesh geometry={mountainGeometry} position={[0, 4, -40]}>
        <meshBasicMaterial
          color="#160c26"
          side={THREE.BackSide}
          fog={true}
        />
      </mesh>

      {/* Rich Starfield */}
      <Stars
        radius={140}
        depth={60}
        count={3200}
        factor={4.2}
        saturation={0.4}
        fade
        speed={0.5}
      />

      {/* Luminous Romantic Full Moon over the Final Pavilion */}
      <group position={[-10, 42, -165]}>
        <mesh>
          <sphereGeometry args={[8.5, 32, 32]} />
          <meshBasicMaterial color="#fff7e6" fog={false} />
        </mesh>
        <mesh ref={haloInnerRef}>
          <sphereGeometry args={[13.5, 24, 24]} />
          <meshBasicMaterial
            color="#f8d2a6"
            transparent
            opacity={0.18}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
        <mesh ref={haloOuterRef}>
          <sphereGeometry args={[23, 24, 24]} />
          <meshBasicMaterial
            color="#e79ab5"
            transparent
            opacity={0.075}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      </group>
    </group>
  );
}
