"use client";

import {
  Suspense,
} from "react";
import {
  Canvas,
} from "@react-three/fiber";
import {
  ContactShadows,
  Html,
  OrbitControls,
  Sparkles,
} from "@react-three/drei";

import { CompanionModelErrorBoundary } from "@/components/companion/companion-model-error-boundary";
import { RealAnimeModel } from "@/components/companion/real-anime-model";
import type {
  CompanionActivity,
} from "@/types/companion";

interface CompanionSceneProps {
  activity: CompanionActivity;
}

function readNumberSetting(
  value: string | undefined,
  fallback: number,
): number {
  if (!value) {
    return fallback;
  }

  const parsedValue =
    Number(value);

  return Number.isFinite(
    parsedValue,
  )
    ? parsedValue
    : fallback;
}

function ModelLoadingFallback() {
  return (
    <Html center>
      <div className="w-56 rounded-3xl border border-white/10 bg-slate-950/90 p-5 text-center text-white shadow-2xl backdrop-blur-2xl">
        <div className="mx-auto size-9 animate-spin rounded-full border-2 border-violet-300/20 border-t-violet-300" />

        <p className="mt-4 text-sm font-semibold">
          Loading Violin…
        </p>

        <p className="mt-2 text-[11px] text-slate-500">
          Preparing the anime
          character
        </p>
      </div>
    </Html>
  );
}

function ActivityAura({
  activity,
}: CompanionSceneProps) {
  const auraColor =
    activity === "listening"
      ? "#22d3ee"
      : activity === "thinking"
        ? "#f59e0b"
        : activity === "speaking"
          ? "#f472b6"
          : activity === "error"
            ? "#ef4444"
            : "#8b5cf6";

  return (
    <>
      <pointLight
        position={[
          0,
          1.4,
          -1.2,
        ]}
        intensity={
          activity ===
          "speaking"
            ? 3
            : 2
        }
        color={auraColor}
      />

      <mesh
        position={[
          0,
          -0.98,
          0,
        ]}
        rotation={[
          -Math.PI / 2,
          0,
          0,
        ]}
      >
        <torusGeometry
          args={[
            0.92,
            0.025,
            16,
            96,
          ]}
        />

        <meshStandardMaterial
          color={auraColor}
          emissive={auraColor}
          emissiveIntensity={2}
          transparent
          opacity={0.75}
        />
      </mesh>
    </>
  );
}

export function CompanionScene({
  activity,
}: CompanionSceneProps) {
  const modelUrl =
    process.env
      .NEXT_PUBLIC_COMPANION_MODEL_URL
      ?.trim() ||
    "/models/violin.vrm";

  const modelScale =
    readNumberSetting(
      process.env
        .NEXT_PUBLIC_COMPANION_MODEL_SCALE,
      1.1,
    );

  const modelPositionY =
    readNumberSetting(
      process.env
        .NEXT_PUBLIC_COMPANION_MODEL_POSITION_Y,
      -0.95,
    );

  const modelRotationY =
    readNumberSetting(
      process.env
        .NEXT_PUBLIC_COMPANION_MODEL_ROTATION_Y,
      0,
    );

  return (
    <Canvas
      shadows
      dpr={[
        1,
        1.65,
      ]}
      camera={{
        position: [
          0,
          0.35,
          4.8,
        ],

        fov: 32,
        near: 0.1,
        far: 100,
      }}
      gl={{
        antialias: true,
        alpha: true,

        powerPreference:
          "high-performance",
      }}
    >
      <color
        attach="background"
        args={[
          "#020617",
        ]}
      />

      <fog
        attach="fog"
        args={[
          "#020617",
          8,
          17,
        ]}
      />

      <ambientLight
        intensity={1.3}
      />

      <hemisphereLight
        intensity={1.15}
        color="#f5d0fe"
        groundColor="#111827"
      />

      <directionalLight
        castShadow
        position={[
          4,
          6,
          4,
        ]}
        intensity={2}
        color="#f5f3ff"
        shadow-mapSize={[
          1024,
          1024,
        ]}
      />

      <directionalLight
        position={[
          -4,
          2.5,
          3,
        ]}
        intensity={1.3}
        color="#67e8f9"
      />

      <spotLight
        position={[
          0,
          5,
          3.5,
        ]}
        angle={0.5}
        penumbra={0.85}
        intensity={2.4}
        color="#ffffff"
      />

      <Sparkles
        count={75}
        scale={[
          7,
          4.5,
          4,
        ]}
        size={2}
        speed={0.3}
        opacity={0.55}
        color="#c4b5fd"
      />

      <ActivityAura
        activity={activity}
      />

      <CompanionModelErrorBoundary
        resetKey={modelUrl}
      >
        <Suspense
          fallback={
            <ModelLoadingFallback />
          }
        >
          <RealAnimeModel
            modelUrl={modelUrl}
            activity={activity}
            scale={modelScale}
            positionY={
              modelPositionY
            }
            rotationY={
              modelRotationY
            }
          />
        </Suspense>
      </CompanionModelErrorBoundary>

      <ContactShadows
        position={[
          0,
          -1.02,
          0,
        ]}
        opacity={0.5}
        scale={4.5}
        blur={2.5}
        far={4}
        resolution={256}
        frames={1}
        color="#000000"
      />

      <OrbitControls
        makeDefault
        enablePan={false}
        enableZoom
        minDistance={3.8}
        maxDistance={6.5}
        minPolarAngle={
          Math.PI / 2.7
        }
        maxPolarAngle={
          Math.PI / 1.75
        }
        target={[
          0,
          0,
          0,
        ]}
        autoRotate={
          activity === "idle"
        }
        autoRotateSpeed={0.25}
      />
    </Canvas>
  );
}