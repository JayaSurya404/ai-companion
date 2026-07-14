"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  AudioRecorderStatus,
} from "@/types/media";

interface UseMediaRecorderResult {
  status: AudioRecorderStatus;
  durationSeconds: number;
  error: string;

  isRecording: boolean;

  startRecording:
    () => Promise<void>;

  stopRecording:
    () => Promise<Blob>;

  cancelRecording: () => void;
}

const TARGET_SAMPLE_RATE = 16_000;

function stopStream(
  stream: MediaStream | null,
): void {
  stream?.getTracks().forEach((track) => {
    track.stop();
  });
}

function selectRecorderMimeType(): string {
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/ogg;codecs=opus",
    "audio/mp4",
  ];

  return (
    candidates.find((mimeType) =>
      MediaRecorder.isTypeSupported(
        mimeType,
      ),
    ) || ""
  );
}

function writeAscii(
  view: DataView,
  offset: number,
  value: string,
): void {
  for (
    let index = 0;
    index < value.length;
    index += 1
  ) {
    view.setUint8(
      offset + index,
      value.charCodeAt(index),
    );
  }
}

function mergeChannels(
  audioBuffer: AudioBuffer,
): Float32Array {
  const output =
    new Float32Array(
      audioBuffer.length,
    );

  for (
    let channelIndex = 0;
    channelIndex <
    audioBuffer.numberOfChannels;
    channelIndex += 1
  ) {
    const channelData =
      audioBuffer.getChannelData(
        channelIndex,
      );

    for (
      let sampleIndex = 0;
      sampleIndex <
      channelData.length;
      sampleIndex += 1
    ) {
      output[sampleIndex] +=
        channelData[sampleIndex] /
        audioBuffer.numberOfChannels;
    }
  }

  return output;
}

function resampleAudio(
  input: Float32Array,
  inputSampleRate: number,
  outputSampleRate: number,
): Float32Array {
  if (
    inputSampleRate ===
    outputSampleRate
  ) {
    return input;
  }

  const ratio =
    inputSampleRate /
    outputSampleRate;

  const outputLength =
    Math.max(
      1,
      Math.round(
        input.length / ratio,
      ),
    );

  const output =
    new Float32Array(
      outputLength,
    );

  for (
    let outputIndex = 0;
    outputIndex < outputLength;
    outputIndex += 1
  ) {
    const sourceStart =
      Math.floor(
        outputIndex * ratio,
      );

    const sourceEnd =
      Math.min(
        input.length,
        Math.floor(
          (outputIndex + 1) *
            ratio,
        ),
      );

    let total = 0;
    let count = 0;

    for (
      let sourceIndex =
        sourceStart;
      sourceIndex < sourceEnd;
      sourceIndex += 1
    ) {
      total += input[sourceIndex];
      count += 1;
    }

    output[outputIndex] =
      count > 0
        ? total / count
        : input[
            Math.min(
              sourceStart,
              input.length - 1,
            )
          ];
  }

  return output;
}

function encodeWav(
  samples: Float32Array,
  sampleRate: number,
): ArrayBuffer {
  const bytesPerSample = 2;
  const channelCount = 1;

  const dataSize =
    samples.length *
    bytesPerSample;

  const buffer =
    new ArrayBuffer(
      44 + dataSize,
    );

  const view =
    new DataView(buffer);

  writeAscii(view, 0, "RIFF");

  view.setUint32(
    4,
    36 + dataSize,
    true,
  );

  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");

  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);

  view.setUint16(
    22,
    channelCount,
    true,
  );

  view.setUint32(
    24,
    sampleRate,
    true,
  );

  view.setUint32(
    28,
    sampleRate *
      channelCount *
      bytesPerSample,
    true,
  );

  view.setUint16(
    32,
    channelCount *
      bytesPerSample,
    true,
  );

  view.setUint16(
    34,
    bytesPerSample * 8,
    true,
  );

  writeAscii(view, 36, "data");

  view.setUint32(
    40,
    dataSize,
    true,
  );

  let byteOffset = 44;

  for (
    let index = 0;
    index < samples.length;
    index += 1
  ) {
    const sample =
      Math.max(
        -1,
        Math.min(
          1,
          samples[index],
        ),
      );

    const integerSample =
      sample < 0
        ? sample * 0x8000
        : sample * 0x7fff;

    view.setInt16(
      byteOffset,
      integerSample,
      true,
    );

    byteOffset += 2;
  }

  return buffer;
}

async function convertToWav(
  sourceBlob: Blob,
): Promise<Blob> {
  const audioContext =
    new AudioContext();

  try {
    const sourceBuffer =
      await sourceBlob.arrayBuffer();

    const decodedAudio =
      await audioContext.decodeAudioData(
        sourceBuffer.slice(0),
      );

    const monoSamples =
      mergeChannels(
        decodedAudio,
      );

    const resampledSamples =
      resampleAudio(
        monoSamples,
        decodedAudio.sampleRate,
        TARGET_SAMPLE_RATE,
      );

    const wavBuffer =
      encodeWav(
        resampledSamples,
        TARGET_SAMPLE_RATE,
      );

    return new Blob(
      [wavBuffer],
      {
        type: "audio/wav",
      },
    );
  } finally {
    await audioContext.close();
  }
}

