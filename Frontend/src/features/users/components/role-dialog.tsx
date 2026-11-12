import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { Modal } from '@/components/ui/dialog/modal';
import { useAuth } from '@/lib/auth';

import { useEditRoles } from '../api/edit-roles';
import type { AdminUser } from '../types/roles';
import { availableRoles, rolesSchema } from '../types/roles';

import styles from './role-dialog.module.css';

export function RoleDialog({
  member,
  close,
}: {
  member: AdminUser;
  close: () => void;
}) {
  const { user } = useAuth();
  const mutation = useEditRoles();
  const initial = rolesSchema.safeParse(member.roles);
  const self = member.id === user?.id;
  const schema = z
    .object({ roles: rolesSchema })
    .refine((value) => !self || value.roles.includes('Admin'), {
      path: ['roles'],
      message: 'Admins cannot remove their own Admin role.',
    });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { roles: initial.success ? [...initial.data] : [] },
  });
  return (
    <Modal
      title={`Edit roles for ${member.username ?? `user ${member.id}`}`}
      busy={mutation.isPending}
      onClose={close}
    >
      {!initial.success && (
        <ErrorPanel
          error={
            new Error('This user has unsupported roles. Reload before editing.')
          }
        />
      )}
      <form
        onSubmit={(event) => {
          void handleSubmit((values) => {
            if (member.username === null) {
              toast.error('This user has no username and cannot be edited.');
              return;
            }
            mutation.mutate(
              { username: member.username, roles: values.roles },
              {
                onSuccess: () => {
                  close();
                  toast.success(`Roles modified for ${member.username}`);
                },
              },
            );
          })(event);
        }}
      >
        <fieldset disabled={mutation.isPending || !initial.success}>
          <legend className={styles.legend}>Active Roles</legend>
          {availableRoles.map((role) => (
            <label key={role} className={styles.checkbox}>
              <input
                type="checkbox"
                value={role}
                {...register('roles')}
                disabled={self && role === 'Admin'}
              />
              {role}
            </label>
          ))}
        </fieldset>
        {errors.roles && (
          <ErrorPanel
            error={new Error(errors.roles.message ?? 'Choose valid roles.')}
          />
        )}
        {mutation.isError && <ErrorPanel error={mutation.error} />}
        <button
          type="submit"
          disabled={
            mutation.isPending || !initial.success || member.username === null
          }
        >
          Submit
        </button>
      </form>
    </Modal>
  );
}
