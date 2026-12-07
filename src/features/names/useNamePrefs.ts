import { useContext } from 'react';
import { NamePrefsContext } from './namePrefsContext';

export const useNamePrefs = () => useContext(NamePrefsContext);
