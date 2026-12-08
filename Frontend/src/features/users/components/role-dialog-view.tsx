import type { FormEventHandler } from 'react';
import type { UseFormRegister } from 'react-hook-form';
import type { z } from 'zod';

import { ErrorPanel } from '@/components/errors/error-panel';
import { Modal } from '@/components/ui/dialog/modal';

import type { AdminUser, rolesSchema } from '../types/roles';
import { availableRoles } from '../types/roles';

import styles from './role-dialog.module.css';

export function RoleDialogView({
  member,
  busy,
  conflict = false,
  self,
  supported,
  register,
  submit,
  close,
  roleError,
  error,
}: {
  member: AdminUser;
  busy: boolean;
  conflict?: boolean;
  self: boolean;
  supported: boolean;
  register: UseFormRegister<{ roles: z.infer<typeof rolesSchema> }>;
  submit: FormEventHandler<HTMLFormElement>;
  close: () => void;
  roleError: string | undefined;
  error?: unknown;
}) {
  return (
    <Modal
      title={`Edit roles for ${member.username ?? `user ${member.id}`}`}
      busy={busy}
      onClose={close}
    >
      {!supported && (
        <ErrorPanel
          error={
            new Error('This user has unsupported roles. Reload before editing.')
          }
        />
      )}
      {!member.concurrencyStamp && (
        <ErrorPanel
          error={new Error('Reload the user list before editing roles.')}
        />
      )}
      <form onSubmit={submit} aria-busy={busy}>
        <fieldset disabled={busy || conflict || !supported}>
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
        {roleError && <ErrorPanel error={new Error(roleError)} />}
        {error !== undefined && <ErrorPanel error={error} />}
        <p>
          Saving roles will invalidate this user's current session. They will
          need to sign in again.
        </p>
        <button
          type="submit"
          disabled={
            busy ||
            conflict ||
            !supported ||
            !member.concurrencyStamp ||
            member.username === null
          }
        >
          Submit
        </button>
      </form>
    </Modal>
  );
}
