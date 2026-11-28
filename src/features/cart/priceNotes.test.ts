import { describe, expect, it } from 'vitest';
import { stepsText } from './priceNotes';

describe('price parts on older bills', () => {
  it('writes the parts after any discount', () => {
    expect(stepsText([{ quantity: '1.000', unitPrice: '80.00' }, { quantity: '1.000', unitPrice: '85.00' }])).toBe('1 × ₹80.00 + 1 × ₹85.00');
    expect(stepsText([{ quantity: '1.500', unitPrice: '80.00', discountPerUnit: '8.00' }, { quantity: '2.000', unitPrice: '85.00', discountPerUnit: '8.50' }])).toBe('1.5 × ₹72.00 + 2 × ₹76.50');
  });
});
