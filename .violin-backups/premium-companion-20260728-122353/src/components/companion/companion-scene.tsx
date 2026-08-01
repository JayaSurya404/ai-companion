"use client";

import { Suspense } from "react";
import { Canvas } from "@react-three/fiber";
import { ContactShadows, Html, OrbitControls } from "@react-three/drei";

import { CompanionModelErrorBoundary } from "@/components/companion/companion-model-error-boundary";
import { ViolinPremiumAvatar } from "@/components/companion/violin-premium-avatar";
import type { CompanionActivity } from "@/types/companion";

interface CompanionSceneProps {
  activity: CompanionActivity;
}

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function ModelLoadingFallback() {
  return (
    <Html center>
      <div className="w-56 rounded-3xl border border-white/10 bg-slate-950/90 p-5 text-center text-white shadow-2xl backdrop-blur-2xl">
        <div className="mx-auto size-9 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />
        <p className="mt-4 text-sm font-semibold">Preparing Violin...</p>
        <p className="mt-2 text-[11px] text-slate-500">
          Loading the premium anime companion
        </p>
      </div>
    </Html>
  );
}

export function CompanionScene({ activity }: CompanionSceneProps) {
  const modelUrl =
    process.env.NEXT_PUBLIC_COMPANION_MODEL_URL?.trim() ||
    "/models/violin-premium.vrm";

  const scale = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_MODEL_SCALE,
    1.06,
  );

  const positionY = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_MODEL_POSITION_Y,
    -1.04,
  );

  const rotationY = readNumber(
    process.env.NEXT_PUBLIC_COMPANION_MODEL_ROTATION_Y,
    0,
  );

  return (
    <Canvas
      shadows
      dpr={[1, 1.65]}
      camera={{
        position: [0, 0.82, 3.25],
        fov: 30,
        near: 0.1,
        far: 100,
      }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      }}
    >
      <ambientLight intensity={1.65} />

      <hemisphereLight
        intensity={1.25}
        color="#fff7ed"
        groundColor="#312e81"
      />

      <directionalLight
        castShadow
        position={[3.2, 5.5, 4]}
        intensity={2.35}
        color="#fff7ed"
        shadow-mapSize={[1024, 1024]}
      />

      <directionalLight
        position={[-3.5, 2.8, 2.2]}
        intensity={1.25}
        color="#c4b5fd"
      />

      <pointLight position={[0, 1.8, -1.8]} intensity={2} color="#f9a8d4" />
      <pointLight position={[2.4, 0.2, 1.2]} intensity={1.2} color="#67e8f9" />

      <CompanionModelErrorBoundary resetKey={modelUrl}>
        <Suspense fallback={<ModelLoadingFallback />}>
          <ViolinPremiumAvatar
            modelUrl={modelUrl}
            activity={activity}
            scale={scale}
            positionY={positionY}
            rotationY={rotationY}
          />
        </Suspense>
      </CompanionModelErrorBoundary>

      <ContactShadows
        position={[0, -1.08, 0]}
        opacity={0.26}
        scale={3.5}
        blur={3.5}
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
        minDistance={2.75}
        maxDistance={4.6}
        minPolarAngle={Math.PI / 2.9}
        maxPolarAngle={Math.PI / 1.78}
        target={[0, 0.75, 0]}
        autoRotate={false}
      />
    </Canvas>
  );
}
