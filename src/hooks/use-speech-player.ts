"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import type {
  SpeechPlaybackMode,
} from "@/types/media";

interface UseSpeechPlayerOptions {
  onEnded?: () => void;
}

interface UseSpeechPlayerResult {
  isLoading: boolean;
  isSpeaking: boolean;
  isPaused: boolean;

  mode: SpeechPlaybackMode;
  error: string;

  play: (
    text: string,
  ) => Promise<void>;

  pause: () => void;
  resume: () => void;
  stop: () => void;
}

function detectSpeechLanguage(
  text: string,
): string {
  if (
    /[\u0B80-\u0BFF]/.test(
      text,
    )
  ) {
    return "ta-IN";
  }

  if (
    /[\u0900-\u097F]/.test(
      text,
    )
  ) {
    return "hi-IN";
  }

  return "en-US";
}

export function useSpeechPlayer({
  onEnded,
}: UseSpeechPlayerOptions = {}):
  UseSpeechPlayerResult {
  const [isLoading, setIsLoading] =
    useState(false);

  const [isSpeaking, setIsSpeaking] =
    useState(false);

  const [isPaused, setIsPaused] =
    useState(false);

  const [mode, setMode] =
    useState<SpeechPlaybackMode>(
      null,
    );

  const [error, setError] =
    useState("");

  const audioReference =
    useRef<HTMLAudioElement | null>(
      null,
    );

  const objectUrlReference =
    useRef<string | null>(null);

  const playbackTokenReference =
    useRef(0);

  const onEndedReference =
    useRef(onEnded);

  useEffect(() => {
    onEndedReference.current =
      onEnded;
  }, [onEnded]);

  const clearAudio =
    useCallback(() => {
      if (
        audioReference.current
      ) {
        audioReference.current.pause();

        audioReference.current.src =
          "";

        audioReference.current =
          null;
      }

      if (
        objectUrlReference.current
      ) {
        URL.revokeObjectURL(
          objectUrlReference.current,
        );

        objectUrlReference.current =
          null;
      }
    }, []);

  const stop =
    useCallback(() => {
      playbackTokenReference.current +=
        1;

      clearAudio();

      if (
        typeof window !==
          "undefined" &&
        "speechSynthesis" in
          window
      ) {
        window.speechSynthesis.cancel();
      }

      setIsLoading(false);
      setIsSpeaking(false);
      setIsPaused(false);
      setMode(null);
    }, [clearAudio]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const playWithBrowser =
    useCallback(
      (
        text: string,
        playbackToken: number,
      ): Promise<void> =>
        new Promise(
          (
            resolve,
            reject,
          ) => {
            if (
              typeof window ===
                "undefined" ||
              !(
                "speechSynthesis" in
                window
              )
            ) {
              reject(
                new Error(
                  "Speech playback is not supported by this browser.",
                ),
              );

              return;
            }

            window.speechSynthesis.cancel();

            const utterance =
              new SpeechSynthesisUtterance(
                text,
              );

            const language =
              detectSpeechLanguage(
                text,
              );

            utterance.lang =
              language;

            utterance.rate = 1;
            utterance.pitch = 1;
            utterance.volume = 1;

            const voices =
              window.speechSynthesis.getVoices();

            const matchingVoice =
              voices.find(
                (voice) =>
                  voice.lang
                    .toLowerCase()
                    .startsWith(
                      language
                        .split("-")[0]
                        .toLowerCase(),
                    ),
              );

            if (
              matchingVoice
            ) {
              utterance.voice =
                matchingVoice;
            }

            utterance.onstart =
              () => {
                if (
                  playbackToken !==
                  playbackTokenReference.current
                ) {
                  return;
                }

                setMode(
                  "browser",
                );

                setIsLoading(
                  false,
                );

                setIsSpeaking(
                  true,
                );

                setIsPaused(
                  false,
                );
              };

            utterance.onend =
              () => {
                if (
                  playbackToken !==
                  playbackTokenReference.current
                ) {
                  resolve();
                  return;
                }

                setIsSpeaking(
                  false,
                );

                setIsPaused(
                  false,
                );

                setMode(null);

                onEndedReference.current?.();

                resolve();
              };

            utterance.onerror =
              (event) => {
                if (
                  event.error ===
                  "canceled"
                ) {
                  resolve();
                  return;
                }

                reject(
                  new Error(
                    "Browser speech playback failed.",
                  ),
                );
              };

            window.speechSynthesis.speak(
              utterance,
            );
          },
        ),
      [],
    );

  const play =
    useCallback(
      async (
        text: string,
      ): Promise<void> => {
        const cleanedText =
          text
            .replace(
              /```[\s\S]*?```/g,
              " Code example omitted from voice playback. ",
            )
            .replace(
              /[*_#>`]/g,
              "",
            )
            .replace(
              /\s+/g,
              " ",
            )
            .trim()
            .slice(0, 4_000);

        if (!cleanedText) {
          return;
        }

        stop();

        const playbackToken =
          playbackTokenReference.current +
          1;

        playbackTokenReference.current =
          playbackToken;

        setIsLoading(true);
        setError("");

        try {
          const response =
            await fetch(
              "/api/text-to-speech",
              {
                method: "POST",

                headers: {
                  "Content-Type":
                    "application/json",
                },

                body: JSON.stringify({
                  text:
                    cleanedText,
                }),
              },
            );

          if (!response.ok) {
            throw new Error(
              "Gemini voice generation was unavailable.",
            );
          }

          const audioBlob =
            await response.blob();

          if (
            playbackToken !==
            playbackTokenReference.current
          ) {
            return;
          }

          const objectUrl =
            URL.createObjectURL(
              audioBlob,
            );

          objectUrlReference.current =
            objectUrl;

          const audio =
            new Audio(objectUrl);

          audioReference.current =
            audio;

          audio.onplay = () => {
            if (
              playbackToken !==
              playbackTokenReference.current
            ) {
              return;
            }

            setMode("gemini");
            setIsLoading(false);
            setIsSpeaking(true);
            setIsPaused(false);
          };

          audio.onpause = () => {
            if (
              playbackToken !==
              playbackTokenReference.current ||
              audio.ended
            ) {
              return;
            }

            setIsPaused(true);
          };

          audio.onended = () => {
            if (
              playbackToken !==
              playbackTokenReference.current
            ) {
              return;
            }

            clearAudio();

            setIsSpeaking(false);
            setIsPaused(false);
            setMode(null);

            onEndedReference.current?.();
          };

          audio.onerror = () => {
            setError(
              "The generated audio could not be played.",
            );

            clearAudio();

            setIsSpeaking(false);
            setIsPaused(false);
            setMode(null);

            onEndedReference.current?.();
          };

          await audio.play();
        } catch (
          geminiError
        ) {
          if (
            playbackToken !==
            playbackTokenReference.current
          ) {
            return;
          }

          setError(
            geminiError instanceof
            Error
              ? `${geminiError.message} Browser voice is being used instead.`
              : "Browser voice is being used instead.",
          );

          try {
            await playWithBrowser(
              cleanedText,
              playbackToken,
            );
          } catch (
            browserError
          ) {
            setIsLoading(false);
            setIsSpeaking(false);
            setIsPaused(false);
            setMode(null);

            throw browserError;
          }
        }
      },
      [
        clearAudio,
        playWithBrowser,
        stop,
      ],
    );

  const pause =
    useCallback(() => {
      if (
        mode === "gemini" &&
        audioReference.current
      ) {
        audioReference.current.pause();

        setIsPaused(true);
        return;
      }

      if (
        mode === "browser" &&
        typeof window !==
          "undefined"
      ) {
        window.speechSynthesis.pause();

        setIsPaused(true);
      }
    }, [mode]);

  const resume =
    useCallback(() => {
      if (
        mode === "gemini" &&
        audioReference.current
      ) {
        void audioReference.current.play();

        setIsPaused(false);
        return;
      }

      if (
        mode === "browser" &&
        typeof window !==
          "undefined"
      ) {
        window.speechSynthesis.resume();

        setIsPaused(false);
      }
    }, [mode]);

  return {
    isLoading,
    isSpeaking,
    isPaused,

    mode,
    error,

    play,
    pause,
    resume,
    stop,
  };
}