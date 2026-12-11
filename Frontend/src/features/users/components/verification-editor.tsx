import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';

import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import editor from '@/components/entities/entity-form.module.css';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';

import { getVerificationTargetsQueryOptions } from '../api/get-verification-targets';
import {
  getUserVerificationsQueryOptions,
  useChangeVerification,
} from '../api/user-verifications';
import type { Member } from '../types/user';
import {
  verificationInputSchema,
  verificationTypeSchema,
  type VerificationInput,
} from '../types/verifications';

import styles from './verification-editor.module.css';

export function VerificationEditor({ member }: { member: Member }) {
  const typeId = useId();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState<string | null>(null);
  const [selected, setSelected] = useState<LookupOption | null>(null);
  const query = useQuery(
    getUserVerificationsQueryOptions(member.id, { page, pageSize: 20 }),
  );
  const mutation = useChangeVerification(member.id);
  const form = useForm<VerificationInput>({
    resolver: zodResolver(verificationInputSchema),
    defaultValues: {
      entityType: 'Guitar',
      entityId: 0,
      extended: false,
      linkedAccount: false,
    },
  });
  const type = useWatch({ control: form.control, name: 'entityType' });
  const targets = useQuery(getVerificationTargetsQueryOptions(type, search));
  const extended = type === 'Brand' || type === 'Luthier';
  const changeVerification = (
    input: VerificationInput,
    remove = false,
    preservesLink = false,
  ) =>
    mutation.mutate(
      { input, remove },
      {
        onSuccess: () => {
          setPage(1);
          toast.success(
            input.linkedAccount
              ? remove
                ? 'Account unlinked.'
                : 'Account linked.'
              : remove
                ? preservesLink
                  ? 'Verification revoked. Account link unchanged.'
                  : 'Verification revoked.'
                : 'Verification saved.',
          );
        },
      },
    );
  return (
    <div className={editor.form}>
      <header className={editor.heading}>
        <h1>Verifications for {member.username ?? `user ${member.id}`}</h1>
        <p>
          Saving or revoking verification will invalidate this user's current
          session. They will need to sign in again.
        </p>
      </header>
      {mutation.error && <ErrorPanel error={mutation.error} />}
      <form
        className={styles.form}
        noValidate
        aria-busy={mutation.isPending}
        onSubmit={(event) =>
          void form.handleSubmit((input) => changeVerification(input))(event)
        }
      >
        <div className={field.control}>
          <label htmlFor={typeId}>Entity type</label>
          <select
            id={typeId}
            className={field.input}
            disabled={mutation.isPending}
            {...form.register('entityType', {
              onChange: () => {
                form.setValue('extended', false);
                form.setValue('linkedAccount', false);
                form.setValue('entityId', 0);
                form.clearErrors();
                setSelected(null);
                setSearch(null);
              },
            })}
          >
            {verificationTypeSchema.options.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
        </div>
        <EntityLookup
          key={type}
          label={type}
          plural={`${type.toLowerCase()}s`}
          selected={selected}
          query={search}
          results={targets.data}
          pending={targets.isFetching}
          error={targets.error}
          disabled={mutation.isPending}
          fieldError={
            form.formState.errors.entityId ? 'Select an entity.' : undefined
          }
          onSearch={(value) => {
            if (value === search) void targets.refetch();
            else setSearch(value);
          }}
          onSelect={(value) => {
            setSelected(value);
            form.setValue('entityId', value?.id ?? 0, { shouldDirty: true });
            form.clearErrors('entityId');
            setSearch(null);
          }}
        />
        {extended && (
          <label>
            <input
              type="checkbox"
              disabled={mutation.isPending}
              {...form.register('extended')}
            />{' '}
            Include this {type.toLowerCase()}'s guitars
          </label>
        )}
        {type === 'Guitarist' && (
          <label>
            <input
              type="checkbox"
              disabled={mutation.isPending}
              {...form.register('linkedAccount')}
            />{' '}
            Link this account to the Guitarist
          </label>
        )}
        {form.formState.errors.extended && (
          <p role="alert">{form.formState.errors.extended.message}</p>
        )}
        <div className={actions.bottomRow}>
          <button
            type="submit"
            className={actions.primary}
            disabled={mutation.isPending}
          >
            Save verification
          </button>
        </div>
      </form>
      <section className={styles.grants} aria-label="Assigned verifications">
        <h2>Assigned verifications</h2>
        {query.isPending && <p role="status">Loading verifications...</p>}
        {query.isError && (
          <ErrorPanel
            error={query.error}
            retry={() => {
              void query.refetch();
            }}
          />
        )}
        {query.data && (
          <>
            {query.data.items.length === 0 ? (
              <p>No verification grants.</p>
            ) : (
              <ul className={styles.list}>
                {query.data.items.map((grant) => (
                  <li key={`${grant.entityType}-${grant.entityId}`}>
                    <span>
                      {grant.entityType}: {grant.name} (#{grant.entityId})
                      {grant.entityType === 'Guitarist' ? (
                        <>
                          {grant.ordinaryGrant && ' · User Verification'}
                          {grant.linkedAccount && ' · Linked account'}
                        </>
                      ) : (
                        <>
                          {' · '}
                          {grant.extended ? 'Extended' : 'Direct'}
                        </>
                      )}
                    </span>
                    <div className={styles.controls}>
                      {grant.entityType !== 'Guitarist' && (
                        <button
                          type="button"
                          disabled={mutation.isPending}
                          aria-label={`Edit ${grant.entityType} verification for ${grant.name}`}
                          onClick={() => {
                            form.reset({
                              entityType: grant.entityType,
                              entityId: grant.entityId,
                              extended: grant.extended,
                              linkedAccount: false,
                            });
                            setSelected({
                              id: grant.entityId,
                              name: grant.name,
                            });
                            setSearch(null);
                            document.getElementById(typeId)?.focus();
                          }}
                        >
                          Edit
                        </button>
                      )}
                      {grant.entityType === 'Guitarist' &&
                        !grant.ordinaryGrant && (
                          <button
                            type="button"
                            disabled={mutation.isPending}
                            aria-label={`Add User Verification for ${grant.name}`}
                            onClick={() =>
                              changeVerification(
                                {
                                  entityType: grant.entityType,
                                  entityId: grant.entityId,
                                  extended: false,
                                  linkedAccount: false,
                                },
                                false,
                              )
                            }
                          >
                            Add User Verification
                          </button>
                        )}
                      {grant.entityType === 'Guitarist' &&
                        !grant.linkedAccount && (
                          <button
                            type="button"
                            disabled={mutation.isPending}
                            aria-label={`Link account to ${grant.name}`}
                            onClick={() =>
                              changeVerification(
                                {
                                  entityType: grant.entityType,
                                  entityId: grant.entityId,
                                  extended: false,
                                  linkedAccount: true,
                                },
                                false,
                              )
                            }
                          >
                            Link account
                          </button>
                        )}
                      {grant.ordinaryGrant && (
                        <button
                          type="button"
                          disabled={mutation.isPending}
                          aria-label={`Revoke ${grant.entityType} verification for ${grant.name}`}
                          onClick={() =>
                            changeVerification(
                              {
                                entityType: grant.entityType,
                                entityId: grant.entityId,
                                extended: grant.extended,
                                linkedAccount: false,
                              },
                              true,
                              grant.entityType === 'Guitarist' &&
                                grant.linkedAccount,
                            )
                          }
                        >
                          Revoke
                        </button>
                      )}
                      {grant.linkedAccount && (
                        <button
                          type="button"
                          disabled={mutation.isPending}
                          aria-label={`Unlink account from ${grant.name}`}
                          onClick={() =>
                            changeVerification(
                              {
                                entityType: grant.entityType,
                                entityId: grant.entityId,
                                extended: false,
                                linkedAccount: true,
                              },
                              true,
                            )
                          }
                        >
                          Unlink account
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {query.data.pagination.totalPages > 1 && (
              <div className={actions.bottomRow}>
                <button
                  type="button"
                  disabled={
                    page === 1 || query.isFetching || mutation.isPending
                  }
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
                    page === query.data.pagination.totalPages ||
                    query.isFetching ||
                    mutation.isPending
                  }
                  onClick={() => setPage(page + 1)}
                >
                  Next grants
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
