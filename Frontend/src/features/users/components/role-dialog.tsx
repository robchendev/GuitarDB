import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { z } from 'zod';

import { useAuth } from '@/lib/auth';
import { ApiError } from '@/utils/errors';

import { useEditRoles } from '../api/edit-roles';
import type { AdminUser } from '../types/roles';
import { rolesSchema } from '../types/roles';

import { RoleDialogView } from './role-dialog-view';

export function RoleDialog({
  member,
  close,
}: {
  member: AdminUser;
  close: () => void;
}) {
  const { user } = useAuth();
  const mutation = useEditRoles();
  const conflict =
    mutation.error instanceof ApiError && mutation.error.status === 409;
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
    <RoleDialogView
      member={member}
      busy={mutation.isPending}
      conflict={conflict}
      self={self}
      supported={initial.success}
      register={register}
      close={close}
      roleError={
        errors.roles
          ? (errors.roles.message ?? 'Choose valid roles.')
          : undefined
      }
      error={mutation.isError ? mutation.error : undefined}
      submit={(event) => {
        void handleSubmit((values) => {
          if (conflict || !member.concurrencyStamp) return;
          if (member.username === null) {
            toast.error('This user has no username and cannot be edited.');
            return;
          }
          mutation.mutate(
            {
              username: member.username,
              userId: member.id,
              concurrencyStamp: member.concurrencyStamp,
              roles: values.roles,
            },
            {
              onSuccess: () => {
                close();
                toast.success(`Roles modified for ${member.username}`);
              },
            },
          );
        })(event);
      }}
    />
  );
}
