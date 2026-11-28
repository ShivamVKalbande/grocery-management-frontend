import toast from 'react-hot-toast';
import { useState } from 'react';
import { catalogApi } from '../catalog/catalogApi';
import { useVoiceSearch } from '../../hooks/useVoiceSearch';
import { apiErrorMessage } from '../../services/apiClient';
import { saveLang, savedLang, VOICE_LANGUAGES } from './voiceLanguages';

/**
 * A mic next to a shop search box: say "sugar", "show me Tata salt", "मला साखर दाखवा" or "मुझे चीनी दिखाओ" and the
 * box is filled with the product name, as if typed. Speech is turned into text by the browser; the server only
 * tidies the words ("show me …" dropped). Hidden where the browser can't listen.
 */
export function VoiceSearchButton({ onTerm, label = 'Search by voice' }: { onTerm: (term: string) => void; label?: string }) {
  const [lang, setLang] = useState(savedLang);
  const chosen = VOICE_LANGUAGES.find((l) => l.code === lang) ?? VOICE_LANGUAGES[2];
  const { supported, listening, start, stop } = useVoiceSearch(
    async (transcript) => {
      try {
        const res = await catalogApi.voiceSearch(transcript);
        onTerm(res.query);
      } catch (err) {
        toast.error(apiErrorMessage(err));
      }
    },
    (message) => toast.error(message),
    lang
  );
  if (!supported) return null;

  return (
    <div className="flex shrink-0 items-stretch overflow-hidden rounded-control border border-ink/20">
      <button
        type="button"
        onClick={listening ? stop : start}
        aria-pressed={listening}
        aria-label={listening ? 'Stop listening' : label}
        title={listening ? undefined : `Tap and say ${chosen.example}`}
        className={`flex min-h-11 items-center gap-1.5 px-3 text-sm font-semibold ${listening ? 'bg-brick text-paper motion-safe:animate-pulse' : 'bg-pen-tint text-pen-deep hover:bg-pen/15'}`}
      >
        <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <rect x="7" y="2.5" width="6" height="10" rx="3" />
          <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" />
        </svg>
        <span className="hidden sm:inline">{listening ? 'Listening…' : 'Voice'}</span>
      </button>
      <select
        aria-label="Language for voice search"
        value={lang}
        onChange={(e) => {
          setLang(e.target.value);
          saveLang(e.target.value);
        }}
        className="border-l border-ink/15 bg-paper px-1.5 text-sm"
      >
        {VOICE_LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.short}
          </option>
        ))}
      </select>
    </div>
  );
}
