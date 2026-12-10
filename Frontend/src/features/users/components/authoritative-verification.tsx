import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useId, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Link, useSearchParams } from 'react-router';

import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import editor from '@/components/entities/entity-form.module.css';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import field from '@/components/ui/form/field.module.css';
import { routeId } from '@/utils/pagination';

import { getVerificationTargetsQueryOptions } from '../api/get-verification-targets';
import { useSubmitVerificationRequest } from '../api/verification-requests';
import {
  verificationRequestInputSchema,
  verificationTypeSchema,
  type VerificationRequestInput,
} from '../types/verifications';

import styles from './verification-editor.module.css';

export function AuthoritativeVerification() {
  const [params] = useSearchParams();
  const type = verificationTypeSchema.safeParse(params.get('type') ?? 'Guitar');
  const id = params.has('id') ? routeId(params.get('id') ?? undefined) : null;
  const target = useQuery(
    getVerificationTargetsQueryOptions(
      type.success ? type.data : 'Guitar',
      type.success && id !== null ? `#${id}` : null,
    ),
  );
  if (!type.success || (params.has('id') && id === null))
    return <ErrorPanel error={new Error('Invalid verification target.')} />;
  if (id !== null) {
    if (target.isPending) return <p role="status">Loading entity...</p>;
    if (target.isError)
      return (
        <ErrorPanel
          error={target.error}
          retry={() => {
            void target.refetch();
          }}
        />
      );
    if (!target.data[0])
      return (
        <ErrorPanel error={new Error('This entity is no longer available.')} />
      );
  }
  return (
    <VerificationRequestForm
      key={`${type.data}-${id}`}
      initialType={type.data}
      initialTarget={id === null ? null : (target.data?.[0] ?? null)}
    />
  );
}

function VerificationRequestForm({
  initialType,
  initialTarget,
}: {
  initialType: VerificationRequestInput['entityType'];
  initialTarget: LookupOption | null;
}) {
  const typeId = useId();
  const proofId = useId();
  const [selected, setSelected] = useState(initialTarget);
  const [search, setSearch] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const mutation = useSubmitVerificationRequest();
  const form = useForm<VerificationRequestInput>({
    resolver: zodResolver(verificationRequestInputSchema),
    defaultValues: {
      entityType: initialType,
      entityId: initialTarget?.id ?? 0,
      proof: '',
    },
  });
  const type = useWatch({ control: form.control, name: 'entityType' });
  const targets = useQuery(getVerificationTargetsQueryOptions(type, search));
  return (
    <div className={editor.form}>
      <header className={editor.heading}>
        <h1>Authoritative Verification</h1>
        <p>
          Request verification for an existing catalog entry. An admin will
          review your proof. Guitarist approval links your account to that
          Guitarist; other approvals grant direct verification for the selected
          entry.
        </p>
        <Link to="/settings">User Settings</Link>
      </header>
      {submitted ? (
        <p role="status">
          Your request was submitted for admin review. It does not grant
          permissions until approved.
        </p>
      ) : (
        <form
          className={styles.form}
          noValidate
          aria-busy={mutation.isPending}
          onSubmit={(event) => {
            void form.handleSubmit((input) =>
              mutation.mutate(input, {
                onSuccess: () => {
                  form.reset();
                  mutation.reset();
                  setSubmitted(true);
                  toast.success('Verification request submitted.');
                },
              }),
            )(event);
          }}
        >
          <div className={field.control}>
            <label htmlFor={typeId}>Entity Type</label>
            <select
              id={typeId}
              className={field.input}
              disabled={mutation.isPending}
              {...form.register('entityType', {
                onChange: () => {
                  form.setValue('entityId', 0);
                  form.clearErrors('entityId');
                  setSelected(null);
                  setSearch(null);
                },
              })}
            >
              {verificationTypeSchema.options.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </div>
          <EntityLookup
            key={type}
            label="Entity Name"
            plural={`${type.toLowerCase()}s`}
            placeholder={`Search ${type.toLowerCase()} by name or #ID...`}
            selected={selected}
            query={search}
            results={targets.data}
            pending={targets.isFetching}
            error={targets.error}
            disabled={mutation.isPending}
            fieldError={
              form.formState.errors.entityId
                ? 'Select an existing entity.'
                : undefined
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
          <div className={editor.field}>
            <label htmlFor={proofId}>Proof</label>
            <div id={`${proofId}-guidance`} className={styles.guidance}>
              <p>
                Link to your own webpage that explicitly identifies your
                GuitarDB username, or supply a publicly listed contact email so
                admins can contact you privately.
              </p>
              <p>Other practical options include:</p>
              <ul>
                <li>
                  A public verification post from your official social account.
                </li>
                <li>
                  A credited label or management page with a published statement
                  identifying your GuitarDB username.
                </li>
                <li>
                  A verification statement on your official artist or streaming
                  profile, where the service supports it.
                </li>
              </ul>
              <p>
                Only admins can read your proof. Do not send passwords, private
                IDs, or confidential documents. Verification is hidden publicly
                unless you enable its entity type in Settings.
              </p>
            </div>
            <textarea
              id={proofId}
              className={`${field.input} ${field.textarea}`}
              rows={6}
              required
              maxLength={4000}
              disabled={mutation.isPending}
              aria-invalid={Boolean(form.formState.errors.proof)}
              aria-describedby={`${proofId}-guidance${form.formState.errors.proof ? ` ${proofId}-error` : ''}`}
              {...form.register('proof')}
            />
            {form.formState.errors.proof && (
              <p id={`${proofId}-error`} role="alert">
                {form.formState.errors.proof.message}
              </p>
            )}
          </div>
          {mutation.error && <ErrorPanel error={mutation.error} />}
          <div className={actions.bottomRow}>
            <button
              type="submit"
              className={actions.primary}
              disabled={mutation.isPending}
            >
              Submit request
            </button>
            <Link to="/settings">Cancel</Link>
          </div>
        </form>
      )}
    </div>
  );
}
