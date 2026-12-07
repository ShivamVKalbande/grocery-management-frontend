import { describe, expect, it } from 'vitest';
import { choiceLabel, namesText, parseChoice, pickNames } from './names';

const sugar = { name: 'Sugar', nameMr: 'साखर', nameHi: 'चीनी' };

describe('picking names to show', () => {
  it('main and second in the chosen languages', () => {
    expect(pickNames(sugar, { main: 'mr', second: 'hi' })).toEqual({ main: 'साखर', mainLang: 'mr', second: 'चीनी', secondLang: 'hi' });
    expect(pickNames(sugar, { main: 'en', second: 'none' })).toEqual({ main: 'Sugar', mainLang: 'en', second: null, secondLang: null });
  });

  it('missing or blank names fall back to English and are never shown twice', () => {
    expect(pickNames({ name: 'Rava', nameMr: '  ' }, { main: 'mr', second: 'en' })).toEqual({ main: 'Rava', mainLang: 'en', second: null, secondLang: null });
    expect(pickNames({ name: 'Rava', nameMr: 'रवा' }, { main: 'en', second: 'hi' }).second).toBeNull();
  });

  it('plain text and labels', () => {
    expect(namesText(sugar, { main: 'mr', second: 'en' })).toBe('साखर (Sugar)');
    expect(choiceLabel(parseChoice('mr-en'))).toBe('मराठी + English');
    expect(choiceLabel(parseChoice('hi-none'))).toBe('हिंदी only');
  });
});
