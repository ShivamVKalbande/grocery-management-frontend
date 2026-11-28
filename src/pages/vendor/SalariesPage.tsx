import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { currentMonth, monthName, rupees, salaryApi } from '../../features/team/salaryApi';

/** Owner: everyone's salary for a month — what's due, what's paid, what's left. */
export default function SalariesPage() {
  const [month, setMonth] = useState(currentMonth());
  const { data, isLoading } = useQuery({ queryKey: ['salaries', month], queryFn: () => salaryApi.summary(month) });
  return (
    <div>
      <h1 className="font-display text-4xl font-bold">Salaries</h1>
      <p className="mt-1 text-ink-soft">Due = salary + bonus − deductions. Paid includes advances. Only you (the owner) see this.</p>
      <label className="mt-5 flex w-fit flex-col gap-1.5 text-sm">
        <span className="font-medium text-ink-soft">Month</span>
        <input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="field" />
      </label>
      <div className="mt-5 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Person</th>
              <th className="px-4 py-2 text-right font-medium">Salary</th>
              <th className="px-4 py-2 text-right font-medium">Bonus</th>
              <th className="px-4 py-2 text-right font-medium">Deductions</th>
              <th className="px-4 py-2 text-right font-medium">Due</th>
              <th className="px-4 py-2 text-right font-medium">Paid</th>
              <th className="px-4 py-2 text-right font-medium">Still to pay</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {data?.data.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-ink-soft">
                  No staff or managers yet. Add them in Team.
                </td>
              </tr>
            )}
            {data?.data.map((r) => (
              <tr key={r.userId}>
                <td className="px-4 py-3">
                  <Link to={`/vendor/team/${r.userId}`} className="font-medium underline underline-offset-2">
                    {r.name}
                  </Link>
                  <span className="ml-2 text-xs text-ink-soft">
                    {r.role === 'SHOP_MANAGER' ? 'Manager' : 'Staff'}
                    {r.status !== 'ACTIVE' ? ' · left' : ''}
                  </span>
                </td>
                <td className="num px-4 py-3 text-right">{r.salary === null ? <span className="text-turmeric-deep">not set</span> : rupees(r.salary)}</td>
                <td className="num px-4 py-3 text-right">{rupees(r.bonus)}</td>
                <td className="num px-4 py-3 text-right">{rupees(r.deductions)}</td>
                <td className="num px-4 py-3 text-right">{rupees(r.due)}</td>
                <td className="num px-4 py-3 text-right">{rupees(r.paid)}</td>
                <td className={`num px-4 py-3 text-right font-medium ${Number(r.balance) > 0 ? 'text-turmeric-deep' : 'text-leaf-deep'}`}>
                  {Number(r.balance) < 0 ? `paid ${rupees(String(-Number(r.balance)))} extra` : rupees(r.balance)}
                </td>
              </tr>
            ))}
          </tbody>
          {data && data.data.length > 0 && (
            <tfoot className="border-t border-ink/15 bg-paper-dim font-medium">
              <tr>
                <td className="px-4 py-2">{monthName(month)}</td>
                <td colSpan={3} />
                <td className="num px-4 py-2 text-right">{rupees(data.totals.due)}</td>
                <td className="num px-4 py-2 text-right">{rupees(data.totals.paid)}</td>
                <td className="num px-4 py-2 text-right">{rupees(data.totals.balance)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
    </div>
  );
}
