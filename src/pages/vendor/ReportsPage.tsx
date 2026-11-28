import { useState } from 'react';
import { fromInputValue, endOfLocalDay, presetRange, toInputValue, type DateRange, type RangePreset } from '../../utils/dateRange';
import { InventoryTab } from './reports/InventoryTab';
import { OrdersTab } from './reports/OrdersTab';
import { PaymentsTab } from './reports/PaymentsTab';
import { ProfitTab } from './reports/ProfitTab';
import { SalesTab } from './reports/SalesTab';

type Tab = 'sales' | 'profit' | 'orders' | 'payments' | 'inventory';
const TABS: { id: Tab; label: string }[] = [
  { id: 'sales', label: 'Sales' },
  { id: 'profit', label: 'Profit' },
  { id: 'orders', label: 'Orders' },
  { id: 'payments', label: 'Payments' },
  { id: 'inventory', label: 'Inventory' },
];
const PRESETS: { id: RangePreset; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: 'month', label: 'This month' },
];

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>('sales');
  const [preset, setPreset] = useState<RangePreset | 'custom'>('30d');
  const [range, setRange] = useState<DateRange>(() => presetRange('30d'));

  const choosePreset = (p: RangePreset) => {
    setPreset(p);
    setRange(presetRange(p));
  };
  const setCustom = (next: Partial<DateRange>) => {
    setPreset('custom');
    setRange((r) => ({ ...r, ...next }));
  };

  return (
    <div>
      <h1 className="font-display text-4xl font-bold">Reports</h1>

      <div role="tablist" className="mt-6 flex gap-1 border-b border-ink/15">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 font-medium ${tab === t.id ? 'border-b-2 border-pen text-ink' : 'text-ink-soft hover:text-ink'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab !== 'inventory' && (
        <div className="mt-5 flex flex-wrap items-end gap-3 text-sm">
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => choosePreset(p.id)} className={`rounded-control border px-3 py-1.5 font-medium ${preset === p.id ? 'border-pen bg-pen text-paper' : 'border-ink/25 hover:border-ink/60'}`}>
              {p.label}
            </button>
          ))}
          <label className="flex flex-col gap-1">
            <span className="text-ink-soft">From</span>
            <input type="date" value={toInputValue(range.from)} max={toInputValue(range.to)} onChange={(e) => e.target.value && setCustom({ from: fromInputValue(e.target.value) })} className="field field-sm" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-ink-soft">To</span>
            <input type="date" value={toInputValue(range.to)} min={toInputValue(range.from)} onChange={(e) => e.target.value && setCustom({ to: endOfLocalDay(fromInputValue(e.target.value)) })} className="field field-sm" />
          </label>
        </div>
      )}

      <div className="mt-6">
        {tab === 'sales' && <SalesTab range={range} />}
        {tab === 'profit' && <ProfitTab range={range} />}
        {tab === 'orders' && <OrdersTab range={range} />}
        {tab === 'payments' && <PaymentsTab range={range} />}
        {tab === 'inventory' && <InventoryTab />}
      </div>
    </div>
  );
}
