import { describe, expect, it } from 'vitest';
import { STOCK_REASONS, reasonLabel, reasonsFor } from './stockReasons';

describe('stock reasons', () => {
  it('every ready-made reason has English, Hindi and Marathi', () => {
    for (const r of STOCK_REASONS) {
      expect(r.en).toMatch(/^[A-Za-z ]+$/);
      expect(r.hi).toMatch(/[ऀ-ॿ]/);
      expect(r.mr).toMatch(/[ऀ-ॿ]/);
    }
    expect(new Set(STOCK_REASONS.map((r) => r.en)).size).toBe(STOCK_REASONS.length);
  });

  it('offers only reasons that fit the direction', () => {
    const removing = reasonsFor('remove').map((r) => r.en);
    expect(removing).toContain('Damaged');
    expect(removing).not.toContain('Found extra stock');
    const adding = reasonsFor('add').map((r) => r.en);
    expect(adding).toContain('Found extra stock');
    expect(adding).not.toContain('Expired');
    expect(reasonsFor('both')).toHaveLength(STOCK_REASONS.length);
  });

  it('shows saved ready-made reasons in all three languages and typed ones as they are', () => {
    expect(reasonLabel('Expired')).toBe('Expired · एक्सपायर हो गया · मुदत संपली');
    expect(reasonLabel('expired ')).toBe('Expired · एक्सपायर हो गया · मुदत संपली');
    expect(reasonLabel('Diwali puja offering')).toBe('Diwali puja offering');
    expect(reasonLabel(null)).toBeNull();
  });
});
