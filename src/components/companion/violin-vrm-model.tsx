"use client";

import {
  useEffect,
  useMemo,
  useRef,
} from "react";
import {
  useFrame,
  useLoader,
} from "@react-three/fiber";
import {
  VRMLoaderPlugin,
  VRMUtils,
  type VRM,
} from "@pixiv/three-vrm";
import {
  Euler,
  Group,
  MathUtils,
  Mesh,
  Object3D,
  Quaternion,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

import type {
  CompanionActivity,
} from "@/types/companion";

interface ViolinVrmModelProps {
  modelUrl: string;
  activity: CompanionActivity;
  scale?: number;
  positionY?: number;
  rotationY?: number;
}

interface ViolinBones {
  head: Object3D | null;
  neck: Object3D | null;
  chest: Object3D | null;
  spine: Object3D | null;
  hips: Object3D | null;

  leftUpperArm: Object3D | null;
  rightUpperArm: Object3D | null;

  leftLowerArm: Object3D | null;
  rightLowerArm: Object3D | null;
}

interface BoneRotations {
  head: Quaternion | null;
  neck: Quaternion | null;
  chest: Quaternion | null;
  spine: Quaternion | null;
  hips: Quaternion | null;

  leftUpperArm: Quaternion | null;
  rightUpperArm: Quaternion | null;

  leftLowerArm: Quaternion | null;
  rightLowerArm: Quaternion | null;
}

const temporaryEuler =
  new Euler();

const temporaryOffsetQuaternion =
  new Quaternion();

const temporaryTargetQuaternion =
  new Quaternion();

function getNumberValue(
  value: string | undefined,
  fallback: number,
): number {
  if (!value) {
    return fallback;
  }

  const parsedValue =
    Number(value);

  return Number.isFinite(parsedValue)
    ? parsedValue
    : fallback;
}

function getBlinkValue(
  elapsedTime: number,
): number {
  const blinkCycle =
    elapsedTime % 4.7;

  if (
    blinkCycle < 4.38 ||
    blinkCycle > 4.68
  ) {
    return 0;
  }

  const progress =
    (blinkCycle - 4.38) / 0.3;

  return Math.sin(
    progress * Math.PI,
  );
}

function getMouthValue(
  activity: CompanionActivity,
  elapsedTime: number,
): number {
  if (activity !== "speaking") {
    return 0;
  }

  return (
    0.12 +
    Math.abs(
      Math.sin(
        elapsedTime * 11.5,
      ),
    ) *
      0.68
  );
}

function applyBoneRotation({
  bone,
  baseRotation,
  x,
  y,
  z,
  delta,
  speed = 5,
}: {
  bone: Object3D | null;
  baseRotation: Quaternion | null;

  x: number;
  y: number;
  z: number;

  delta: number;
  speed?: number;
}): void {
  if (!bone || !baseRotation) {
    return;
  }

  temporaryEuler.set(
    x,
    y,
    z,
    "XYZ",
  );

  temporaryOffsetQuaternion.setFromEuler(
    temporaryEuler,
  );

  temporaryTargetQuaternion
    .copy(baseRotation)
    .multiply(
      temporaryOffsetQuaternion,
    );

  const interpolation =
    1 - Math.exp(-delta * speed);

  bone.quaternion.slerp(
    temporaryTargetQuaternion,
    interpolation,
  );
}

export function ViolinVrmModel({
  modelUrl,
  activity,
  scale = 1,
  positionY = -0.95,
  rotationY = 0,
}: ViolinVrmModelProps) {
  const rootReference =
    useRef<Group>(null);

  const gltf = useLoader(
    GLTFLoader,
    modelUrl,
    (loader) => {
      loader.register(
        (parser) =>
          new VRMLoaderPlugin(
            parser,
          ),
      );
    },
  );

  const vrm = useMemo(() => {
    const loadedVrm =
      gltf.userData.vrm as
        | VRM
        | undefined;

    if (!loadedVrm) {
      throw new Error(
        "The selected model is not a valid VRM avatar.",
      );
    }

    return loadedVrm;
  }, [gltf]);

  const bones =
    useMemo<ViolinBones>(
      () => ({
        head:
          vrm.humanoid.getNormalizedBoneNode(
            "head",
          ),

        neck:
          vrm.humanoid.getNormalizedBoneNode(
            "neck",
          ),

        chest:
          vrm.humanoid.getNormalizedBoneNode(
            "chest",
          ),

        spine:
          vrm.humanoid.getNormalizedBoneNode(
            "spine",
          ),

        hips:
          vrm.humanoid.getNormalizedBoneNode(
            "hips",
          ),

        leftUpperArm:
          vrm.humanoid.getNormalizedBoneNode(
            "leftUpperArm",
          ),

        rightUpperArm:
          vrm.humanoid.getNormalizedBoneNode(
            "rightUpperArm",
          ),

        leftLowerArm:
          vrm.humanoid.getNormalizedBoneNode(
            "leftLowerArm",
          ),

        rightLowerArm:
          vrm.humanoid.getNormalizedBoneNode(
            "rightLowerArm",
          ),
      }),
      [vrm],
    );

  const baseRotations =
    useMemo<BoneRotations>(
      () => ({
        head:
          bones.head?.quaternion.clone() ??
          null,

        neck:
          bones.neck?.quaternion.clone() ??
          null,

        chest:
          bones.chest?.quaternion.clone() ??
          null,

        spine:
          bones.spine?.quaternion.clone() ??
          null,

        hips:
          bones.hips?.quaternion.clone() ??
          null,

        leftUpperArm:
          bones.leftUpperArm?.quaternion.clone() ??
          null,

        rightUpperArm:
          bones.rightUpperArm?.quaternion.clone() ??
          null,

        leftLowerArm:
          bones.leftLowerArm?.quaternion.clone() ??
          null,

        rightLowerArm:
          bones.rightLowerArm?.quaternion.clone() ??
          null,
      }),
      [bones],
    );

  const leftArmRestZ =
    getNumberValue(
      process.env
        .NEXT_PUBLIC_VIOLIN_LEFT_ARM_Z,
      -1.08,
    );

  const rightArmRestZ =
    getNumberValue(
      process.env
        .NEXT_PUBLIC_VIOLIN_RIGHT_ARM_Z,
      1.08,
    );

  useEffect(() => {
    VRMUtils.rotateVRM0(vrm);

    vrm.scene.traverse(
      (object) => {
        object.frustumCulled =
          false;

        if (object instanceof Mesh) {
          object.castShadow =
            true;

          object.receiveShadow =
            true;
        }
      },
    );

    vrm.humanoid.resetNormalizedPose();

    return () => {
      vrm.expressionManager?.resetValues();
    };
  }, [vrm]);

  useFrame(
    ({ clock }, delta) => {
      const elapsedTime =
        clock.getElapsedTime();

      const breathing =
        Math.sin(
          elapsedTime * 1.45,
        );

      const slowMovement =
        Math.sin(
          elapsedTime * 0.55,
        );

      if (rootReference.current) {
        rootReference.current.position.y =
          positionY +
          breathing * 0.012;

        rootReference.current.rotation.y =
          rotationY +
          slowMovement * 0.018;
      }

      const headX =
        activity === "listening"
          ? -0.09
          : activity === "thinking"
            ? 0.045
            : activity === "speaking"
              ? -0.015
              : 0;

      const headY =
        activity === "thinking"
          ? Math.sin(
              elapsedTime * 0.85,
            ) * 0.055
          : activity === "speaking"
            ? Math.sin(
                elapsedTime * 1.2,
              ) * 0.025
            : 0;

      const headZ =
        activity === "listening"
          ? 0.09
          : activity === "thinking"
            ? Math.sin(
                elapsedTime * 0.9,
              ) * 0.045
            : Math.sin(
                elapsedTime * 0.45,
              ) * 0.01;

      applyBoneRotation({
        bone: bones.head,
        baseRotation:
          baseRotations.head,

        x: headX,
        y: headY,
        z: headZ,

        delta,
        speed: 5,
      });

      applyBoneRotation({
        bone: bones.neck,
        baseRotation:
          baseRotations.neck,

        x:
          activity === "listening"
            ? -0.025
            : 0,

        y:
          activity === "thinking"
            ? slowMovement * 0.025
            : 0,

        z: 0,
        delta,
        speed: 4,
      });

      applyBoneRotation({
        bone: bones.chest,
        baseRotation:
          baseRotations.chest,

        x: breathing * 0.012,
        y: slowMovement * 0.018,
        z: 0,

        delta,
        speed: 3,
      });

      applyBoneRotation({
        bone: bones.spine,
        baseRotation:
          baseRotations.spine,

        x: breathing * 0.008,
        y: -slowMovement * 0.012,
        z: 0,

        delta,
        speed: 3,
      });

      applyBoneRotation({
        bone: bones.hips,
        baseRotation:
          baseRotations.hips,

        x: 0,
        y: slowMovement * 0.012,
        z: 0,

        delta,
        speed: 3,
      });

      const speakingArmMovement =
        activity === "speaking"
          ? Math.sin(
              elapsedTime * 4.2,
            ) * 0.12
          : 0;

      const listeningArmMovement =
        activity === "listening"
          ? 0.08
          : 0;

      const thinkingArmMovement =
        activity === "thinking"
          ? Math.sin(
              elapsedTime * 1.1,
            ) * 0.025
          : 0;

      applyBoneRotation({
        bone:
          bones.leftUpperArm,

        baseRotation:
          baseRotations.leftUpperArm,

        x:
          activity === "speaking"
            ? 0.06
            : 0.02,

        y: 0,

        z:
          leftArmRestZ +
          speakingArmMovement +
          listeningArmMovement +
          thinkingArmMovement,

        delta,
        speed: 5,
      });

      applyBoneRotation({
        bone:
          bones.rightUpperArm,

        baseRotation:
          baseRotations.rightUpperArm,

        x:
          activity === "speaking"
            ? 0.06
            : 0.02,

        y: 0,

        z:
          rightArmRestZ -
          speakingArmMovement -
          listeningArmMovement -
          thinkingArmMovement,

        delta,
        speed: 5,
      });

      applyBoneRotation({
        bone:
          bones.leftLowerArm,

        baseRotation:
          baseRotations.leftLowerArm,

        x:
          activity === "speaking"
            ? -0.08 -
              Math.abs(
                speakingArmMovement,
              ) *
                0.35
            : -0.035,

        y: 0,
        z: 0,

        delta,
        speed: 5,
      });

      applyBoneRotation({
        bone:
          bones.rightLowerArm,

        baseRotation:
          baseRotations.rightLowerArm,

        x:
          activity === "speaking"
            ? -0.08 -
              Math.abs(
                speakingArmMovement,
              ) *
                0.35
            : -0.035,

        y: 0,
        z: 0,

        delta,
        speed: 5,
      });

      const blinkValue =
        getBlinkValue(
          elapsedTime,
        );

      const mouthValue =
        getMouthValue(
          activity,
          elapsedTime,
        );

      vrm.expressionManager?.setValue(
        "blink",
        blinkValue,
      );

      vrm.expressionManager?.setValue(
        "aa",
        mouthValue,
      );

      vrm.update(delta);
    },
  );

  return (
    <group
      ref={rootReference}
      position={[
        0,
        positionY,
        0,
      ]}
      rotation={[
        0,
        rotationY,
        0,
      ]}
      scale={scale}
    >
      <primitive
        object={vrm.scene}
      />
    </group>
  );
}