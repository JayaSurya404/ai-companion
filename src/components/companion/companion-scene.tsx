"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import {
  ContactShadows,
  Html,
  OrbitControls,
} from "@react-three/drei";

import { CompanionModelErrorBoundary } from "@/components/companion/companion-model-error-boundary";
import { ViolinPremiumAvatar } from "@/components/companion/violin-premium-avatar";
import type { CompanionActivity } from "@/types/companion";

interface CompanionSceneProps {
  activity: CompanionActivity;
}

function readNumber(
  value: string | undefined,
  fallback: number,
): number {
  if (!value?.trim()) {
    return fallback;
  }

  const parsedValue = Number(value);

  return Number.isFinite(parsedValue)
    ? parsedValue
    : fallback;
}

function ModelLoadingFallback() {
  return (
    <Html center>
      <div className="w-56 rounded-3xl border border-white/10 bg-slate-950/90 p-5 text-center text-white shadow-2xl backdrop-blur-2xl">
        <div className="mx-auto size-9 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />

        <p className="mt-4 text-sm font-semibold">
          Preparing Violin...
        </p>

        <p className="mt-2 text-[11px] leading-5 text-slate-500">
          Loading the premium anime companion
        </p>
      </div>
    </Html>
  );
}

export function CompanionScene({
  activity,
}: CompanionSceneProps) {
  const modelUrl =
    process.env.NEXT_PUBLIC_COMPANION_MODEL_URL?.trim() ||
    "/models/violin-premium.vrm";

  /*
   * Character configuration
   */
  const modelScale = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_MODEL_SCALE,
    1.22,
  );

  const modelPositionY = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_MODEL_POSITION_Y,
    -0.12,
  );

  const modelRotationY = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_MODEL_ROTATION_Y,
    0,
  );

  /*
   * Camera configuration
   */
  const cameraY = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_CAMERA_Y,
    0.95,
  );

  const cameraZ = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_CAMERA_Z,
    3.75,
  );

  const cameraTargetY = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_CAMERA_TARGET_Y,
    0.85,
  );

  const cameraFov = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_CAMERA_FOV,
    28,
  );

  /*
   * Shadow position follows the character position.
   */
  const shadowPositionY = modelPositionY - 0.94;

  return (
    <Canvas
      shadows
      dpr={[1, 1.65]}
      camera={{
        position: [0, cameraY, cameraZ],
        fov: cameraFov,
        near: 0.1,
        far: 100,
      }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(0x000000, 0);
      }}
    >
      {/* Soft general lighting */}
      <ambientLight intensity={1.45} />

      <hemisphereLight
        intensity={1.15}
        color="#fff7ed"
        groundColor="#312e81"
      />

      {/* Main warm light */}
      <directionalLight
        castShadow
        position={[3.4, 5.8, 4.2]}
        intensity={2.15}
        color="#fff7ed"
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0001}
      />

      {/* Purple fill light */}
      <directionalLight
        position={[-3.6, 3.1, 2.4]}
        intensity={1.15}
        color="#c4b5fd"
      />

      {/* Pink back light */}
      <pointLight
        position={[0, 2.2, -1.8]}
        intensity={1.8}
        color="#f9a8d4"
      />

      {/* Cyan side light */}
      <pointLight
        position={[2.6, 0.8, 1.8]}
        intensity={1}
        color="#67e8f9"
      />

      {/* Soft face light */}
      <spotLight
        position={[0, 3.8, 4]}
        target-position={[0, 1.2, 0]}
        angle={0.5}
        penumbra={0.9}
        intensity={1.25}
        color="#ffffff"
      />

      <CompanionModelErrorBoundary resetKey={modelUrl}>
        <Suspense fallback={<ModelLoadingFallback />}>
          <ViolinPremiumAvatar
            modelUrl={modelUrl}
            activity={activity}
            scale={modelScale}
            positionY={modelPositionY}
            rotationY={modelRotationY}
          />
        </Suspense>
      </CompanionModelErrorBoundary>

      {/* Soft floor shadow only — no glowing plate */}
      <ContactShadows
        position={[0, shadowPositionY, 0]}
        opacity={0.2}
        scale={3.2}
        blur={4}
        far={4}
        resolution={256}
        frames={1}
        color="#120d2d"
      />

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom
        enableRotate
        minDistance={3}
        maxDistance={5}
        minPolarAngle={Math.PI / 2.85}
        maxPolarAngle={Math.PI / 1.8}
        target={[0, cameraTargetY, 0]}
        autoRotate={false}
        enableDamping
        dampingFactor={0.08}
        rotateSpeed={0.55}
        zoomSpeed={0.7}
      />
    </Canvas>
  );
}