import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { Modal } from '../../components/ui/Modal';
import { Select } from '../../components/ui/Select';
import { teamApi, type TeamMember, type TeamRole } from '../../features/team/teamApi';
import { addMemberSchema, editMemberSchema, type AddMemberValues, type EditMemberValues } from '../../features/team/validation';
import { apiErrorMessage } from '../../services/apiClient';
import { TempPasswordCard, type IssuedTempPassword } from '../../components/TempPasswordCard';

const ROLE_LABEL: Record<TeamRole, string> = { SHOP_OWNER: 'Owner', SHOP_MANAGER: 'Manager', SHOP_STAFF: 'Staff' };
const ROLE_HELP = {
  SHOP_STAFF: 'Staff can manage products and stock and handle orders. They can’t see customers, reports or voice commands.',
  SHOP_MANAGER: 'Managers can do everything staff can, and also see customers, reports and the dashboard, and use voice commands.',
};

export default function TeamPage() {
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const { data: team, isLoading } = useQuery({ queryKey: ['team'], queryFn: teamApi.list });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-4xl font-bold">Team</h1>
          <p className="mt-2 max-w-xl text-ink-soft">The people who work in your shop. Only you can add people, change what they can do, or remove their access.</p>
        </div>
        <Button onClick={() => setAdding(true)}>Add team member</Button>
      </div>

      <div className="mt-6 overflow-x-auto border border-ink/15 rounded-panel">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-ink/15 bg-paper-dim">
            <tr>
              <th className="px-4 py-2 font-medium">Person</th>
              <th className="px-4 py-2 font-medium">Role</th>
              <th className="px-4 py-2 font-medium">Access</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            {isLoading && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-ink-soft">
                  Loading…
                </td>
              </tr>
            )}
            {team?.map((m) => (
              <tr key={m.userId} className={m.status === 'INACTIVE' ? 'text-ink-soft' : ''}>
                <td className="px-4 py-3">
                  <div className="font-medium">{m.name ?? '—'}</div>
                  <div className="num text-ink-soft">{m.mobile}</div>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={m.role === 'SHOP_OWNER' ? 'leaf' : 'neutral'}>{ROLE_LABEL[m.role]}</Badge>
                </td>
                <td className="px-4 py-3">
                  {m.status !== 'ACTIVE' ? (
                    <Badge tone="brick">Deactivated</Badge>
                  ) : m.loginStatus === 'WAITING' ? (
                    <Badge tone="turmeric">Not signed in yet</Badge>
                  ) : (
                    'Active'
                  )}
                </td>
                <td className="px-4 py-3 text-right">
                  {m.role === 'SHOP_OWNER' ? (
                    <span className="text-ink-soft">You</span>
                  ) : (
                    <span className="flex flex-wrap justify-end gap-x-4 gap-y-1">
                      <Link to={`/vendor/team/${m.userId}`} className="link">
                        Details & salary
                      </Link>
                      <button className="link" onClick={() => setEditing(m)}>
                        Access
                      </button>
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {adding && <AddMemberModal onClose={() => setAdding(false)} />}
      {editing && <EditMemberModal member={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AddMemberModal({ onClose }: { onClose: () => void }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<AddMemberValues>({ resolver: zodResolver(addMemberSchema), defaultValues: { role: 'SHOP_STAFF' } });
  const role = watch('role');
  const [added, setAdded] = useState<(TeamMember & IssuedTempPassword) | null>(null);

  const onSubmit = async (values: AddMemberValues) => {
    try {
      setAdded(await teamApi.add(values));
      queryClient.invalidateQueries({ queryKey: ['team'] });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  if (added) {
    return (
      <Modal title={`${added.name} added`} onClose={onClose} accent="pen">
        <TempPasswordCard name={added.name} mobile={added.mobile} issued={added} />
        <p className="mt-4 text-sm text-ink-soft">They sign in with their mobile number and this password, then choose their own.</p>
        <Button variant="pen" className="mt-5 w-full" onClick={onClose}>
          Done
        </Button>
      </Modal>
    );
  }

  return (
    <Modal title="Add team member" onClose={onClose} accent="pen">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <FormField label="Name" error={errors.name?.message} {...register('name')} />
        <FormField label="Mobile number" type="tel" placeholder="98765 43210" error={errors.mobile?.message} {...register('mobile')} />
        <p className="-mt-2 text-xs text-ink-soft">You’ll get a temporary password to give them. They choose their own when they first sign in.</p>
        <Select label="Role" error={errors.role?.message} {...register('role')}>
          <option value="SHOP_STAFF">Staff</option>
          <option value="SHOP_MANAGER">Manager</option>
        </Select>
        <p className="-mt-2 text-sm text-ink-soft">{ROLE_HELP[role]}</p>
        <Button type="submit" variant="pen" loading={isSubmitting} className="mt-2">
          Add
        </Button>
      </form>
    </Modal>
  );
}

function EditMemberModal({ member, onClose }: { member: TeamMember; onClose: () => void }) {
  const queryClient = useQueryClient();
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['team'] });
  const active = member.status === 'ACTIVE';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditMemberValues>({
    resolver: zodResolver(editMemberSchema),
    defaultValues: { role: member.role === 'SHOP_MANAGER' ? 'SHOP_MANAGER' : 'SHOP_STAFF' },
  });
  const [issued, setIssued] = useState<IssuedTempPassword | null>(null);
  const newTemp = useMutation({
    mutationFn: () => teamApi.newTempPassword(member.userId),
    onSuccess: (t) => {
      setIssued(t);
      refresh();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const save = async (values: EditMemberValues) => {
    const changes: Parameters<typeof teamApi.update>[1] = {};
    if (values.role !== member.role) changes.role = values.role;
    if (Object.keys(changes).length === 0) return onClose();
    try {
      await teamApi.update(member.userId, changes);
      refresh();
      toast.success('Saved');
      onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  const toggleAccess = useMutation({
    mutationFn: () => teamApi.update(member.userId, { status: active ? 'INACTIVE' : 'ACTIVE' }),
    onSuccess: () => {
      refresh();
      toast.success(active ? `${member.name} can no longer sign in` : `${member.name} has access again`);
      onClose();
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <Modal title={member.name ?? member.mobile} onClose={onClose} accent="pen">
      <p className="num mb-4 text-sm text-ink-soft">{member.mobile}</p>
      <form onSubmit={handleSubmit(save)} className="flex flex-col gap-4" noValidate>
        <Select label="Role" error={errors.role?.message} {...register('role')}>
          <option value="SHOP_STAFF">Staff</option>
          <option value="SHOP_MANAGER">Manager</option>
        </Select>
        <Button type="submit" variant="pen" loading={isSubmitting}>
          Save changes
        </Button>
      </form>

      <div className="mt-6 border-t border-ink/10 pt-5">
        <h3 className="font-medium">Forgot their password?</h3>
        {issued ? (
          <div className="mt-3">
            <TempPasswordCard name={member.name} mobile={member.mobile} issued={issued} />
          </div>
        ) : (
          <>
            <p className="mb-3 mt-1 text-sm text-ink-soft">Make a new temporary password. Their old password stops working and they’re signed out everywhere.</p>
            <Button variant="outline" loading={newTemp.isPending} onClick={() => newTemp.mutate()}>
              Make new temporary password
            </Button>
          </>
        )}
      </div>

      <div className="mt-6 border-t border-ink/10 pt-5">
        <p className="mb-3 text-sm text-ink-soft">
          {active
            ? 'Deactivating cuts off their access straight away, even if they’re signed in right now. Their past work stays on record.'
            : 'This person can’t sign in. Reactivating lets them back in with their existing password.'}
        </p>
        <Button
          variant="outline"
          className={active ? 'border-brick text-brick hover:border-brick' : ''}
          loading={toggleAccess.isPending}
          onClick={() => (!active || confirm(`Deactivate ${member.name}? They will be signed out immediately.`)) && toggleAccess.mutate()}
        >
          {active ? 'Deactivate access' : 'Reactivate access'}
        </Button>
      </div>
    </Modal>
  );
}
