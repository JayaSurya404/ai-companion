"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  CameraErrorInfo,
  CameraFacingMode,
  CameraStatus,
  CapturedFrame,
} from "@/types/media";

interface StartCameraOptions {
  facingMode?: CameraFacingMode;
  deviceId?: string;
}

interface UseCameraResult {
  stream: MediaStream | null;
  status: CameraStatus;
  error: CameraErrorInfo | null;

  facingMode: CameraFacingMode;
  cameras: MediaDeviceInfo[];
  currentDeviceId: string | null;

  canSwitchCamera: boolean;

  startCamera: (
    options?: StartCameraOptions,
  ) => Promise<void>;

  stopCamera: () => void;

  switchCamera: () => Promise<void>;

  captureFrame: (
    videoElement: HTMLVideoElement | null,
  ) => CapturedFrame;
}

const MAX_CAPTURE_WIDTH = 1280;
const JPEG_QUALITY = 0.88;

function stopMediaStream(
  stream: MediaStream | null,
): void {
  if (!stream) {
    return;
  }

  stream.getTracks().forEach((track) => {
    track.stop();
  });
}

function createCameraError(
  error: unknown,
): CameraErrorInfo {
  if (
    typeof window !== "undefined" &&
    !window.isSecureContext
  ) {
    return {
      code: "insecure-context",

      message:
        "Camera access requires localhost or an HTTPS deployment.",
    };
  }

  if (!(error instanceof DOMException)) {
    return {
      code: "unknown",

      message:
        "The camera could not be started. Check your browser and device settings.",
    };
  }

  switch (error.name) {
    case "NotAllowedError":
    case "PermissionDeniedError":
      return {
        code: "permission-denied",

        message:
          "Camera permission was denied. Allow camera access in your browser settings and try again.",
      };

    case "NotFoundError":
    case "DevicesNotFoundError":
      return {
        code: "not-found",

        message:
          "No camera was found on this device.",
      };

    case "NotReadableError":
    case "TrackStartError":
      return {
        code: "in-use",

        message:
          "The camera is unavailable or being used by another application. Close other camera apps and retry.",
      };

    case "OverconstrainedError":
    case "ConstraintNotSatisfiedError":
      return {
        code: "constraint-error",

        message:
          "The requested camera setting is not supported by this device.",
      };

    case "SecurityError":
      return {
        code: "insecure-context",

        message:
          "The browser blocked camera access. Use localhost or an HTTPS deployment.",
      };

    default:
      return {
        code: "unknown",

        message:
          error.message ||
          "The camera could not be started.",
      };
  }
}

