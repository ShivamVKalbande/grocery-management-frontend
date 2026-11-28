/** Languages the browser can listen in for product search. The choice is remembered on this device. */
export const VOICE_LANGUAGES = [
  { code: 'mr-IN', label: 'मराठी', short: 'मरा', example: '“मला साखर दाखवा”' },
  { code: 'hi-IN', label: 'हिंदी', short: 'हिं', example: '“मुझे चीनी दिखाओ”' },
  { code: 'en-IN', label: 'English', short: 'EN', example: '“show me sugar”' },
] as const;

export const LANG_KEY = 'voiceSearchLang';

export function savedLang(): string {
  try {
    const v = localStorage.getItem(LANG_KEY);
    return VOICE_LANGUAGES.some((l) => l.code === v) ? v! : 'en-IN';
  } catch {
    return 'en-IN';
  }
}

export function saveLang(code: string) {
  try {
    localStorage.setItem(LANG_KEY, code);
  } catch {
    /* private mode: just not remembered */
  }
}
