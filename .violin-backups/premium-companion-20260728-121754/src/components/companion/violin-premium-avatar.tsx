"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useLoader } from "@react-three/fiber";
import {
  VRMExpressionPresetName,
  VRMHumanBoneName,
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

import type { CompanionActivity } from "@/types/companion";

interface ViolinPremiumAvatarProps {
  modelUrl: string;
  activity: CompanionActivity;
  scale: number;
  positionY: number;
  rotationY: number;
}

interface AvatarBones {
  hips: Object3D | null;
  spine: Object3D | null;
  chest: Object3D | null;
  upperChest: Object3D | null;
  neck: Object3D | null;
  head: Object3D | null;
  leftShoulder: Object3D | null;
  rightShoulder: Object3D | null;
  leftUpperArm: Object3D | null;
  rightUpperArm: Object3D | null;
  leftLowerArm: Object3D | null;
  rightLowerArm: Object3D | null;
  leftHand: Object3D | null;
  rightHand: Object3D | null;
  leftUpperLeg: Object3D | null;
  rightUpperLeg: Object3D | null;
  leftLowerLeg: Object3D | null;
  rightLowerLeg: Object3D | null;
}

type BasePose = Record<keyof AvatarBones, Quaternion | null>;

const offsetEuler = new Euler();
const offsetQuaternion = new Quaternion();
const targetQuaternion = new Quaternion();

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function applyBoneRotation({
  bone,
  base,
  x,
  y,
  z,
  delta,
  speed = 5,
}: {
  bone: Object3D | null;
  base: Quaternion | null;
  x: number;
  y: number;
  z: number;
  delta: number;
  speed?: number;
}): void {
  if (!bone || !base) {
    return;
  }

  offsetEuler.set(x, y, z, "XYZ");
  offsetQuaternion.setFromEuler(offsetEuler);
  targetQuaternion.copy(base).multiply(offsetQuaternion);

  bone.quaternion.slerp(
    targetQuaternion,
    1 - Math.exp(-delta * speed),
  );
}

function getBlinkValue(elapsed: number): number {
  const cycle = elapsed % 4.8;

  if (cycle < 4.48 || cycle > 4.78) {
    return 0;
  }

  return Math.sin(((cycle - 4.48) / 0.3) * Math.PI);
}

function getMouthValue(
  activity: CompanionActivity,
  elapsed: number,
): number {
  if (activity !== "speaking") {
    return 0;
  }

  return 0.12 + Math.abs(Math.sin(elapsed * 11.5)) * 0.68;
}

function cloneBasePose(bones: AvatarBones): BasePose {
  return {
    hips: bones.hips?.quaternion.clone() ?? null,
    spine: bones.spine?.quaternion.clone() ?? null,
    chest: bones.chest?.quaternion.clone() ?? null,
    upperChest: bones.upperChest?.quaternion.clone() ?? null,
    neck: bones.neck?.quaternion.clone() ?? null,
    head: bones.head?.quaternion.clone() ?? null,
    leftShoulder: bones.leftShoulder?.quaternion.clone() ?? null,
    rightShoulder: bones.rightShoulder?.quaternion.clone() ?? null,
    leftUpperArm: bones.leftUpperArm?.quaternion.clone() ?? null,
    rightUpperArm: bones.rightUpperArm?.quaternion.clone() ?? null,
    leftLowerArm: bones.leftLowerArm?.quaternion.clone() ?? null,
    rightLowerArm: bones.rightLowerArm?.quaternion.clone() ?? null,
    leftHand: bones.leftHand?.quaternion.clone() ?? null,
    rightHand: bones.rightHand?.quaternion.clone() ?? null,
    leftUpperLeg: bones.leftUpperLeg?.quaternion.clone() ?? null,
    rightUpperLeg: bones.rightUpperLeg?.quaternion.clone() ?? null,
    leftLowerLeg: bones.leftLowerLeg?.quaternion.clone() ?? null,
    rightLowerLeg: bones.rightLowerLeg?.quaternion.clone() ?? null,
  };
}

export function ViolinPremiumAvatar({
  modelUrl,
  activity,
  scale,
  positionY,
  rotationY,
}: ViolinPremiumAvatarProps) {
  const rootReference = useRef<Group>(null);
  const basePoseReference = useRef<BasePose | null>(null);

  const gltf = useLoader(GLTFLoader, modelUrl, (loader) => {
    loader.register((parser) => new VRMLoaderPlugin(parser));
  });

  const vrm = useMemo(() => {
    const loadedVrm = gltf.userData.vrm as VRM | undefined;

    if (!loadedVrm) {
      throw new Error("The selected file is not a valid VRM avatar.");
    }

    return loadedVrm;
  }, [gltf]);

  const bones = useMemo<AvatarBones>(
    () => ({
      hips: vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Hips),
      spine: vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Spine),
      chest: vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Chest),
      upperChest: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.UpperChest,
      ),
      neck: vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Neck),
      head: vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.Head),
      leftShoulder: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.LeftShoulder,
      ),
      rightShoulder: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.RightShoulder,
      ),
      leftUpperArm: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.LeftUpperArm,
      ),
      rightUpperArm: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.RightUpperArm,
      ),
      leftLowerArm: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.LeftLowerArm,
      ),
      rightLowerArm: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.RightLowerArm,
      ),
      leftHand: vrm.humanoid.getNormalizedBoneNode(VRMHumanBoneName.LeftHand),
      rightHand: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.RightHand,
      ),
      leftUpperLeg: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.LeftUpperLeg,
      ),
      rightUpperLeg: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.RightUpperLeg,
      ),
      leftLowerLeg: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.LeftLowerLeg,
      ),
      rightLowerLeg: vrm.humanoid.getNormalizedBoneNode(
        VRMHumanBoneName.RightLowerLeg,
      ),
    }),
    [vrm],
  );

  useEffect(() => {
    VRMUtils.rotateVRM0(vrm);
    vrm.humanoid.resetNormalizedPose();

    vrm.scene.traverse((object) => {
      object.frustumCulled = false;

      if (object instanceof Mesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    basePoseReference.current = cloneBasePose(bones);

    return () => {
      vrm.expressionManager?.resetValues();
    };
  }, [bones, vrm]);

  useFrame(({ clock }, delta) => {
    const basePose = basePoseReference.current;

    if (!basePose) {
      vrm.update(delta);
      return;
    }

    const elapsed = clock.getElapsedTime();
    const breath = Math.sin(elapsed * 1.45);
    const slowSway = Math.sin(elapsed * 0.55);
    const sideSway = Math.sin(elapsed * 0.83);
    const gesture = Math.sin(elapsed * 3.9);
    const greetingProgress = Math.min(1, elapsed / 2.8);
    const greetingEase = 1 - Math.pow(1 - greetingProgress, 3);

    if (rootReference.current) {
      rootReference.current.position.y =
        positionY + breath * 0.012 + Math.sin(elapsed * 0.28) * 0.006;
      rootReference.current.rotation.y =
        rotationY + slowSway * 0.018;
    }

    const leftArmRest = readNumber(
      process.env.NEXT_PUBLIC_VIOLIN_LEFT_ARM_Z,
      -1.05,
    );
    const rightArmRest = readNumber(
      process.env.NEXT_PUBLIC_VIOLIN_RIGHT_ARM_Z,
      1.05,
    );

    const listening = activity === "listening";
    const thinking = activity === "thinking";
    const speaking = activity === "speaking";
    const hasError = activity === "error";

    applyBoneRotation({
      bone: bones.hips,
      base: basePose.hips,
      x: 0,
      y: slowSway * 0.02,
      z: sideSway * 0.015,
      delta,
      speed: 3,
    });

    applyBoneRotation({
      bone: bones.spine,
      base: basePose.spine,
      x: breath * 0.012 + (listening ? -0.025 : 0),
      y: -slowSway * 0.018,
      z: -sideSway * 0.01,
      delta,
      speed: 3.2,
    });

    applyBoneRotation({
      bone: bones.chest,
      base: basePose.chest,
      x: breath * 0.017 + (listening ? -0.035 : 0),
      y: slowSway * 0.022,
      z: sideSway * 0.012,
      delta,
      speed: 3.5,
    });

    applyBoneRotation({
      bone: bones.upperChest,
      base: basePose.upperChest,
      x: breath * 0.012,
      y: speaking ? gesture * 0.025 : 0,
      z: 0,
      delta,
      speed: 4,
    });

    applyBoneRotation({
      bone: bones.neck,
      base: basePose.neck,
      x: listening ? -0.035 : thinking ? 0.025 : 0,
      y: thinking ? slowSway * 0.04 : 0,
      z: listening ? 0.035 : 0,
      delta,
      speed: 4.5,
    });

    applyBoneRotation({
      bone: bones.head,
      base: basePose.head,
      x: listening ? -0.08 : thinking ? 0.045 : hasError ? 0.03 : 0,
      y: thinking
        ? Math.sin(elapsed * 0.8) * 0.065
        : speaking
          ? gesture * 0.018
          : slowSway * 0.012,
      z: listening
        ? 0.08
        : thinking
          ? Math.sin(elapsed * 0.9) * 0.04
          : hasError
            ? -0.04
            : sideSway * 0.012,
      delta,
      speed: 5,
    });

    applyBoneRotation({
      bone: bones.leftShoulder,
      base: basePose.leftShoulder,
      x: breath * 0.006,
      y: 0,
      z: speaking ? gesture * 0.015 : 0,
      delta,
      speed: 4.5,
    });

    applyBoneRotation({
      bone: bones.rightShoulder,
      base: basePose.rightShoulder,
      x: breath * 0.006,
      y: 0,
      z: speaking ? -gesture * 0.015 : 0,
      delta,
      speed: 4.5,
    });

    const greetingWave = elapsed < 2.8 ? Math.sin(elapsed * 7) * 0.18 : 0;
    const leftGesture = speaking ? gesture * 0.14 : listening ? 0.05 : 0;
    const rightGesture = speaking
      ? -gesture * 0.18
      : listening
        ? -0.05
        : elapsed < 2.8
          ? -0.48 * (1 - greetingEase) + greetingWave
          : 0;

    applyBoneRotation({
      bone: bones.leftUpperArm,
      base: basePose.leftUpperArm,
      x: 0.035 + (speaking ? 0.04 : 0),
      y: 0.02,
      z: leftArmRest + leftGesture,
      delta,
      speed: 5,
    });

    applyBoneRotation({
      bone: bones.rightUpperArm,
      base: basePose.rightUpperArm,
      x: 0.035 + (speaking ? 0.05 : 0),
      y: -0.02,
      z: rightArmRest + rightGesture,
      delta,
      speed: 5,
    });

    applyBoneRotation({
      bone: bones.leftLowerArm,
      base: basePose.leftLowerArm,
      x: speaking ? -0.12 - Math.abs(gesture) * 0.06 : -0.045,
      y: speaking ? 0.08 : 0.02,
      z: 0,
      delta,
      speed: 5.2,
    });

    applyBoneRotation({
      bone: bones.rightLowerArm,
      base: basePose.rightLowerArm,
      x:
        elapsed < 2.8
          ? -0.55 * (1 - greetingEase) - Math.abs(greetingWave) * 0.12
          : speaking
            ? -0.12 - Math.abs(gesture) * 0.06
            : -0.045,
      y: speaking ? -0.08 : -0.02,
      z: elapsed < 2.8 ? greetingWave * 0.4 : 0,
      delta,
      speed: 5.5,
    });

    applyBoneRotation({
      bone: bones.leftHand,
      base: basePose.leftHand,
      x: speaking ? gesture * 0.05 : 0,
      y: 0,
      z: speaking ? -gesture * 0.08 : -0.025,
      delta,
      speed: 6,
    });

    applyBoneRotation({
      bone: bones.rightHand,
      base: basePose.rightHand,
      x: elapsed < 2.8 ? greetingWave * 0.45 : speaking ? -gesture * 0.05 : 0,
      y: 0,
      z: elapsed < 2.8 ? greetingWave * 0.55 : speaking ? gesture * 0.08 : 0.025,
      delta,
      speed: 6,
    });

    const weightShift = sideSway * 0.018;

    applyBoneRotation({
      bone: bones.leftUpperLeg,
      base: basePose.leftUpperLeg,
      x: weightShift,
      y: 0,
      z: sideSway * 0.006,
      delta,
      speed: 3,
    });

    applyBoneRotation({
      bone: bones.rightUpperLeg,
      base: basePose.rightUpperLeg,
      x: -weightShift,
      y: 0,
      z: -sideSway * 0.006,
      delta,
      speed: 3,
    });

    applyBoneRotation({
      bone: bones.leftLowerLeg,
      base: basePose.leftLowerLeg,
      x: Math.max(0, sideSway) * 0.012,
      y: 0,
      z: 0,
      delta,
      speed: 3,
    });

    applyBoneRotation({
      bone: bones.rightLowerLeg,
      base: basePose.rightLowerLeg,
      x: Math.max(0, -sideSway) * 0.012,
      y: 0,
      z: 0,
      delta,
      speed: 3,
    });

    const blinkValue = getBlinkValue(elapsed);
    const mouthValue = getMouthValue(activity, elapsed);
    const happyValue = speaking ? 0.16 : activity === "idle" ? 0.07 : 0.03;

    vrm.expressionManager?.setValue(
      VRMExpressionPresetName.Blink,
      blinkValue,
    );
    vrm.expressionManager?.setValue(VRMExpressionPresetName.Aa, mouthValue);
    vrm.expressionManager?.setValue(
      VRMExpressionPresetName.Happy,
      happyValue,
    );

    vrm.update(delta);
  });

  return (
    <group
      ref={rootReference}
      position={[0, positionY, 0]}
      rotation={[0, rotationY, 0]}
      scale={scale}
    >
      <primitive object={vrm.scene} />
    </group>
  );
}
