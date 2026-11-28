import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MrpSavings } from './MrpSavings';
import { PriceWithMrp } from './PriceWithMrp';

describe('MRP and our price', () => {
  it('shows our price, the MRP struck through and the saving', () => {
    const { container } = render(<PriceWithMrp price="58.00" mrp="62.00" normal="60.00" unit="PIECE" />);
    expect(container.textContent).toBe('₹58.00 / PIECEMRP ₹62.00Save ₹4.00 (6%)');
  });
  it('loose goods with an offer compare with the normal price instead', () => {
    const { container } = render(<PriceWithMrp price="41.40" mrp={null} normal="46.00" unit="KG" />);
    expect(container.textContent).toBe('₹41.40 / KG₹46.00Save ₹4.60 (10%)');
  });
  it('selling at the MRP just shows the MRP, with no saving', () => {
    const { container } = render(<PriceWithMrp price="28.00" mrp="28.00" normal="28.00" unit="PIECE" />);
    expect(container.textContent).toBe('₹28.00 / PIECEMRP ₹28.00');
  });
  it('nothing to compare: just the price', () => {
    expect(render(<PriceWithMrp price="46.00" mrp={null} normal="46.00" unit="KG" />).container.textContent).toBe('₹46.00 / KG');
  });
  it('the saving line under a total appears only when there is one', () => {
    expect(render(<MrpSavings amount="12.00" />).container.textContent).toBe('You save on MRP₹12.00');
    expect(render(<MrpSavings amount="0.00" />).container.textContent).toBe('');
  });
});
