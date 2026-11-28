import { describe, expect, it } from 'vitest';
import { formatQty, trimQty } from './quantity';

describe('stock quantities', () => {
  it('drop the zeros nobody needs', () => {
    expect(trimQty('12.000')).toBe('12');
    expect(trimQty('99.850')).toBe('99.85');
    expect(trimQty('0.500')).toBe('0.5');
    expect(trimQty('1000.001')).toBe('1000.001');
    expect(trimQty('-0.300')).toBe('-0.3');
    expect(trimQty(5)).toBe('5');
  });
  it('read with their unit', () => {
    expect(formatQty('12.000', 'PIECE')).toBe('12 pieces');
    expect(formatQty('1.000', 'PIECE')).toBe('1 piece');
    expect(formatQty('3.000', 'KG')).toBe('3 kg');
    expect(formatQty('0.500', 'LITER')).toBe('0.5 litres');
    expect(formatQty('250', 'GRAM')).toBe('250 g');
  });
});
