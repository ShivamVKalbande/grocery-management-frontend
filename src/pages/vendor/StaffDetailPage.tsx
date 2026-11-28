import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { Select } from '../../components/ui/Select';
import { currentMonth, monthName, rupees, salaryApi, today, type PaymentKind, type PaymentMethod, type StaffDetails, type StaffProfile } from '../../features/team/salaryApi';
import { apiErrorMessage } from '../../services/apiClient';

const KIND_LABEL: Record<PaymentKind, string> = { SALARY: 'Salary paid', ADVANCE: 'Advance', BONUS: 'Bonus', DEDUCTION: 'Deduction' };
const MONEY = /^\d{1,8}(\.\d{1,2})?$/;

/** Owner: one team member's details, salary (with history) and payments by month. */
export default function StaffDetailPage() {
  const userId = Number(useParams().userId);
  const { data, isLoading } = useQuery({ queryKey: ['staff', userId], queryFn: () => salaryApi.details(userId) });
  if (isLoading || !data) return <p className="text-ink-soft">Loading…</p>;
  return (
    <div className="max-w-4xl">
      <Link to="/vendor/team" className="text-sm text-ink-soft hover:text-ink">
        ← Team
      </Link>
      <h1 className="mt-2 font-display text-4xl font-bold">{data.member.name ?? data.member.mobile}</h1>
      <p className="mt-1 text-ink-soft">
        {data.member.role === 'SHOP_MANAGER' ? 'Manager' : 'Staff'} · {data.member.mobile}
        {data.member.status !== 'ACTIVE' ? ' · deactivated' : ''} · Only you (the owner) can see this page.
      </p>
      <Payments userId={userId} hasSalary={data.currentSalary !== null || data.salaryHistory.length > 0} />
      <Salary userId={userId} data={data} />
      <Details key={JSON.stringify(data.profile)} userId={userId} profile={data.profile} />
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8 border border-ink/15 rounded-panel">
      <h2 className="border-b border-ink/15 bg-paper-dim px-4 py-2 font-medium">{title}</h2>
      <div className="p-4">{children}</div>
    </section>
  );
}

function Payments({ userId, hasSalary }: { userId: number; hasSalary: boolean }) {
  const queryClient = useQueryClient();
  const [month, setMonth] = useState(currentMonth());
  const { data } = useQuery({ queryKey: ['staff', userId, 'payments', month], queryFn: () => salaryApi.payments(userId, month) });
  const [form, setForm] = useState({ kind: 'SALARY' as PaymentKind, amount: '', paidOn: today(), method: 'CASH' as PaymentMethod, note: '' });
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  const amountError = !MONEY.test(form.amount) || Number(form.amount) <= 0 ? 'Enter an amount' : undefined;
  const s = data?.summary;

  const refresh = () => Promise.all([queryClient.invalidateQueries({ queryKey: ['staff', userId] }), queryClient.invalidateQueries({ queryKey: ['salaries'] })]);
  const add = async () => {
    setTried(true);
    if (amountError) return;
    setSaving(true);
    try {
      await salaryApi.addPayment(userId, { month, kind: form.kind, amount: form.amount, paidOn: form.paidOn, method: form.kind === 'DEDUCTION' ? null : form.method, note: form.note.trim() || null });
      toast.success(`${KIND_LABEL[form.kind]} of ${rupees(form.amount)} saved`);
      setForm((f) => ({ ...f, amount: '', note: '' }));
      setTried(false);
      await refresh();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Salary month">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-ink-soft">Month</span>
          <input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="field" />
        </label>
        {s && (
          <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-ink-soft">Salary</dt>
              <dd className="num font-medium">{rupees(s.salary)}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">+ Bonus − deductions</dt>
              <dd className="num">
                +{rupees(s.bonus)} −{rupees(s.deductions)}
              </dd>
            </div>
            <div>
              <dt className="text-ink-soft">Paid (incl. advances)</dt>
              <dd className="num">{rupees(s.paid)}</dd>
            </div>
            <div>
              <dt className="text-ink-soft">{Number(s.balance) >= 0 ? 'Still to pay' : 'Paid extra'}</dt>
              <dd className={`num text-lg font-medium ${Number(s.balance) > 0 ? 'text-turmeric-deep' : 'text-leaf-deep'}`}>{rupees(String(Math.abs(Number(s.balance))))}</dd>
            </div>
          </dl>
        )}
      </div>
      {!hasSalary && <p className="mt-3 text-sm text-turmeric-deep">No salary set yet — set it below, so the month can show what is due.</p>}

      <table className="mt-4 w-full text-left text-sm">
        <tbody className="divide-y divide-ink/10">
          {data?.data.length === 0 && (
            <tr>
              <td className="py-3 text-ink-soft">Nothing recorded for {monthName(month)}.</td>
            </tr>
          )}
          {data?.data.map((p) => (
            <tr key={p.id}>
              <td className="py-2">{KIND_LABEL[p.kind]}</td>
              <td className={`num py-2 ${p.kind === 'DEDUCTION' ? 'text-brick' : ''}`}>
                {p.kind === 'DEDUCTION' ? '−' : ''}
                {rupees(p.amount)}
              </td>
              <td className="py-2 text-ink-soft">
                {p.paidOn}
                {p.method ? ` · ${p.method}` : ''}
              </td>
              <td className="py-2 text-ink-soft">{p.note}</td>
              <td className="py-2 text-right">
                <button
                  className="text-ink-soft underline hover:text-brick"
                  onClick={async () => {
                    if (!confirm(`Remove this ${KIND_LABEL[p.kind].toLowerCase()} of ${rupees(p.amount)}?`)) return;
                    await salaryApi.removePayment(userId, p.id);
                    await refresh();
                  }}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 flex flex-wrap items-end gap-4 border-t border-ink/10 pt-4">
        <Select label="Record" name="pay-kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value as PaymentKind })}>
          <option value="SALARY">Salary paid</option>
          <option value="ADVANCE">Advance given</option>
          <option value="BONUS">Bonus (adds to due)</option>
          <option value="DEDUCTION">Deduction (e.g. leave)</option>
        </Select>
        <FormField label="Amount (₹)" name="pay-amount" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value.trim() })} error={tried ? amountError : undefined} />
        <FormField label={form.kind === 'DEDUCTION' ? 'Date' : 'Paid on'} name="pay-date" type="date" value={form.paidOn} onChange={(e) => setForm({ ...form, paidOn: e.target.value })} />
        {form.kind !== 'DEDUCTION' && (
          <Select label="How" name="pay-method" value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}>
            <option value="CASH">Cash</option>
            <option value="UPI">UPI</option>
            <option value="BANK">Bank transfer</option>
          </Select>
        )}
        <FormField label="Note (optional)" name="pay-note" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <Button variant="pen" loading={saving} onClick={add}>
          Save for {monthName(month)}
        </Button>
      </div>
    </Section>
  );
}

