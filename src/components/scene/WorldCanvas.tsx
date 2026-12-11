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
        camera={{ fov: 50, near: 0.1, far: 300, position: [12, 8.5, 16] }}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <fog attach="fog" args={["#231538", 22, 115]} />

        {/* Cozy Twilight Lighting */}
        <ambientLight intensity={0.48} color="#cbb6e8" />
        <hemisphereLight args={["#c788b8", "#1d2629", 0.65]} />
        <directionalLight
          position={[-14, 28, -40]}
          intensity={0.95}
          color="#ffe0c2"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-near={1}
          shadow-camera-far={160}
          shadow-camera-left={-35}
          shadow-camera-right={35}
          shadow-camera-top={35}
          shadow-camera-bottom={-35}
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