export function useCamera(): UseCameraResult {
  const [stream, setStream] =
    useState<MediaStream | null>(null);

  const [status, setStatus] =
    useState<CameraStatus>("idle");

  const [error, setError] =
    useState<CameraErrorInfo | null>(null);

  const [facingMode, setFacingMode] =
    useState<CameraFacingMode>("environment");

  const [cameras, setCameras] =
    useState<MediaDeviceInfo[]>([]);

  const [
    currentDeviceId,
    setCurrentDeviceId,
  ] = useState<string | null>(null);

  const streamReference =
    useRef<MediaStream | null>(null);

  const mountedReference =
    useRef(true);

  const requestNumberReference =
    useRef(0);

  const facingModeReference =
    useRef<CameraFacingMode>("environment");

  useEffect(() => {
    facingModeReference.current =
      facingMode;
  }, [facingMode]);

  useEffect(() => {
    mountedReference.current = true;

    return () => {
      mountedReference.current = false;

      requestNumberReference.current += 1;

      stopMediaStream(
        streamReference.current,
      );

      streamReference.current = null;
    };
  }, []);

  const stopCamera = useCallback(() => {
    requestNumberReference.current += 1;

    stopMediaStream(
      streamReference.current,
    );

    streamReference.current = null;

    setStream(null);
    setStatus("idle");
    setError(null);
    setCurrentDeviceId(null);
  }, []);

  const startCamera = useCallback(
    async (
      options?: StartCameraOptions,
    ): Promise<void> => {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        setStatus("unsupported");

        setError({
          code: "unsupported",

          message:
            "This browser does not support camera access. Use a current version of Chrome, Edge or Safari.",
        });

        return;
      }

      if (
        typeof window !== "undefined" &&
        !window.isSecureContext
      ) {
        setStatus("error");

        setError({
          code: "insecure-context",

          message:
            "Camera access requires localhost or an HTTPS deployment.",
        });

        return;
      }

      const requestNumber =
        requestNumberReference.current + 1;

      requestNumberReference.current =
        requestNumber;

      stopMediaStream(
        streamReference.current,
      );

      streamReference.current = null;

      setStream(null);
      setStatus("requesting");
      setError(null);

      const requestedFacingMode =
        options?.facingMode ??
        facingModeReference.current;

      const videoConstraints:
        MediaTrackConstraints = {
        width: {
          ideal: 1280,
        },

        height: {
          ideal: 720,
        },

        frameRate: {
          ideal: 30,
          max: 60,
        },

        facingMode: {
          ideal: requestedFacingMode,
        },
      };

      if (options?.deviceId) {
        videoConstraints.deviceId = {
          exact: options.deviceId,
        };
      }

      try {
        const newStream =
          await navigator.mediaDevices.getUserMedia(
            {
              video: videoConstraints,
              audio: false,
            },
          );

        if (
          !mountedReference.current ||
          requestNumber !==
            requestNumberReference.current
        ) {
          stopMediaStream(newStream);
          return;
        }

        const videoTrack =
          newStream.getVideoTracks()[0];

        if (!videoTrack) {
          stopMediaStream(newStream);

          throw new DOMException(
            "No video track was returned.",
            "NotFoundError",
          );
        }

        const settings =
          videoTrack.getSettings();

        const resolvedFacingMode:
          CameraFacingMode =
          settings.facingMode === "user"
            ? "user"
            : settings.facingMode ===
                "environment"
              ? "environment"
              : requestedFacingMode;

        streamReference.current =
          newStream;

        setStream(newStream);
        setFacingMode(
          resolvedFacingMode,
        );

        setCurrentDeviceId(
          settings.deviceId || null,
        );

        setStatus("active");
        setError(null);

        videoTrack.addEventListener(
          "ended",
          () => {
            if (
              streamReference.current ===
              newStream
            ) {
              streamReference.current =
                null;

              setStream(null);
              setStatus("idle");
              setCurrentDeviceId(null);
            }
          },
          {
            once: true,
          },
        );

        try {
          const availableDevices =
            await navigator.mediaDevices.enumerateDevices();

          if (
            !mountedReference.current ||
            requestNumber !==
              requestNumberReference.current
          ) {
            return;
          }

          setCameras(
            availableDevices.filter(
              (device) =>
                device.kind ===
                "videoinput",
            ),
          );
        } catch (deviceError) {
          console.warn(
            "Could not enumerate cameras:",
            deviceError,
          );
        }
      } catch (cameraError) {
        if (
          !mountedReference.current ||
          requestNumber !==
            requestNumberReference.current
        ) {
          return;
        }

        const safeError =
          createCameraError(cameraError);

        setStream(null);
        setStatus("error");
        setError(safeError);
        setCurrentDeviceId(null);
      }
    },
    [],
  );

  const switchCamera =
    useCallback(async (): Promise<void> => {
      const nextFacingMode:
        CameraFacingMode =
        facingMode === "user"
          ? "environment"
          : "user";

      if (
        cameras.length > 1 &&
        currentDeviceId
      ) {
        const currentIndex =
          cameras.findIndex(
            (camera) =>
              camera.deviceId ===
              currentDeviceId,
          );

        const nextIndex =
          currentIndex >= 0
            ? (currentIndex + 1) %
              cameras.length
            : 0;

        const nextCamera =
          cameras[nextIndex];

        await startCamera({
          facingMode: nextFacingMode,
          deviceId:
            nextCamera.deviceId,
        });

        return;
      }

      await startCamera({
        facingMode: nextFacingMode,
      });
    }, [
      cameras,
      currentDeviceId,
      facingMode,
      startCamera,
    ]);

  const captureFrame = useCallback(
    (
      videoElement: HTMLVideoElement | null,
    ): CapturedFrame => {
      if (!videoElement) {
        throw new Error(
          "The camera preview is not ready.",
        );
      }

      const sourceWidth =
        videoElement.videoWidth;

      const sourceHeight =
        videoElement.videoHeight;

      if (
        sourceWidth <= 0 ||
        sourceHeight <= 0 ||
        videoElement.readyState <
          HTMLMediaElement.HAVE_CURRENT_DATA
      ) {
        throw new Error(
          "Wait for the camera preview to load before capturing.",
        );
      }

      const scale = Math.min(
        1,
        MAX_CAPTURE_WIDTH / sourceWidth,
      );

      const captureWidth = Math.max(
        1,
        Math.round(
          sourceWidth * scale,
        ),
      );

      const captureHeight = Math.max(
        1,
        Math.round(
          sourceHeight * scale,
        ),
      );

      const canvas =
        document.createElement(
          "canvas",
        );

      canvas.width = captureWidth;
      canvas.height = captureHeight;

      const context =
        canvas.getContext("2d");

      if (!context) {
        throw new Error(
          "The browser could not create an image from the camera.",
        );
      }

      context.drawImage(
        videoElement,
        0,
        0,
        captureWidth,
        captureHeight,
      );

      const dataUrl =
        canvas.toDataURL(
          "image/jpeg",
          JPEG_QUALITY,
        );

      return {
        dataUrl,
        width: captureWidth,
        height: captureHeight,
        capturedAt:
          new Date().toISOString(),
      };
    },
    [],
  );

  return {
    stream,
    status,
    error,

    facingMode,
    cameras,
    currentDeviceId,

    canSwitchCamera:
      cameras.length > 1,

    startCamera,
    stopCamera,
    switchCamera,
    captureFrame,
  };
}