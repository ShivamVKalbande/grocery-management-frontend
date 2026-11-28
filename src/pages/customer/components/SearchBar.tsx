import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { catalogApi } from '../../../features/catalog/catalogApi';
import { useVoiceSearch } from '../../../hooks/useVoiceSearch';
import { apiErrorMessage } from '../../../services/apiClient';
import { LANG_KEY, savedLang, VOICE_LANGUAGES } from '../../../features/voice/voiceLanguages';

export { VOICE_LANGUAGES } from '../../../features/voice/voiceLanguages';

/** How long after the last key press the search runs. Short enough to feel instant, long enough not to search every letter. */
export const SEARCH_DELAY_MS = 400;

/**
 * Text + voice product search. Results update as you type (after a short pause); Enter searches at once.
 * Both typing and voice end in the same place: onSearch(term).
 */
export function SearchBar({ initial = '', onSearch }: { initial?: string; onSearch: (term: string) => void }) {
  const [term, setTerm] = useState(initial);
  const sent = useRef(initial.trim()); // the last term handed to onSearch, so the same search isn't run twice
  const send = (t: string) => {
    const v = t.trim();
    if (v === sent.current) return;
    sent.current = v;
    onSearch(v);
  };

  // The page changed the search itself (e.g. Back button): show it.
  useEffect(() => {
    if (initial.trim() !== sent.current) {
      sent.current = initial.trim();
      setTerm(initial);
    }
  }, [initial]);

  // Search after a pause in typing.
  useEffect(() => {
    const t = setTimeout(() => send(term), SEARCH_DELAY_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [term]);
  const [lang, setLang] = useState(savedLang);
  const chosen = VOICE_LANGUAGES.find((l) => l.code === lang) ?? VOICE_LANGUAGES[2];

  const { supported, listening, start, stop } = useVoiceSearch(
    async (transcript) => {
      try {
        // The backend's voice parser strips lead-ins like "show me …" and returns the search term.
        const res = await catalogApi.voiceSearch(transcript);
        setTerm(res.query);
        send(res.query);
      } catch (err) {
        toast.error(apiErrorMessage(err));
      }
    },
    (message) => toast.error(message),
    lang
  );

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        send(term);
      }}
      className="flex items-stretch gap-2"
    >
      {/* One bar: type, or tap the mic and speak. The language for speaking sits beside it. */}
      <div className="relative flex min-w-0 flex-1 items-center rounded-panel border border-ink/25 bg-paper focus-within:border-pen focus-within:shadow-[0_0_0_3px_var(--color-pen-tint)]">
        <svg aria-hidden viewBox="0 0 20 20" className="ml-3.5 size-5 shrink-0 text-ink-soft" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="8.5" cy="8.5" r="5" />
          <path d="M12.5 12.5 17 17" />
        </svg>
        <label htmlFor="product-search" className="sr-only">
          Search products
        </label>
        <input
          id="product-search"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder="Search: sugar, साखर, चीनी…"
          className="h-13 min-w-0 flex-1 bg-transparent px-3 text-[1.0625rem] outline-none placeholder:text-ink-soft/70 [&::-webkit-search-cancel-button]:hidden"
        />
        {term && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setTerm('');
              send('');
            }}
            className="grid size-9 shrink-0 place-items-center rounded-full text-xl text-ink-soft hover:bg-paper-dim hover:text-ink"
          >
            ×
          </button>
        )}
        {supported && (
          <button
            type="button"
            onClick={listening ? stop : start}
            aria-pressed={listening}
            aria-label={listening ? 'Stop listening' : 'Search by voice'}
            title={listening ? undefined : `Tap and say ${chosen.example}`}
            className={`m-1.5 flex h-10 shrink-0 items-center gap-1.5 rounded-control px-3 text-sm font-semibold ${
              listening ? 'bg-brick text-paper motion-safe:animate-pulse' : 'bg-turmeric text-ink hover:bg-[#e3a100]'
            }`}
          >
            <svg aria-hidden viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <rect x="7" y="2.5" width="6" height="10" rx="3" />
              <path d="M4.5 9.5a5.5 5.5 0 0 0 11 0M10 15v2.5" />
            </svg>
            <span className="hidden sm:inline">{listening ? 'Listening…' : 'Voice'}</span>
          </button>
        )}
      </div>
      {supported && (
        <label className="flex shrink-0">
          <span className="sr-only">Speak in</span>
          <select
            aria-label="Language for voice search"
            value={lang}
            onChange={(e) => {
              setLang(e.target.value);
              try {
                localStorage.setItem(LANG_KEY, e.target.value);
              } catch {
                /* private mode: the choice just isn't remembered */
              }
            }}
            className="field h-auto w-24 rounded-panel text-sm sm:w-32"
          >
            {VOICE_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      )}
    </form>
  );
}
