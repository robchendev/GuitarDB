import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useSearchParams } from 'react-router';
import { z } from 'zod';

import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { TextArea } from '@/components/ui/form/text-area';

import { getGuitaristTargetsQueryOptions } from '../api/get-guitarist-links';
import { useManageGuitaristLink } from '../api/manage-guitarist-link';

const requestSchema = z.object({
  guitaristId: z.number().int().positive('Select a Guitarist.'),
  proof: z.string().trim().min(1, 'Enter proof for review.').max(4000),
});

export function GuitaristLinkRequest() {
  const [params] = useSearchParams();
  const initialId = params.get('id');
  const initial = useQuery(
    getGuitaristTargetsQueryOptions(initialId ? `#${initialId}` : null),
  );
  if (initialId && initial.isPending)
    return <p role="status">Loading Guitarist...</p>;
  if (initialId && initial.isError)
    return (
      <ErrorPanel error={initial.error} retry={() => void initial.refetch()} />
    );
  if (initialId && !initial.data?.[0])
    return <ErrorPanel error={new Error('Guitarist not found.')} />;
  return <RequestForm key={initialId} initial={initial.data?.[0] ?? null} />;
}

function RequestForm({ initial }: { initial: LookupOption | null }) {
  const [selected, setSelected] = useState(initial);
  const [search, setSearch] = useState<string | null>(null);
  const targets = useQuery(getGuitaristTargetsQueryOptions(search));
  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(requestSchema),
    defaultValues: { guitaristId: initial?.id ?? 0, proof: '' },
  });
  const submit = useManageGuitaristLink();
  return (
    <>
      <h1>Request a Guitarist account link</h1>
      <p>
        Ask an admin to confirm that this Guitarist is you. Linking does not
        grant editing or moderation permissions.
      </p>
      <form
        onSubmit={(event) =>
          void handleSubmit((input) =>
            submit.mutate({ action: 'request', ...input }),
          )(event)
        }
      >
        <EntityLookup
          label="Guitarist"
          plural="guitarists"
          selected={selected}
          query={search}
          results={targets.data}
          pending={targets.isFetching}
          error={targets.error}
          fieldError={errors.guitaristId?.message}
          disabled={submit.isPending}
          onSearch={setSearch}
          onSelect={(target) => {
            setSelected(target);
            setValue('guitaristId', target?.id ?? 0, { shouldValidate: true });
            setSearch(null);
          }}
        />
        <TextArea
          label="Proof"
          rows={6}
          maxLength={4000}
          {...register('proof')}
          error={errors.proof?.message}
          hint="Link to an official website or social profile naming your GuitarDB username. Only admins can read this proof. Do not send passwords, private IDs, or confidential documents."
        />
        <button
          className={actions.primary}
          type="submit"
          disabled={submit.isPending}
        >
          Submit link request
        </button>
      </form>
      {submit.isSuccess && (
        <p role="status">Request submitted. An admin will review it.</p>
      )}
      {submit.isError && <ErrorPanel error={submit.error} />}
      <Link to="/settings">User Settings</Link>
    </>
  );
}
