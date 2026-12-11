"use client";

import { MutableRefObject, useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import gsap from "gsap";
import * as THREE from "three";
import { MEMORY_STEPS, SPAWN_POSITION } from "@/lib/memories";

interface CameraRigProps {
  unlocked: boolean;
  nearbyStepId: number | null;
  activeStepId: number | null;
  playerPosRef: MutableRefObject<THREE.Vector3>;
}

export function CameraRig({
  unlocked,
  nearbyStepId,
  activeStepId,
  playerPosRef,
}: CameraRigProps) {
  const { camera } = useThree();

  const isDivingRef = useRef(false);
  const hasUnlockedRef = useRef(false);
  const lookAtCurrent = useRef(new THREE.Vector3(0, 1.5, 4));
  const camOffset = useRef({ x: 0, y: 4.3, z: 7.4 });

  // GSAP dive transition when unlocked
  useEffect(() => {
    if (unlocked && !hasUnlockedRef.current) {
      hasUnlockedRef.current = true;
      isDivingRef.current = true;

      const targetPos = {
        x: playerPosRef.current.x + camOffset.current.x,
        y: playerPosRef.current.y + camOffset.current.y,
        z: playerPosRef.current.z + camOffset.current.z,
      };

      gsap.to(camera.position, {
        x: targetPos.x,
        y: targetPos.y,
        z: targetPos.z,
        duration: 2.1,
        ease: "power3.inOut",
        onComplete: () => {
          isDivingRef.current = false;
        },
      });
    }
  }, [unlocked, camera, playerPosRef]);

  // GSAP poetic framing when approaching or viewing a memory milestone
  useEffect(() => {
    if (!unlocked) return;

    const focusId = activeStepId ?? nearbyStepId;
    if (focusId !== null) {
      const step = MEMORY_STEPS[focusId];
      const isGazebo = Boolean(step?.isGazebo);
      gsap.to(camOffset.current, {
        x: isGazebo ? 2.6 : 1.8,
        y: isGazebo ? 4.8 : 3.5,
        z: isGazebo ? 8.6 : 6.1,
        duration: 1.15,
        ease: "power2.out",
        overwrite: "auto",
      });
    } else {
      gsap.to(camOffset.current, {
        x: 0,
        y: 4.3,
        z: 7.4,
        duration: 1.1,
        ease: "power2.out",
        overwrite: "auto",
      });
    }
  }, [unlocked, nearbyStepId, activeStepId]);

  useFrame(({ clock }, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    // Pre-unlock: gentle romantic orbit over the illuminated path
    if (!unlocked) {
      const t = clock.elapsedTime * 0.16;
      camera.position.set(
        Math.sin(t) * 14 + SPAWN_POSITION[0],
        8.5 + Math.sin(t * 1.4) * 1.1,
        Math.cos(t) * 12 + 4
      );
      camera.lookAt(0, 2.2, -16);
      return;
    }

    const player = playerPosRef.current;

    if (!isDivingRef.current) {
      const desiredX = player.x + camOffset.current.x;
      const desiredY = player.y + camOffset.current.y;
      const desiredZ = player.z + camOffset.current.z;

      const smooth = 1 - Math.exp(-4.5 * delta);
      camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredX, smooth);
      camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredY, smooth);
      camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, smooth);
    }

    const focusStepId = activeStepId ?? nearbyStepId;
    const focusStep = focusStepId !== null ? MEMORY_STEPS[focusStepId] : null;

    const targetLookX = focusStep
      ? THREE.MathUtils.lerp(player.x, focusStep.position[0], 0.35)
      : player.x;
    const targetLookY = focusStep?.isGazebo ? 2.3 : 1.55;
    const targetLookZ = focusStep
      ? THREE.MathUtils.lerp(player.z - 2.5, focusStep.position[2], 0.45)
      : player.z - 3.0;

    const lookSmooth = 1 - Math.exp(-5.5 * delta);
    lookAtCurrent.current.x = THREE.MathUtils.lerp(
      lookAtCurrent.current.x,
      targetLookX,
      lookSmooth
    );
    lookAtCurrent.current.y = THREE.MathUtils.lerp(
      lookAtCurrent.current.y,
      targetLookY,
      lookSmooth
    );
    lookAtCurrent.current.z = THREE.MathUtils.lerp(
      lookAtCurrent.current.z,
      targetLookZ,
      lookSmooth
    );

    camera.lookAt(lookAtCurrent.current);
  });

  return null;
}
