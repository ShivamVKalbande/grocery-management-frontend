import { describe, expect, it } from 'vitest';
import { addMoney, isValidQuantity, multiplyMoneyByQuantity, stepQuantity, subtractMoney } from './money';

describe('money math matches the server', () => {
  // These figures come from a real order placed against the running backend:
  // 2.5 kg sugar @ ₹50.00 with 15% off (₹7.50/kg) + 0.375 kg rice @ ₹33.33
  //   -> server returned subtotal 137.50, discount 18.75, grandTotal 118.75
  it('reproduces the server total for an order that forces rounding', () => {
    const sugarSub = multiplyMoneyByQuantity('50.00', '2.5');
    const sugarDisc = multiplyMoneyByQuantity('7.50', '2.5');
    const riceSub = multiplyMoneyByQuantity('33.33', '0.375'); // 12.49875 -> rounds half-up
    expect(sugarSub).toBe('125.00');
    expect(sugarDisc).toBe('18.75');
    expect(riceSub).toBe('12.50');

    const subtotal = addMoney(sugarSub, riceSub);
    const discount = sugarDisc;
    expect(subtotal).toBe('137.50');
    expect(subtractMoney(subtotal, discount)).toBe('118.75');
  });

  it('never drifts the way floating point does', () => {
    expect(0.1 + 0.2).not.toBe(0.3); // the problem we are avoiding
    expect(addMoney('0.10', '0.20')).toBe('0.30');
    expect(multiplyMoneyByQuantity('19.99', '3')).toBe('59.97');
  });
});

describe('quantity helpers', () => {
  it('accepts only positive amounts with at most 3 decimals', () => {
    expect(isValidQuantity('0.25')).toBe(true);
    expect(isValidQuantity('2')).toBe(true);
    for (const bad of ['', '0', '0.000', '-1', '1.2345', 'abc', '1e3', '1,5']) expect(isValidQuantity(bad)).toBe(false);
  });

  it('steps up and down, and signals removal at zero', () => {
    expect(stepQuantity('1', '0.5', 1)).toBe('1.5');
    expect(stepQuantity('1.5', '0.5', -1)).toBe('1');
    expect(stepQuantity('10', '1', 1)).toBe('11');
    expect(stepQuantity('0.5', '0.5', -1)).toBeNull();
  });
});

describe('averageMoney', () => {
  it('divides a total by a count, rounding half up, and copes with zero orders', async () => {
    const { averageMoney } = await import('./money');
    expect(averageMoney('30.30', 3)).toBe('10.10');
    expect(averageMoney('100.00', 3)).toBe('33.33');
    expect(averageMoney('0.05', 2)).toBe('0.03'); // 0.025 rounds up
    expect(averageMoney('0.00', 0)).toBe('0.00');
  });
});

describe('percentOf', () => {
  it('gives a one-decimal percentage, half up, matching the server', async () => {
    const { percentOf } = await import('./money');
    expect(percentOf('10.00', '50.00')).toBe('20.0');
    expect(percentOf('5.00', '45.00')).toBe('11.1');
    expect(percentOf('-10.00', '30.00')).toBe('-33.3');
    expect(percentOf('1.00', '0.00')).toBeNull();
  });
});
