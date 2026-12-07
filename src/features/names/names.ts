/** Which languages product names show in: one main name and an optional smaller second name. */
export type NameLang = 'en' | 'hi' | 'mr';
export type SecondLang = NameLang | 'none';
export interface NamePrefs {
  main: NameLang;
  second: SecondLang;
}

/** A new shop's default, and what screens use before the shop's setting has loaded. */
export const DEFAULT_NAME_PREFS: NamePrefs = { main: 'en', second: 'mr' };

export const LANG_LABEL: Record<NameLang, string> = { en: 'English', hi: 'हिंदी', mr: 'मराठी' };

/** The ready-made choices, written the way they look: "मराठी + English". */
export const NAME_CHOICES: NamePrefs[] = [
  { main: 'en', second: 'mr' },
  { main: 'en', second: 'hi' },
  { main: 'mr', second: 'en' },
  { main: 'hi', second: 'en' },
  { main: 'mr', second: 'hi' },
  { main: 'hi', second: 'mr' },
  { main: 'en', second: 'none' },
  { main: 'mr', second: 'none' },
  { main: 'hi', second: 'none' },
];

export const choiceKey = (p: NamePrefs) => `${p.main}-${p.second}`;
export const choiceLabel = (p: NamePrefs) => (p.second === 'none' ? `${LANG_LABEL[p.main]} only` : `${LANG_LABEL[p.main]} + ${LANG_LABEL[p.second]}`);
export const parseChoice = (key: string): NamePrefs => {
  const [main, second] = key.split('-') as [NameLang, SecondLang];
  return { main, second };
};

export interface Names {
  name: string; // English, always there
  nameHi?: string | null;
  nameMr?: string | null;
}

const inLang = (n: Names, lang: NameLang): string | null => {
  const v = lang === 'en' ? n.name : lang === 'hi' ? n.nameHi : n.nameMr;
  return v && v.trim() ? v.trim() : null;
};

/**
 * The name to show big and the one to show small. A name the shop hasn't filled in falls back to English, so
 * nothing is ever blank; the second name is left out when it would repeat the first.
 */
export function pickNames(n: Names, prefs: NamePrefs): { main: string; mainLang: NameLang; second: string | null; secondLang: NameLang | null } {
  const wanted = inLang(n, prefs.main);
  const main = wanted ?? n.name;
  const mainLang: NameLang = wanted ? prefs.main : 'en';
  if (prefs.second === 'none') return { main, mainLang, second: null, secondLang: null };
  // When the main name had to fall back to English, an English second name would just repeat it.
  const second = inLang(n, prefs.second);
  if (!second || second === main) return { main, mainLang, second: null, secondLang: null };
  return { main, mainLang, second, secondLang: prefs.second };
}

/** One line of text ("साखर (Sugar)") for places that only take plain text: confirm boxes, messages. */
export const namesText = (n: Names, prefs: NamePrefs) => {
  const p = pickNames(n, prefs);
  return p.second ? `${p.main} (${p.second})` : p.main;
};
