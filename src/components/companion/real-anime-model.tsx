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
  useAnimations,
  useGLTF,
} from "@react-three/drei";
import {
  VRMExpressionPresetName,
  VRMHumanBoneName,
  VRMLoaderPlugin,
  VRMUtils,
  type VRM,
} from "@pixiv/three-vrm";
import {
  Group,
  MathUtils,
  Mesh,
  Object3D,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  clone as cloneSkeleton,
} from "three/examples/jsm/utils/SkeletonUtils.js";

import type {
  CompanionActivity,
} from "@/types/companion";

interface RealAnimeModelProps {
  modelUrl: string;
  activity: CompanionActivity;

  scale?: number;
  positionY?: number;
  rotationY?: number;
}

interface InternalModelProps
  extends RealAnimeModelProps {
  scale: number;
  positionY: number;
  rotationY: number;
}

interface MorphControl {
  mesh: Mesh;
  blinkIndices: number[];
  mouthIndices: number[];
}

const preparedVrmModels =
  new WeakSet<Object3D>();

function createBlinkValue(
  elapsedTime: number,
): number {
  const blinkCycle =
    elapsedTime % 4.8;

  if (
    blinkCycle < 4.48 ||
    blinkCycle > 4.78
  ) {
    return 0;
  }

  const blinkProgress =
    (blinkCycle - 4.48) / 0.3;

  return Math.sin(
    blinkProgress * Math.PI,
  );
}

function createMouthValue(
  activity: CompanionActivity,
  elapsedTime: number,
): number {
  if (activity !== "speaking") {
    return 0;
  }

  return (
    0.18 +
    Math.abs(
      Math.sin(
        elapsedTime * 10.5,
      ),
    ) *
      0.72
  );
}

function normalizeMorphName(
  value: string,
): string {
  return value
    .toLowerCase()
    .replace(
      /[^a-z0-9]/g,
      "",
    );
}

function collectMorphControls(
  root: Object3D,
): MorphControl[] {
  const controls: MorphControl[] = [];

  const blinkNames = [
    "blink",
    "blinkleft",
    "blinkright",
    "eyesclosed",
    "eyeclose",
  ];

  const mouthNames = [
    "aa",
    "mouthopen",
    "jawopen",
    "visemeaa",
    "visemea",
    "talk",
  ];

  root.traverse((object) => {
    if (!(object instanceof Mesh)) {
      return;
    }

    const dictionary =
      object.morphTargetDictionary;

    const influences =
      object.morphTargetInfluences;

    if (!dictionary || !influences) {
      return;
    }

    const blinkIndices: number[] = [];
    const mouthIndices: number[] = [];

    Object.entries(
      dictionary,
    ).forEach(
      ([name, index]) => {
        const normalizedName =
          normalizeMorphName(name);

        if (
          blinkNames.some(
            (candidate) =>
              normalizedName.includes(
                candidate,
              ),
          )
        ) {
          blinkIndices.push(index);
        }

        if (
          mouthNames.some(
            (candidate) =>
              normalizedName.includes(
                candidate,
              ),
          )
        ) {
          mouthIndices.push(index);
        }
      },
    );

    if (
      blinkIndices.length > 0 ||
      mouthIndices.length > 0
    ) {
      controls.push({
        mesh: object,
        blinkIndices,
        mouthIndices,
      });
    }
  });

  return controls;
}

function setMorphValue(
  mesh: Mesh,
  indices: number[],
  targetValue: number,
): void {
  const influences =
    mesh.morphTargetInfluences;

  if (!influences) {
    return;
  }

  indices.forEach((index) => {
    const currentValue =
      influences[index] ?? 0;

    influences[index] =
      MathUtils.lerp(
        currentValue,
        targetValue,
        0.35,
      );
  });
}

