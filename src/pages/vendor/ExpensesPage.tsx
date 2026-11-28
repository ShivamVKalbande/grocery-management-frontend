import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { CategoryPicker } from '../../features/expenses/CategoryPicker';
import { translatedCategory } from '../../features/expenses/categories';
import {
  expensesApi,
  METHOD_LABEL,
  type DueBill,
  type Expense,
  type MonthlyBill,
  type PayMethod,
} from '../../features/expenses/expensesApi';
import { currentMonth, monthName, rupees, today } from '../../features/team/salaryApi';
import { apiErrorMessage } from '../../services/apiClient';

const MONEY = /^\d{1,10}(\.\d{1,2})?$/;
const validAmount = (v: string) => MONEY.test(v.trim()) && Number(v) > 0;
const dayName = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

function useRefresh() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: ['expenses'] });
    queryClient.invalidateQueries({ queryKey: ['reports'] });
  };
}

/**
 * Expenses: what the shop spends to run — electricity, rent, WiFi… (buying stock and salaries are counted
 * elsewhere). Monthly bills show as due each month until marked paid. Owner and managers.
 */
export default function ExpensesPage() {
  const [month, setMonth] = useState(currentMonth());
  const { data, isLoading, isError } = useQuery({ queryKey: ['expenses', month], queryFn: () => expensesApi.month(month) });
  const [editing, setEditing] = useState<Expense | 'new' | null>(null);
  const [paying, setPaying] = useState<DueBill | null>(null);
  const [managingBills, setManagingBills] = useState(false);
  const up = data ? Number(data.change) : 0;

  return (
    <div className="max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-bold">Expenses</h1>
          <p className="mt-1 text-ink-soft">Electricity, rent, WiFi and other running costs. They come off your profit in Reports.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setManagingBills(true)}>
            Monthly bills
          </Button>
          <Button onClick={() => setEditing('new')}>Add expense</Button>
        </div>
      </div>

      <label className="mt-5 flex w-fit flex-col gap-1.5 text-sm">
        <span className="font-medium text-ink-soft">Month</span>
        <input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="field" />
      </label>

      {isLoading && <p className="mt-6 text-ink-soft">Loading…</p>}
      {isError && <p className="mt-6 text-brick">Could not load expenses.</p>}

      {data && (
        <>
          <section aria-label="Spent this month" className="mt-6 grid overflow-hidden rounded-panel border border-ink/15 sm:grid-cols-[1.2fr_1fr]">
            <div className="px-6 py-5">
              <div className="text-sm text-ink-soft">Spent in {monthName(month)}</div>
              <div className="num mt-1 font-display text-5xl leading-none font-extrabold">{rupees(data.total)}</div>
            </div>
            <div className="border-t border-ink/10 px-6 py-5 sm:border-t-0 sm:border-l">
              <div className="text-sm text-ink-soft">Last month</div>
              <div className="num mt-1 font-display text-2xl font-bold">{rupees(data.lastMonthTotal)}</div>
              {Number(data.lastMonthTotal) > 0 && up !== 0 && (
                <div className={`num mt-1 text-sm font-medium ${up > 0 ? 'text-brick' : 'text-leaf-deep'}`}>
                  {up > 0 ? `${rupees(data.change)} more` : `${rupees(String(-up))} less`} than last month
                </div>
              )}
            </div>
          </section>

          {data.due.length > 0 && (
            <section aria-label="Bills due" className="mt-8">
              <h2 className="font-display text-2xl font-bold">Bills due in {monthName(month)}</h2>
              <ul className="mt-3 divide-y divide-ink/10 overflow-hidden rounded-panel border border-turmeric/60 bg-turmeric-tint/40">
                {data.due.map((b) => (
                  <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <div className="font-medium">
                        {b.name}{' '}
                        {b.state === 'LATE' ? <Badge tone="brick">Late</Badge> : b.state === 'TODAY' ? <Badge tone="turmeric">Due today</Badge> : null}
                      </div>
                      <div className="text-sm text-ink-soft">
                        Due {dayName(b.dueOn)} · {b.amount ? <span className="num">{rupees(b.amount)}</span> : b.lastPaid ? <>last time <span className="num">{rupees(b.lastPaid)}</span></> : 'amount changes'}
                      </div>
                    </div>
                    <Button variant="leaf" onClick={() => setPaying(b)}>
                      Mark paid
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-label="Expenses this month" className="mt-8">
            <h2 className="font-display text-2xl font-bold">Spent</h2>
            {data.expenses.length === 0 ? (
              <p className="mt-3 rounded-panel border border-ink/15 px-4 py-6 text-ink-soft">Nothing recorded for {monthName(month)} yet.</p>
            ) : (
              <ul className="mt-3 divide-y divide-ink/10 overflow-hidden rounded-panel border border-ink/15">
                {data.expenses.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-3 px-4 py-3">
                    <div className="min-w-0">
                      <div className="font-medium">{e.note && e.billId ? e.note : e.category}</div>
                      <div className="text-sm text-ink-soft">
                        {e.billId ? `${e.category} · ` : ''}
                        {translatedCategory(e.category) && <span>{translatedCategory(e.category)} · </span>}
                        {dayName(e.paidOn)} · {METHOD_LABEL[e.method]}
                        {e.recordedBy ? ` · ${e.recordedBy}` : ''}
                      </div>
                      {e.note && !e.billId && <div className="text-sm">{e.note}</div>}
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <span className="num font-semibold">{rupees(e.amount)}</span>
                      <button type="button" className="text-sm text-pen underline underline-offset-2" onClick={() => setEditing(e)}>
                        Edit<span className="sr-only"> {e.category} {e.amount}</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {data.byCategory.length > 0 && (
            <section aria-label="By category" className="mt-8">
              <h2 className="font-display text-2xl font-bold">By category</h2>
              <div className="mt-3 overflow-x-auto rounded-panel border border-ink/15">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-ink/15 bg-paper-dim">
                    <tr>
                      <th className="px-4 py-2 font-medium">Category</th>
                      <th className="px-4 py-2 text-right font-medium">{monthName(month)}</th>
                      <th className="px-4 py-2 text-right font-medium">Last month</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/10">
                    {data.byCategory.map((c) => (
                      <tr key={c.category}>
                        <td className="px-4 py-2.5">
                          {c.category}
                          {translatedCategory(c.category) && <span className="block text-xs text-ink-soft">{translatedCategory(c.category)}</span>}
                        </td>
                        <td className="num px-4 py-2.5 text-right font-medium">{rupees(c.total)}</td>
                        <td className="num px-4 py-2.5 text-right text-ink-soft">{rupees(c.lastMonth)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}

      {editing && <ExpenseModal expense={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
      {paying && <PayBillModal bill={paying} month={month} onClose={() => setPaying(null)} />}
      {managingBills && <MonthlyBillsModal onClose={() => setManagingBills(false)} />}
    </div>
  );
}

function MethodPicker({ value, onChange }: { value: PayMethod; onChange: (m: PayMethod) => void }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium text-ink-soft">Paid by</legend>
      <div className="flex gap-2">
        {(['CASH', 'UPI', 'BANK'] as PayMethod[]).map((m) => (
          <label key={m} className={`flex min-h-11 cursor-pointer items-center rounded-control border px-4 ${value === m ? 'border-pen bg-pen-tint font-semibold text-pen-deep' : 'border-ink/20'}`}>
            <input type="radio" name="method" className="sr-only" checked={value === m} onChange={() => onChange(m)} />
            {METHOD_LABEL[m]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ExpenseModal({ expense, onClose }: { expense: Expense | null; onClose: () => void }) {
  const refresh = useRefresh();
  const [category, setCategory] = useState(expense?.category ?? '');
  const [amount, setAmount] = useState(expense ? String(Number(expense.amount)) : '');
  const [paidOn, setPaidOn] = useState(expense?.paidOn ?? today());
  const [method, setMethod] = useState<PayMethod>(expense?.method ?? 'CASH');
  const [note, setNote] = useState(expense?.note ?? '');
  const [tried, setTried] = useState(false);

  const save = useMutation({
    mutationFn: () => {
      const input = { category: category.trim(), amount: amount.trim(), paidOn, method, note: note.trim() || null };
      return expense ? expensesApi.update(expense.id, input) : expensesApi.add(input);
    },
    onSuccess: () => {
      toast.success(expense ? 'Saved' : 'Expense added');
      refresh();
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
  const remove = useMutation({
    mutationFn: () => expensesApi.remove(expense!.id),
    onSuccess: () => {
      toast.success(expense?.billId ? 'Removed — the bill shows as due again' : 'Removed');
      refresh();
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const problems = { category: !category.trim() ? 'Choose what it was for' : undefined, amount: !validAmount(amount) ? 'An amount like 1500 or 1500.50' : undefined };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!problems.category && !problems.amount) save.mutate();
  };

  return (
    <Modal title={expense ? 'Edit expense' : 'Add expense'} onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        {expense?.billId ? (
          <p className="text-sm text-ink-soft">
            Payment of the monthly bill <span className="font-medium text-ink">{expense.note}</span> ({expense.category}).
          </p>
        ) : (
          <CategoryPicker value={category} onChange={setCategory} error={tried ? problems.category : undefined} />
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink-soft">Amount (₹)</span>
            <input className="field num" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} aria-invalid={tried && !!problems.amount} />
            </label>
            {tried && problems.amount && <span className="text-sm text-brick">{problems.amount}</span>}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink-soft">Date paid</span>
            <input className="field" type="date" max={today()} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
          </label>
        </div>
        <MethodPicker value={method} onChange={setMethod} />
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink-soft">Note (optional)</span>
          <input className="field" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Bill no. 4521" />
        </label>
        <Button type="submit" loading={save.isPending} className="mt-1">
          {expense ? 'Save' : 'Add expense'}
        </Button>
        {expense && (
          <button
            type="button"
            className="text-sm text-brick underline underline-offset-2"
            onClick={() => window.confirm('Remove this expense?') && remove.mutate()}
            disabled={remove.isPending}
          >
            Remove this expense
          </button>
        )}
      </form>
    </Modal>
  );
}

function PayBillModal({ bill, month, onClose }: { bill: DueBill; month: string; onClose: () => void }) {
  const refresh = useRefresh();
  const [amount, setAmount] = useState(bill.amount ? String(Number(bill.amount)) : '');
  const [paidOn, setPaidOn] = useState(today());
  const [method, setMethod] = useState<PayMethod>(bill.method ?? 'UPI');
  const [tried, setTried] = useState(false);
  const pay = useMutation({
    mutationFn: () => expensesApi.payBill(bill.id, { month, amount: amount.trim(), paidOn, method }),
    onSuccess: () => {
      toast.success(`${bill.name} marked paid`);
      refresh();
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
  return (
    <Modal title={`Pay ${bill.name}`} onClose={onClose} accent="leaf">
      <form
        className="flex flex-col gap-4"
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (validAmount(amount)) pay.mutate();
        }}
      >
        <p className="text-sm text-ink-soft">
          {bill.category} for {monthName(month)}.{' '}
          {!bill.amount && bill.lastPaid && (
            <>
              Last time it was <span className="num">{rupees(bill.lastPaid)}</span>.
            </>
          )}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink-soft">Amount (₹)</span>
            <input className="field num" inputMode="decimal" autoFocus={!bill.amount} value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            {tried && !validAmount(amount) && <span className="text-sm text-brick">An amount like 1840 or 1840.50</span>}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium text-ink-soft">Date paid</span>
            <input className="field" type="date" max={today()} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
          </label>
        </div>
        <MethodPicker value={method} onChange={setMethod} />
        <Button type="submit" variant="leaf" loading={pay.isPending}>
          Mark paid
        </Button>
      </form>
    </Modal>
  );
}

function MonthlyBillsModal({ onClose }: { onClose: () => void }) {
  const refresh = useRefresh();
  const queryClient = useQueryClient();
  const { data: bills } = useQuery({ queryKey: ['expenses', 'bills'], queryFn: expensesApi.bills });
  const [adding, setAdding] = useState(false);
  const toggle = useMutation({
    mutationFn: (b: MonthlyBill) => expensesApi.updateBill(b.id, { active: !b.active }),
    onSuccess: (b) => {
      toast.success(b.active ? `${b.name} started again` : `${b.name} stopped`);
      queryClient.invalidateQueries({ queryKey: ['expenses'] });
      refresh();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <Modal title="Monthly bills" onClose={onClose} size="lg">
      <p className="text-sm text-ink-soft">
        Bills that come every month. Each month they show under <span className="font-medium text-ink">Bills due</span> with a reminder on the day,
        until you mark them paid.
      </p>
      <ul className="mt-4 divide-y divide-ink/10 rounded-panel border border-ink/15">
        {bills?.length === 0 && <li className="px-4 py-4 text-ink-soft">No monthly bills yet.</li>}
        {bills?.map((b) => (
          <li key={b.id} className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 ${b.active ? '' : 'opacity-60'}`}>
            <div>
              <div className="font-medium">
                {b.name} {!b.active && <Badge tone="neutral">Stopped</Badge>}
              </div>
              <div className="text-sm text-ink-soft">
                {b.category} · every month on the {ordinal(b.dayOfMonth)} · {b.amount ? <span className="num">{rupees(b.amount)}</span> : 'amount changes'}
              </div>
            </div>
            <button type="button" className="text-sm text-pen underline underline-offset-2" onClick={() => toggle.mutate(b)} disabled={toggle.isPending}>
              {b.active ? 'Stop' : 'Start again'}
              <span className="sr-only"> {b.name}</span>
            </button>
          </li>
        ))}
      </ul>
      {adding ? (
        <AddBillForm onDone={() => setAdding(false)} />
      ) : (
        <Button variant="outline" className="mt-4" onClick={() => setAdding(true)}>
          Add a monthly bill
        </Button>
      )}
    </Modal>
  );
}

function AddBillForm({ onDone }: { onDone: () => void }) {
  const refresh = useRefresh();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [day, setDay] = useState('5');
  const [tried, setTried] = useState(false);
  const problems = {
    name: !name.trim() ? 'A name, like "Shop rent"' : undefined,
    category: !category.trim() ? 'Choose what it is for' : undefined,
    amount: amount.trim() && !validAmount(amount) ? 'An amount, or leave empty if it changes' : undefined,
  };
  const add = useMutation({
    mutationFn: () => expensesApi.addBill({ name: name.trim(), category: category.trim(), amount: amount.trim() || null, dayOfMonth: Number(day) }),
    onSuccess: (b) => {
      toast.success(`${b.name} added`);
      refresh();
      onDone();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
  return (
    <form
      className="mt-4 flex flex-col gap-4 rounded-panel border border-ink/15 p-4"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (!problems.name && !problems.category && !problems.amount) add.mutate();
      }}
    >
      <div className="flex flex-col gap-1.5">
        <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink-soft">Name</span>
        <input className="field" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="e.g. Shop rent, Jio WiFi" />
        </label>
        {tried && problems.name && <span className="text-sm text-brick">{problems.name}</span>}
      </div>
      <CategoryPicker value={category} onChange={setCategory} error={tried ? problems.category : undefined} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink-soft">Usual amount (₹, optional)</span>
          <input className="field num" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Leave empty if it changes" />
          </label>
          {tried && problems.amount && <span className="text-sm text-brick">{problems.amount}</span>}
        </div>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium text-ink-soft">Due every month on</span>
          <select className="field" value={day} onChange={(e) => setDay(e.target.value)}>
            {Array.from({ length: 28 }, (_, i) => i + 1).map((d) => (
              <option key={d} value={d}>
                the {ordinal(d)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="flex gap-3">
        <Button type="submit" loading={add.isPending}>
          Add bill
        </Button>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
