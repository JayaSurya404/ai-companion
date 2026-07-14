interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  readonly isFinal: boolean;
  readonly length: number;

  item(
    index: number,
  ): BrowserSpeechRecognitionAlternative;

  [index: number]:
    BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionResultList {
  readonly length: number;

  item(
    index: number,
  ): BrowserSpeechRecognitionResult;

  [index: number]:
    BrowserSpeechRecognitionResult;
}

interface BrowserSpeechRecognitionEvent
  extends Event {
  readonly resultIndex: number;
  readonly results:
    BrowserSpeechRecognitionResultList;
}

interface BrowserSpeechRecognitionErrorEvent
  extends Event {
  readonly error: string;
  readonly message: string;
}

interface BrowserSpeechRecognition
  extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  maxAlternatives: number;

  start(): void;
  stop(): void;
  abort(): void;

  onstart:
    | (() => void)
    | null;

  onend:
    | (() => void)
    | null;

  onresult:
    | ((
        event:
          BrowserSpeechRecognitionEvent,
      ) => void)
    | null;

  onerror:
    | ((
        event:
          BrowserSpeechRecognitionErrorEvent,
      ) => void)
    | null;
}

interface BrowserSpeechRecognitionConstructor {
  new (): BrowserSpeechRecognition;
}

interface Window {
  SpeechRecognition?:
    BrowserSpeechRecognitionConstructor;

  webkitSpeechRecognition?:
    BrowserSpeechRecognitionConstructor;
}