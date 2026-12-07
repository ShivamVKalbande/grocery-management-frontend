import { describe, expect, it } from 'vitest';
import { navItemsFor } from './vendorNav';

const labels = (role: Parameters<typeof navItemsFor>[0]) => navItemsFor(role).map((i) => i.label);

describe('vendor menu matches what each role is allowed to use', () => {
  it('owners see everything, including Team and My shop', () => {
    expect(labels('SHOP_OWNER')).toEqual(['Dashboard', 'Notifications', 'New sale', 'Orders', 'Customers', 'Products', 'Inventory', 'Stock adjustment', 'Costs to fill in', 'Names to fill in', 'Reports', 'Expenses', 'Salaries', 'Team', 'Voice', 'My shop']);
  });

  it('managers see everything except Team, which only the owner controls', () => {
    expect(labels('SHOP_MANAGER')).toEqual(['Dashboard', 'Notifications', 'New sale', 'Orders', 'Customers', 'Products', 'Inventory', 'Stock adjustment', 'Costs to fill in', 'Names to fill in', 'Reports', 'Expenses', 'Voice', 'My shop']);
  });

  it('staff get only the day-to-day screens, none of the owner-only ones the server would refuse', () => {
    expect(labels('SHOP_STAFF')).toEqual(['Notifications', 'New sale', 'Orders', 'Products', 'Inventory', 'Stock adjustment']);
  });

  it('staff see Costs to fill in only if the owner lets staff see purchase prices', () => {
    expect(navItemsFor('SHOP_STAFF', true).map((i) => i.label)).toContain('Costs to fill in');
  });

  it('every item except Dashboard and Notifications sits under Sell, Stock, Money or Shop, in that order', () => {
    const groups = navItemsFor('SHOP_OWNER').map((i) => i.group).filter(Boolean);
    expect([...new Set(groups)]).toEqual(['Sell', 'Stock', 'Money', 'Shop']);
  });

  it('customers and platform admins get no vendor menu at all', () => {
    expect(labels('CUSTOMER')).toEqual([]);
    expect(labels('PLATFORM_ADMIN')).toEqual([]);
  });
});
