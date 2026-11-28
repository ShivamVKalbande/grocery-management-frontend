import { useCallback, useRef, useState } from 'react';

// Minimal typings — the Web Speech API isn't in TypeScript's DOM lib everywhere.
interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: SpeechRecognitionCtor; webkitSpeechRecognition?: SpeechRecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Browser speech-to-text. The audio never reaches our server — only the transcript does. `lang` picks the
 * language the browser listens for: en-IN, hi-IN (Hindi) or mr-IN (Marathi). Customer search understands all
 * three (the backend drops words like "मला … दाखवा" / "मुझे … चाहिए"); vendor commands are English only.
 */
export function useVoiceSearch(onTranscript: (text: string) => void, onError: (message: string) => void, lang: string = 'en-IN') {
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const supported = getCtor() !== null;

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) return onError('Voice search isn’t supported in this browser. Try Chrome or Edge.');
    const rec = new Ctor();
    rec.lang = lang;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (e) => onTranscript(e.results[0][0].transcript);
    rec.onerror = (e) =>
      onError(e.error === 'not-allowed' ? 'Microphone access was blocked. Allow it in your browser to use voice search.' : 'Couldn’t hear that. Please try again.');
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  }, [onTranscript, onError, lang]);

  const stop = useCallback(() => recRef.current?.stop(), []);
  return { supported, listening, start, stop };
}