export function useMediaRecorder():
  UseMediaRecorderResult {
  const [status, setStatus] =
    useState<AudioRecorderStatus>(
      "idle",
    );

  const [
    durationSeconds,
    setDurationSeconds,
  ] = useState(0);

  const [error, setError] =
    useState("");

  const streamReference =
    useRef<MediaStream | null>(
      null,
    );

  const recorderReference =
    useRef<MediaRecorder | null>(
      null,
    );

  const chunksReference =
    useRef<Blob[]>([]);

  const intervalReference =
    useRef<
      ReturnType<typeof setInterval>
      | null
    >(null);

  const startedAtReference =
    useRef(0);

  const clearTimer =
    useCallback(() => {
      if (
        intervalReference.current
      ) {
        clearInterval(
          intervalReference.current,
        );

        intervalReference.current =
          null;
      }
    }, []);

  const cleanup =
    useCallback(() => {
      clearTimer();

      stopStream(
        streamReference.current,
      );

      streamReference.current =
        null;

      recorderReference.current =
        null;
    }, [clearTimer]);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  const startRecording =
    useCallback(
      async (): Promise<void> => {
        if (
          typeof window ===
            "undefined" ||
          !navigator.mediaDevices
            ?.getUserMedia ||
          typeof MediaRecorder ===
            "undefined"
        ) {
          const message =
            "This browser does not support microphone recording.";

          setStatus("error");
          setError(message);

          throw new Error(message);
        }

        if (
          !window.isSecureContext
        ) {
          const message =
            "Microphone access requires localhost or an HTTPS deployment.";

          setStatus("error");
          setError(message);

          throw new Error(message);
        }

        cleanup();

        setStatus("requesting");
        setError("");
        setDurationSeconds(0);

        try {
          const stream =
            await navigator.mediaDevices.getUserMedia(
              {
                audio: {
                  echoCancellation:
                    true,

                  noiseSuppression:
                    true,

                  autoGainControl:
                    true,

                  channelCount: 1,
                },

                video: false,
              },
            );

          const mimeType =
            selectRecorderMimeType();

          const recorder =
            mimeType
              ? new MediaRecorder(
                  stream,
                  {
                    mimeType,
                  },
                )
              : new MediaRecorder(
                  stream,
                );

          chunksReference.current =
            [];

          recorder.ondataavailable =
            (event) => {
              if (
                event.data.size > 0
              ) {
                chunksReference.current.push(
                  event.data,
                );
              }
            };

          recorder.onerror =
            () => {
              setError(
                "The microphone recording failed.",
              );

              setStatus("error");
              cleanup();
            };

          streamReference.current =
            stream;

          recorderReference.current =
            recorder;

          startedAtReference.current =
            Date.now();

          recorder.start(250);

          intervalReference.current =
            setInterval(() => {
              const elapsed =
                Math.floor(
                  (Date.now() -
                    startedAtReference.current) /
                    1_000,
                );

              setDurationSeconds(
                elapsed,
              );
            }, 250);

          setStatus("recording");
        } catch (
          recordingError
        ) {
          cleanup();

          let message =
            "The microphone could not be started.";

          if (
            recordingError instanceof
            DOMException
          ) {
            if (
              recordingError.name ===
                "NotAllowedError" ||
              recordingError.name ===
                "PermissionDeniedError"
            ) {
              message =
                "Microphone permission was denied. Allow microphone access in the browser settings.";
            } else if (
              recordingError.name ===
              "NotFoundError"
            ) {
              message =
                "No microphone was found on this device.";
            } else if (
              recordingError.name ===
              "NotReadableError"
            ) {
              message =
                "The microphone is being used by another application.";
            }
          }

          setStatus("error");
          setError(message);

          throw new Error(message);
        }
      },
      [cleanup],
    );

  const stopRecording =
    useCallback(
      async (): Promise<Blob> => {
        const recorder =
          recorderReference.current;

        if (
          !recorder ||
          recorder.state ===
            "inactive"
        ) {
          throw new Error(
            "There is no active recording.",
          );
        }

        setStatus("stopping");
        clearTimer();

        return new Promise<Blob>(
          (resolve, reject) => {
            recorder.addEventListener(
              "stop",
              () => {
                const sourceBlob =
                  new Blob(
                    chunksReference.current,
                    {
                      type:
                        recorder.mimeType ||
                        "audio/webm",
                    },
                  );

                chunksReference.current =
                  [];

                cleanup();

                void convertToWav(
                  sourceBlob,
                )
                  .then(
                    (wavBlob) => {
                      setStatus("idle");
                      setDurationSeconds(
                        0,
                      );

                      resolve(
                        wavBlob,
                      );
                    },
                  )
                  .catch(
                    (
                      conversionError,
                    ) => {
                      const message =
                        conversionError instanceof
                        Error
                          ? conversionError.message
                          : "The recording could not be converted.";

                      setStatus(
                        "error",
                      );

                      setError(
                        message,
                      );

                      reject(
                        new Error(
                          message,
                        ),
                      );
                    },
                  );
              },
              {
                once: true,
              },
            );

            recorder.stop();
          },
        );
      },
      [cleanup, clearTimer],
    );

  const cancelRecording =
    useCallback(() => {
      const recorder =
        recorderReference.current;

      if (
        recorder &&
        recorder.state !==
          "inactive"
      ) {
        recorder.stop();
      }

      chunksReference.current =
        [];

      cleanup();

      setStatus("idle");
      setDurationSeconds(0);
      setError("");
    }, [cleanup]);

  return {
    status,
    durationSeconds,
    error,

    isRecording:
      status === "recording",

    startRecording,
    stopRecording,
    cancelRecording,
  };
}