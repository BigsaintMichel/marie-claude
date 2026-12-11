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
  uniform vec3 uTopColor;
  uniform vec3 uMidColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uWarmGlow;
  varying vec3 vWorldPosition;

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, 0.0, 1.0);

    vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.34, h));
    col = mix(col, uTopColor, smoothstep(0.28, 0.85, h));

    // Soft rose-gold horizon warmth toward the gazebo (-Z)
    float forwardBias = smoothstep(-0.3, 1.0, -dir.z);
    float horizonBand = exp(-h * 7.5) * forwardBias;
    col += uWarmGlow * horizonBand * 0.42;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function TwilightSky() {
  const moonHaloRef = useRef<THREE.Mesh>(null);

  const skyMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VERTEX_SHADER,
        fragmentShader: SKY_FRAGMENT_SHADER,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTopColor: { value: new THREE.Color("#090d24") },
          uMidColor: { value: new THREE.Color("#2b1848") },
          uHorizonColor: { value: new THREE.Color("#7c3d68") },
          uWarmGlow: { value: new THREE.Color("#f7a98d") },
        },
      }),
    []
  );

  useFrame(({ clock }) => {
    if (moonHaloRef.current) {
      const s = 1 + Math.sin(clock.elapsedTime * 0.6) * 0.04;
      moonHaloRef.current.scale.setScalar(s);
    }
  });

  return (
    <group>
      {/* Gradient Twilight Sky Dome */}
      <mesh material={skyMaterial}>
        <sphereGeometry args={[220, 32, 24]} />
      </mesh>

      {/* Starry Night */}
      <Stars
        radius={130}
        depth={55}
        count={2400}
        factor={3.8}
        saturation={0.35}
        fade
        speed={0.6}
      />

      {/* Luminous Warm Moon over the final gazebo */}
      <group position={[-12, 46, -155]}>
        <mesh>
          <sphereGeometry args={[7.5, 24, 24]} />
          <meshBasicMaterial color="#fff3dc" fog={false} />
        </mesh>
        <mesh ref={moonHaloRef}>
          <sphereGeometry args={[12.5, 24, 24]} />
          <meshBasicMaterial
            color="#f8c89c"
            transparent
            opacity={0.14}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
          />
        </mesh>
      </group>
    </group>
  );
}
