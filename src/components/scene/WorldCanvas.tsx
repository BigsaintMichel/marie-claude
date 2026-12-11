"use client";

import { MutableRefObject, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { MEMORY_STEPS, SPAWN_POSITION } from "@/lib/memories";
import { TwilightSky } from "./TwilightSky";
import { EnvironmentWorld } from "./EnvironmentWorld";
import { MemoryArch } from "./MemoryArch";
import { Character, InputVector } from "./Character";
import { CameraRig } from "./CameraRig";

interface WorldCanvasProps {
  unlocked: boolean;
  nearbyStepId: number | null;
  activeStepId: number | null;
  visitedSteps: number[];
  inputRef: MutableRefObject<InputVector>;
  onNearbyStepChange: (stepId: number | null) => void;
  onSelectStep: (stepId: number) => void;
}

export function WorldCanvas({
  unlocked,
  nearbyStepId,
  activeStepId,
  visitedSteps,
  inputRef,
  onNearbyStepChange,
  onSelectStep,
}: WorldCanvasProps) {
  const playerPosRef = useRef(
    new THREE.Vector3(SPAWN_POSITION[0], SPAWN_POSITION[1], SPAWN_POSITION[2])
  );

  return (
    <div className="fixed inset-0 z-0">
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ fov: 48, near: 0.1, far: 320, position: [12, 8.5, 16] }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.12,
        }}
      >
        <fog attach="fog" args={["#1c0f2e", 24, 125]} />

        {/* Layered Twilight + Moonlight + Warm Romantic Fill */}
        <ambientLight intensity={0.42} color="#c9b1e6" />
        <hemisphereLight args={["#d68cb8", "#172026", 0.72]} />
        <directionalLight
          position={[-12, 32, -55]}
          intensity={1.15}
          color="#ffe6cc"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={175}
          shadow-camera-left={-38}
          shadow-camera-right={38}
          shadow-camera-top={38}
          shadow-camera-bottom={-38}
        />
        <directionalLight
          position={[18, 12, 20]}
          intensity={0.35}
          color="#f4a8c4"
        />

        <TwilightSky />
        <EnvironmentWorld />

        {MEMORY_STEPS.map((step) => (
          <MemoryArch
            key={step.id}
            step={step}
            isNearby={nearbyStepId === step.id}
            isVisited={visitedSteps.includes(step.id)}
            onSelect={onSelectStep}
          />
        ))}

        <Character
          unlocked={unlocked}
          modalOpen={activeStepId !== null}
          inputRef={inputRef}
          playerPosRef={playerPosRef}
          onNearbyStepChange={onNearbyStepChange}
        />

        <CameraRig
          unlocked={unlocked}
          nearbyStepId={nearbyStepId}
          activeStepId={activeStepId}
          playerPosRef={playerPosRef}
        />
      </Canvas>
    </div>
  );
}
