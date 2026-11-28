import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuantityStepper } from './QuantityStepper';

describe('QuantityStepper', () => {
  it('steps by 0.5 for weights and by 1 for pieces', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<QuantityStepper value="1" unit="KG" onChange={onChange} />);
    await userEvent.click(screen.getByLabelText('Increase quantity'));
    expect(onChange).toHaveBeenLastCalledWith('1.5');

    rerender(<QuantityStepper value="1" unit="PIECE" onChange={onChange} />);
    await userEvent.click(screen.getByLabelText('Increase quantity'));
    expect(onChange).toHaveBeenLastCalledWith('2');
  });

  it('removes the line when decreasing would reach zero', async () => {
    const onChange = vi.fn();
    const onRemove = vi.fn();
    render(<QuantityStepper value="0.5" unit="KG" onChange={onChange} onRemove={onRemove} />);
    await userEvent.click(screen.getByLabelText('Decrease quantity'));
    expect(onRemove).toHaveBeenCalledOnce();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('accepts a typed fractional amount, and snaps back from garbage', async () => {
    const onChange = vi.fn();
    render(<QuantityStepper value="1" unit="KG" onChange={onChange} />);
    const input = screen.getByLabelText('Quantity in KG');

    await userEvent.clear(input);
    await userEvent.type(input, '0.25');
    await userEvent.tab();
    expect(onChange).toHaveBeenCalledWith('0.25');

    onChange.mockClear();
    await userEvent.clear(input);
    await userEvent.type(input, 'abc');
    await userEvent.tab();
    expect(onChange).not.toHaveBeenCalled();
    expect((input as HTMLInputElement).value).toBe('1'); // reverted to the last valid value
  });
});