function VrmAnimeModel({
  modelUrl,
  activity,
  scale,
  positionY,
  rotationY,
}: InternalModelProps) {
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
        "The selected file is not a valid VRM model.",
      );
    }

    return loadedVrm;
  }, [gltf]);

  const bones = useMemo(
    () => ({
      head:
        vrm.humanoid.getNormalizedBoneNode(
          VRMHumanBoneName.Head,
        ),

      neck:
        vrm.humanoid.getNormalizedBoneNode(
          VRMHumanBoneName.Neck,
        ),

      chest:
        vrm.humanoid.getNormalizedBoneNode(
          VRMHumanBoneName.Chest,
        ),

      spine:
        vrm.humanoid.getNormalizedBoneNode(
          VRMHumanBoneName.Spine,
        ),

      leftUpperArm:
        vrm.humanoid.getNormalizedBoneNode(
          VRMHumanBoneName.LeftUpperArm,
        ),

      rightUpperArm:
        vrm.humanoid.getNormalizedBoneNode(
          VRMHumanBoneName.RightUpperArm,
        ),

      leftLowerArm:
        vrm.humanoid.getNormalizedBoneNode(
          VRMHumanBoneName.LeftLowerArm,
        ),

      rightLowerArm:
        vrm.humanoid.getNormalizedBoneNode(
          VRMHumanBoneName.RightLowerArm,
        ),
    }),
    [vrm],
  );

  useEffect(() => {
    if (
      !preparedVrmModels.has(
        vrm.scene,
      )
    ) {
      VRMUtils.rotateVRM0(vrm);

      vrm.scene.traverse(
        (object) => {
          object.frustumCulled =
            false;

          if (
            object instanceof Mesh
          ) {
            object.castShadow =
              true;

            object.receiveShadow =
              true;
          }
        },
      );

      preparedVrmModels.add(
        vrm.scene,
      );
    }
  }, [vrm]);

  useFrame(
    ({ clock }, delta) => {
      const elapsedTime =
        clock.getElapsedTime();

      if (
        rootReference.current
      ) {
        rootReference.current.position.y =
          positionY +
          Math.sin(
            elapsedTime * 1.25,
          ) *
            0.018;

        rootReference.current.rotation.y =
          rotationY +
          Math.sin(
            elapsedTime * 0.35,
          ) *
            0.025;
      }

      const targetHeadX =
        activity === "listening"
          ? -0.1
          : activity ===
              "thinking"
            ? 0.055
            : 0;

      const targetHeadZ =
        activity === "listening"
          ? 0.09
          : activity ===
              "thinking"
            ? Math.sin(
                elapsedTime * 1.1,
              ) * 0.055
            : Math.sin(
                elapsedTime * 0.5,
              ) * 0.012;

      if (bones.head) {
        bones.head.rotation.x =
          MathUtils.lerp(
            bones.head.rotation.x,
            targetHeadX,
            1 -
              Math.exp(
                -delta * 5,
              ),
          );

        bones.head.rotation.z =
          MathUtils.lerp(
            bones.head.rotation.z,
            targetHeadZ,
            1 -
              Math.exp(
                -delta * 5,
              ),
          );
      }

      if (bones.neck) {
        bones.neck.rotation.y =
          MathUtils.lerp(
            bones.neck.rotation.y,
            activity ===
              "thinking"
              ? Math.sin(
                  elapsedTime * 0.8,
                ) * 0.04
              : 0,
            1 -
              Math.exp(
                -delta * 4,
              ),
          );
      }

      if (bones.chest) {
        bones.chest.rotation.y =
          MathUtils.lerp(
            bones.chest.rotation.y,
            Math.sin(
              elapsedTime * 0.6,
            ) * 0.018,
            1 -
              Math.exp(
                -delta * 3,
              ),
          );
      }

      if (bones.spine) {
        bones.spine.rotation.x =
          MathUtils.lerp(
            bones.spine.rotation.x,
            Math.sin(
              elapsedTime * 1.4,
            ) * 0.012,
            1 -
              Math.exp(
                -delta * 3,
              ),
          );
      }

      const speakingMovement =
        activity === "speaking"
          ? Math.sin(
              elapsedTime * 4.5,
            ) * 0.16
          : 0;

      const listeningMovement =
        activity === "listening"
          ? -0.12
          : 0;

      if (
        bones.leftUpperArm
      ) {
        bones.leftUpperArm.rotation.z =
          MathUtils.lerp(
            bones.leftUpperArm
              .rotation.z,
            1.1 +
              listeningMovement +
              speakingMovement,
            1 -
              Math.exp(
                -delta * 5,
              ),
          );
      }

      if (
        bones.rightUpperArm
      ) {
        bones.rightUpperArm.rotation.z =
          MathUtils.lerp(
            bones.rightUpperArm
              .rotation.z,
            -1.1 -
              listeningMovement -
              speakingMovement,
            1 -
              Math.exp(
                -delta * 5,
              ),
          );
      }

      if (
        bones.leftLowerArm
      ) {
        bones.leftLowerArm.rotation.y =
          MathUtils.lerp(
            bones.leftLowerArm
              .rotation.y,
            activity ===
              "speaking"
              ? 0.18
              : 0,
            1 -
              Math.exp(
                -delta * 5,
              ),
          );
      }

      if (
        bones.rightLowerArm
      ) {
        bones.rightLowerArm.rotation.y =
          MathUtils.lerp(
            bones.rightLowerArm
              .rotation.y,
            activity ===
              "speaking"
              ? -0.18
              : 0,
            1 -
              Math.exp(
                -delta * 5,
              ),
          );
      }

      const blinkValue =
        createBlinkValue(
          elapsedTime,
        );

      const mouthValue =
        createMouthValue(
          activity,
          elapsedTime,
        );

      vrm.expressionManager?.setValue(
        VRMExpressionPresetName.Blink,
        blinkValue,
      );

      vrm.expressionManager?.setValue(
        VRMExpressionPresetName.Aa,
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

function GlbAnimeModel({
  modelUrl,
  activity,
  scale,
  positionY,
  rotationY,
}: InternalModelProps) {
  const rootReference =
    useRef<Group>(null);

  const gltf =
    useGLTF(modelUrl);

  const clonedScene =
    useMemo(
      () =>
        cloneSkeleton(
          gltf.scene,
        ),
      [gltf.scene],
    );

  const morphControls =
    useMemo(
      () =>
        collectMorphControls(
          clonedScene,
        ),
      [clonedScene],
    );

  const {
    actions,
    names,
  } = useAnimations(
    gltf.animations,
    clonedScene,
  );

  useEffect(() => {
    clonedScene.traverse(
      (object) => {
        if (
          object instanceof Mesh
        ) {
          object.castShadow =
            true;

          object.receiveShadow =
            true;
        }
      },
    );
  }, [clonedScene]);

  useEffect(() => {
    const preferredAnimation =
      names.find((name) =>
        /idle|wait|stand/i.test(
          name,
        ),
      ) ?? names[0];

    if (!preferredAnimation) {
      return;
    }

    const action =
      actions[
        preferredAnimation
      ];

    action
      ?.reset()
      .fadeIn(0.25)
      .play();

    return () => {
      action
        ?.fadeOut(0.2)
        .stop();
    };
  }, [
    actions,
    names,
  ]);

  useFrame(
    ({ clock }, delta) => {
      const elapsedTime =
        clock.getElapsedTime();

      if (
        rootReference.current
      ) {
        rootReference.current.position.y =
          positionY +
          Math.sin(
            elapsedTime * 1.2,
          ) *
            0.018;

        const activityRotation =
          activity ===
          "thinking"
            ? Math.sin(
                elapsedTime * 0.7,
              ) * 0.04
            : 0;

        rootReference.current.rotation.y =
          MathUtils.lerp(
            rootReference.current
              .rotation.y,
            rotationY +
              activityRotation,
            1 -
              Math.exp(
                -delta * 4,
              ),
          );
      }

      const blinkValue =
        createBlinkValue(
          elapsedTime,
        );

      const mouthValue =
        createMouthValue(
          activity,
          elapsedTime,
        );

      morphControls.forEach(
        (control) => {
          setMorphValue(
            control.mesh,
            control.blinkIndices,
            blinkValue,
          );

          setMorphValue(
            control.mesh,
            control.mouthIndices,
            mouthValue,
          );
        },
      );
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
        object={clonedScene}
      />
    </group>
  );
}

export function RealAnimeModel({
  modelUrl,
  activity,
  scale = 1,
  positionY = -0.95,
  rotationY = 0,
}: RealAnimeModelProps) {
  const normalizedUrl =
    modelUrl
      .split("?")[0]
      .toLowerCase();

  const internalProps: InternalModelProps =
    {
      modelUrl,
      activity,
      scale,
      positionY,
      rotationY,
    };

  if (
    normalizedUrl.endsWith(
      ".vrm",
    )
  ) {
    return (
      <VrmAnimeModel
        {...internalProps}
      />
    );
  }

  if (
    normalizedUrl.endsWith(
      ".glb",
    ) ||
    normalizedUrl.endsWith(
      ".gltf",
    )
  ) {
    return (
      <GlbAnimeModel
        {...internalProps}
      />
    );
  }

  throw new Error(
    "Violin's model must use the .vrm, .glb or .gltf file extension.",
  );
}