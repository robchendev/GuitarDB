import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { ErrorPanel } from '@/components/errors/error-panel';
import { Modal } from '@/components/ui/dialog/modal';
import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';

import {
  getUserVerificationsQueryOptions,
  useChangeVerification,
} from '../api/user-verifications';
import type { AdminUser } from '../types/roles';
import {
  verificationInputSchema,
  verificationTypeSchema,
  type VerificationInput,
} from '../types/verifications';

export function VerificationDialog({
  member,
  close,
}: {
  member: AdminUser;
  close: () => void;
}) {
  const [page, setPage] = useState(1);
  const query = useQuery(
    getUserVerificationsQueryOptions(member.id, { page, pageSize: 20 }),
  );
  const mutation = useChangeVerification(member.id);
  const form = useForm<VerificationInput>({
    resolver: zodResolver(verificationInputSchema),
    defaultValues: { entityType: 'Guitar', extended: false },
  });
  const type = useWatch({ control: form.control, name: 'entityType' });
  const extended = type === 'Brand' || type === 'Luthier';
  return (
    <Modal
      title={`Verifications for ${member.username ?? member.id}`}
      busy={mutation.isPending}
      onClose={close}
    >
      {query.isPending && <p role="status">Loading verifications...</p>}
      {query.isError && (
        <ErrorPanel
          error={query.error}
          retry={() => {
            void query.refetch();
          }}
        />
      )}
      {mutation.error && <ErrorPanel error={mutation.error} />}
      {query.data && (
        <>
          {query.data.items.length === 0 ? (
            <p>No verification grants.</p>
          ) : (
            <ul>
              {query.data.items.map((grant) => (
                <li key={`${grant.entityType}-${grant.entityId}`}>
                  {grant.entityType}: {grant.name} (#{grant.entityId}){' · '}
                  {grant.extended ? 'Extended' : 'Direct'}{' '}
                  <button
                    type="button"
                    className={actions.secondary}
                    disabled={mutation.isPending}
                    aria-label={`Revoke ${grant.entityType} verification for ${grant.name}`}
                    onClick={() =>
                      mutation.mutate(
                        { input: grant, remove: true },
                        { onSuccess: () => setPage(1) },
                      )
                    }
                  >
                    Revoke
                  </button>
                </li>
              ))}
            </ul>
          )}
          {query.data.pagination.totalPages > 1 && (
            <div className={actions.bottomRow}>
              <button
                type="button"
                disabled={page === 1 || query.isFetching}
                onClick={() => setPage(page - 1)}
              >
                Previous grants
              </button>
              <span>
                Page {page} of {query.data.pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={
                  page === query.data.pagination.totalPages || query.isFetching
                }
                onClick={() => setPage(page + 1)}
              >
                Next grants
              </button>
            </div>
          )}
        </>
      )}
      {!member.roles.includes('Verified') ? (
        <p>Assign the Verified role before adding a scope.</p>
      ) : (
        <form
          noValidate
          onSubmit={(event) =>
            void form.handleSubmit((input) =>
              mutation.mutate(
                { input, remove: false },
                { onSuccess: () => setPage(1) },
              ),
            )(event)
          }
        >
          <fieldset disabled={mutation.isPending}>
            <legend>Add or update verification</legend>
            <label>
              Entity type
              <select
                {...form.register('entityType', {
                  onChange: () => form.setValue('extended', false),
                })}
                className={field.input}
              >
                {verificationTypeSchema.options.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label>
              Entity ID
              <input
                type="number"
                min="1"
                max="2147483647"
                className={field.input}
                {...form.register('entityId', { valueAsNumber: true })}
              />
            </label>
            {extended && (
              <label>
                <input type="checkbox" {...form.register('extended')} /> Include
                this {type.toLowerCase()}'s guitars
              </label>
            )}
            {Object.values(form.formState.errors).map((error) => (
              <p key={error.message} role="alert">
                {error.message}
              </p>
            ))}
            <button type="submit">Save verification</button>
          </fieldset>
        </form>
      )}
    </Modal>
  );
}
