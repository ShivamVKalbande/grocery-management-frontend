import { createContext } from 'react';
import { DEFAULT_NAME_PREFS, type NamePrefs } from './names';

export const NamePrefsContext = createContext<NamePrefs>(DEFAULT_NAME_PREFS);
