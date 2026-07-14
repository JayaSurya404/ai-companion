"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;

  item(
    index: number,
  ): SpeechRecognitionAlternativeLike;

  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;

  item(
    index: number,
  ): SpeechRecognitionResultLike;

  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message: string;
}

interface SpeechRecognitionLike extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;

  start(): void;
  stop(): void;
  abort(): void;

  onstart: (() => void) | null;
  onend: (() => void) | null;

  onresult:
    | ((
        event: SpeechRecognitionEventLike,
      ) => void)
    | null;

  onerror:
    | ((
        event: SpeechRecognitionErrorEventLike,
      ) => void)
    | null;
}

interface SpeechRecognitionConstructorLike {
  new (): SpeechRecognitionLike;
}

type SpeechWindow = Window & {
  SpeechRecognition?:
    SpeechRecognitionConstructorLike;

  webkitSpeechRecognition?:
    SpeechRecognitionConstructorLike;
};

interface UseSpeechRecognitionResult {
  isSupported: boolean;
  isListening: boolean;

  interimTranscript: string;
  finalTranscript: string;

  error: string;

  startListening: (
    language?: string,
  ) => void;

  stopListening: () => void;
  resetTranscript: () => void;
}

export function useSpeechRecognition():
  UseSpeechRecognitionResult {
  const [
    isSupported,
    setIsSupported,
  ] = useState(false);

  const [
    isListening,
    setIsListening,
  ] = useState(false);

  const [
    interimTranscript,
    setInterimTranscript,
  ] = useState("");

  const [
    finalTranscript,
    setFinalTranscript,
  ] = useState("");

  const [error, setError] =
    useState("");

  const recognitionReference =
    useRef<SpeechRecognitionLike | null>(
      null,
    );

  useEffect(() => {
    if (
      typeof window ===
      "undefined"
    ) {
      return;
    }

    const speechWindow =
      window as SpeechWindow;

    const RecognitionConstructor =
      speechWindow.SpeechRecognition ??
      speechWindow.webkitSpeechRecognition;

    setIsSupported(
      Boolean(RecognitionConstructor),
    );

    return () => {
      recognitionReference.current?.abort();

      recognitionReference.current =
        null;
    };
  }, []);

  const startListening =
    useCallback(
      (
        language?: string,
      ): void => {
        if (
          typeof window ===
          "undefined"
        ) {
          return;
        }

        const speechWindow =
          window as SpeechWindow;

        const RecognitionConstructor =
          speechWindow.SpeechRecognition ??
          speechWindow.webkitSpeechRecognition;

        if (!RecognitionConstructor) {
          setIsSupported(false);

          setError(
            "Live browser speech recognition is not supported. Gemini transcription will still be used after recording.",
          );

          return;
        }

        recognitionReference.current?.abort();

        const recognition =
          new RecognitionConstructor();

        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;

        recognition.lang =
          language ||
          navigator.language ||
          "en-US";

        recognition.onstart = () => {
          setIsListening(true);
          setError("");
        };

        recognition.onresult = (
          event,
        ) => {
          let interimText = "";
          let finalText = "";

          for (
            let index =
              event.resultIndex;
            index <
            event.results.length;
            index += 1
          ) {
            const result =
              event.results[index];

            const transcript =
              result[0]?.transcript ??
              "";

            if (result.isFinal) {
              finalText += transcript;
            } else {
              interimText += transcript;
            }
          }

          if (finalText.trim()) {
            setFinalTranscript(
              (current) =>
                `${current} ${finalText}`
                  .replace(
                    /\s+/g,
                    " ",
                  )
                  .trim(),
            );
          }

          setInterimTranscript(
            interimText.trim(),
          );
        };

        recognition.onerror = (
          event,
        ) => {
          if (
            event.error ===
              "aborted" ||
            event.error ===
              "no-speech"
          ) {
            return;
          }

          setError(
            event.message ||
              `Speech recognition error: ${event.error}`,
          );
        };

        recognition.onend = () => {
          setIsListening(false);
          setInterimTranscript("");
        };

        recognitionReference.current =
          recognition;

        try {
          recognition.start();
        } catch {
          setError(
            "Browser speech recognition could not be started.",
          );

          setIsListening(false);
        }
      },
      [],
    );

  const stopListening =
    useCallback(() => {
      const recognition =
        recognitionReference.current;

      if (!recognition) {
        return;
      }

      try {
        recognition.stop();
      } catch {
        recognition.abort();
      }
    }, []);

  const resetTranscript =
    useCallback(() => {
      setInterimTranscript("");
      setFinalTranscript("");
      setError("");
    }, []);

  return {
    isSupported,
    isListening,

    interimTranscript,
    finalTranscript,

    error,

    startListening,
    stopListening,
    resetTranscript,
  };
}