function Salary({ userId, data }: { userId: number; data: StaffDetails }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState('');
  const [from, setFrom] = useState(currentMonth());
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [tried, setTried] = useState(false);
  const error = !MONEY.test(amount) ? 'Enter the monthly salary' : undefined;
  const save = async () => {
    setTried(true);
    if (error) return;
    setSaving(true);
    try {
      queryClient.setQueryData(['staff', userId], await salaryApi.setSalary(userId, { monthlyAmount: amount, effectiveFrom: from, note: note.trim() || null }));
      await queryClient.invalidateQueries({ queryKey: ['staff', userId, 'payments'] });
      await queryClient.invalidateQueries({ queryKey: ['salaries'] });
      toast.success(`Salary ${rupees(amount)} from ${monthName(from)}`);
      setAmount('');
      setNote('');
      setTried(false);
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Section title="Salary">
      <p className="text-sm">
        Current monthly salary: <span className="num text-lg font-medium">{rupees(data.currentSalary)}</span>
      </p>
      {data.salaryHistory.length > 0 && (
        <ul className="mt-2 text-sm text-ink-soft">
          {data.salaryHistory.map((h) => (
            <li key={h.id} className="flex flex-wrap gap-x-3">
              <span className="num">{rupees(h.monthlyAmount)}</span> from {monthName(h.effectiveFrom)}
              {h.note ? ` · ${h.note}` : ''}
              <button
                className="underline hover:text-brick"
                onClick={async () => {
                  if (!confirm(`Remove the salary entry from ${monthName(h.effectiveFrom)}?`)) return;
                  queryClient.setQueryData(['staff', userId], await salaryApi.removeSalary(userId, h.id));
                  await queryClient.invalidateQueries({ queryKey: ['staff', userId, 'payments'] });
                }}
              >
                remove
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-4">
        <FormField label="New monthly salary (₹)" name="sal-amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.trim())} error={tried ? error : undefined} />
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-ink-soft">From month</span>
          <input type="month" aria-label="From month" value={from} onChange={(e) => e.target.value && setFrom(e.target.value)} className="field" />
        </label>
        <FormField label="Note (optional)" name="sal-note" placeholder="e.g. Yearly raise" value={note} onChange={(e) => setNote(e.target.value)} />
        <Button loading={saving} onClick={save}>
          Set salary
        </Button>
      </div>
      <p className="mt-2 text-xs text-ink-soft">A raise starts from its month; earlier months keep the old salary.</p>
    </Section>
  );
}

function Details({ userId, profile }: { userId: number; profile: StaffProfile }) {
  const queryClient = useQueryClient();
  const [v, setV] = useState(() => Object.fromEntries(Object.entries(profile).map(([k, x]) => [k, x ?? ''])) as Record<keyof StaffProfile, string>);
  const [saving, setSaving] = useState(false);
  const set = (k: keyof StaffProfile) => (e: { target: { value: string } }) => setV((s) => ({ ...s, [k]: e.target.value }));
  const phoneError = v.emergencyContactPhone && !/^\d{10}$/.test(v.emergencyContactPhone.trim()) ? '10 digits' : undefined;
  const save = async () => {
    if (phoneError) return;
    setSaving(true);
    try {
      const out = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, x.trim() || null])) as unknown as StaffProfile;
      queryClient.setQueryData(['staff', userId], await salaryApi.saveProfile(userId, out));
      toast.success('Details saved');
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };
  return (
    <Section title="Details">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Joining date" name="d-join" type="date" value={v.joiningDate} onChange={set('joiningDate')} />
        <FormField label="Address" name="d-address" value={v.address} onChange={set('address')} />
        <FormField label="Emergency contact name" name="d-ecname" value={v.emergencyContactName} onChange={set('emergencyContactName')} />
        <FormField label="Emergency contact mobile" name="d-ecphone" inputMode="numeric" value={v.emergencyContactPhone} onChange={set('emergencyContactPhone')} error={phoneError} />
        <FormField label="ID proof (e.g. Aadhaar, PAN)" name="d-idtype" value={v.idProofType} onChange={set('idProofType')} />
        <FormField label="ID proof number" name="d-idnum" value={v.idProofNumber} onChange={set('idProofNumber')} />
      </div>
      <div className="mt-4">
        <FormField label="Notes (optional)" name="d-notes" value={v.notes} onChange={set('notes')} />
      </div>
      <Button className="mt-4" loading={saving} onClick={save}>
        Save details
      </Button>
    </Section>
  );
}
