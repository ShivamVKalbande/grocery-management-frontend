import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { Modal } from '../../../components/ui/Modal';
import { useState } from 'react';
import { customersListApi, type AddedCustomer, type CustomerChoice } from '../../../features/customers/customersApi';
import { TempPasswordCard } from '../../../components/TempPasswordCard';
import { apiErrorMessage } from '../../../services/apiClient';

const schema = z.object({
  name: z.string().trim().min(2, 'Enter their name').max(150),
  mobile: z
    .string()
    .trim()
    .refine((v) => v === '' || (v.length >= 10 && v.length <= 15), 'Enter a valid mobile number, or leave it blank'),
});
type Values = z.infer<typeof schema>;

/**
 * The shop adds a customer. Without a mobile number the shop enters their orders for them; with one they also get a
 * sign-in, and the temporary password is shown here once to hand over.
 */
export function AddCustomerModal({ onClose, onAdded }: { onClose: () => void; onAdded?: (customer: CustomerChoice) => void }) {
  const queryClient = useQueryClient();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { name: '', mobile: '' } });
  const [added, setAdded] = useState<AddedCustomer | null>(null);

  const onSubmit = async (values: Values) => {
    try {
      const customer = await customersListApi.create({ name: values.name, mobile: values.mobile || undefined });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success(`${customer.name} added`);
      onAdded?.(customer);
      if (customer.tempPassword || customer.loginNote) setAdded(customer); // show the password before closing
      else onClose();
    } catch (err) {
      toast.error(apiErrorMessage(err));
    }
  };

  if (added) {
    return (
      <Modal title={`${added.name} added`} onClose={onClose} accent="pen">
        {added.tempPassword && added.tempPasswordExpiresAt && added.mobile ? (
          <TempPasswordCard name={added.name} mobile={added.mobile} issued={{ tempPassword: added.tempPassword, tempPasswordExpiresAt: added.tempPasswordExpiresAt }} />
        ) : (
          <p className="text-sm text-ink-soft">{added.loginNote}</p>
        )}
        <Button variant="pen" className="mt-5 w-full" onClick={onClose}>
          Done
        </Button>
      </Modal>
    );
  }

  return (
    <Modal title="Add customer" onClose={onClose} accent="pen">
      <p className="mb-4 text-sm text-ink-soft">
        With a mobile number, they also get a sign-in for the app: you’ll see a temporary password to give them. Without one, you enter their orders for them.
      </p>
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <FormField label="Name" error={errors.name?.message} {...register('name')} />
        <FormField label="Mobile number (optional)" type="tel" error={errors.mobile?.message} {...register('mobile')} />
        <Button type="submit" variant="pen" loading={isSubmitting} className="mt-2">
          Add customer
        </Button>
      </form>
    </Modal>
  );
}
