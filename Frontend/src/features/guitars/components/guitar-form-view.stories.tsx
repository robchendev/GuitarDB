import { zodResolver } from '@hookform/resolvers/zod';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { action } from 'storybook/actions';

import { ApiError } from '@/utils/errors';

import type { Mode, Values } from '../types/editor';
import { formSchema } from '../types/editor';

import { GuitarFormView } from './guitar-form-view';
import type { LuthierOption } from './guitar-form-view';

type PreviewProps = {
  mode: Mode;
  state: 'ready' | 'validation' | 'submitting' | 'server-error' | 'conflict';
  lookupState: 'interactive' | 'loading' | 'error' | 'empty';
  longContent: boolean;
};

const standardMaker: LuthierOption = { id: 1, name: 'River Workshop' };
const longMaker: LuthierOption = {
  id: 3,
  name: 'IndependentWorkshopWithAnExtendedUnbrokenNameForNarrowScreenVerification',
};
const makers: LuthierOption[] = [
  standardMaker,
  { id: 2, name: 'Northwood Instruments' },
  longMaker,
];

function GuitarFormPreview({
  mode,
  state,
  lookupState,
  longContent,
}: PreviewProps) {
  const searchButton = useRef<HTMLButtonElement>(null);
  const initialLuthier =
    mode === 'create' ? null : longContent ? longMaker : standardMaker;
  const [selected, setSelected] = useState(initialLuthier);
  const [lookup, setLookup] = useState<string | null>(
    lookupState === 'interactive' ? null : '',
  );
  const [previewValues, setPreviewValues] = useState<Values>();
  const [reloadNotice, setReloadNotice] = useState(false);
  const [loaded] = useState<Values>({
    name:
      mode === 'create'
        ? ''
        : longContent
          ? 'CustomShopOrchestraModelLimitedEditionNaturalFinishWithExtendedScaleLengthAndCustomElectronics'
          : 'Stage Acoustic',
    description:
      mode === 'create'
        ? ''
        : 'A stage acoustic with a spruce top and a cutaway body.\n\nThe satin-finished neck provides access to the upper frets.',
    comment:
      mode === 'create'
        ? 'Initial revision'
        : mode === 'revision'
          ? 'Correct the catalog description'
          : '',
    luthierId: initialLuthier?.id ?? null,
    luthierSearch: initialLuthier?.name ?? '',
    countryId: mode === 'create' ? null : 'US',
  });
  const {
    register,
    handleSubmit,
    control,
    trigger,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues:
      state === 'validation'
        ? { ...loaded, name: '', comment: '' }
        : ['submitting', 'server-error', 'conflict'].includes(state)
          ? {
              ...loaded,
              description:
                loaded.description + '\nUpdated in this local sample.',
              comment: 'Correct the catalog description',
            }
          : loaded,
  });
  const values = useWatch({ control });
  useEffect(() => {
    if (state === 'validation') void trigger();
  }, [state, trigger]);
  const unchanged =
    mode !== 'create' &&
    values.name === loaded.name &&
    values.description === loaded.description &&
    values.luthierId === loaded.luthierId;
  const results =
    lookupState === 'loading' || lookupState === 'error'
      ? undefined
      : lookupState === 'empty'
        ? []
        : lookup === null
          ? undefined
          : makers.filter((maker) =>
              maker.name.toLowerCase().includes(lookup.toLowerCase()),
            );
  return (
    <div style={{ maxWidth: 1120 }}>
      <GuitarFormView
        mode={mode}
        title={
          mode === 'create'
            ? 'Create guitar'
            : mode === 'edit'
              ? 'Edit Guitar (ID: 24)'
              : 'Edit Guitar Revision (Revision ID: 11)'
        }
        register={register}
        errors={errors}
        lengths={{
          description: values.description?.length ?? 0,
          comment: values.comment?.length ?? 0,
        }}
        onSubmit={(event) => {
          void handleSubmit((input) => {
            setPreviewValues(input);
            action('Local validation only; no revision submitted')(input);
          })(event);
        }}
        searchButtonRef={searchButton}
        lookup={{
          selected,
          onSearch: () => {
            void trigger('luthierSearch').then((valid) => {
              if (valid) setLookup(getValues('luthierSearch'));
            });
          },
          visible: lookup !== null,
          pending: lookupState === 'loading',
          error:
            lookupState === 'error'
              ? new ApiError(
                  0,
                  'Unable to reach GuitarDB. Check your connection and try again.',
                )
              : null,
          results,
          onAssign: (luthier) => {
            setSelected(luthier);
            setValue('luthierId', luthier.id, { shouldDirty: true });
            setValue('luthierSearch', luthier.name);
            setLookup(null);
            searchButton.current?.focus();
          },
        }}
        submission={{
          pending: state === 'submitting',
          disabled: unchanged || state === 'submitting' || state === 'conflict',
          error:
            state === 'conflict'
              ? new ApiError(409, 'Revision changed on the server')
              : state === 'server-error'
                ? new ApiError(
                    503,
                    'Something went wrong on the server. Please try again.',
                  )
                : null,
          conflict: state === 'conflict',
          reloading: false,
          onReload: () => {
            setReloadNotice(true);
            action('Reload requested (fixed conflict preview only)')();
          },
        }}
      />
      <p style={{ marginTop: 16, maxWidth: '75ch' }}>
        Sample form only, using the production presentation and validation
        schema. Search and Assign use local sample makers. Submit validates
        local values below; no API request or revision is created. Loading,
        server-error and conflict states are fixed previews, not live server
        outcomes.
      </p>
      {reloadNotice && (
        <p role="status">
          Reload intent recorded. No server reload or conflict recovery was
          performed.
        </p>
      )}
      {previewValues && (
        <section aria-labelledby="preview-values-title">
          <h3 id="preview-values-title">
            Validated local form values (not an API payload)
          </h3>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {JSON.stringify(previewValues, null, 2)}
          </pre>
        </section>
      )}
    </div>
  );
}

const meta = {
  title: 'Guitars/Guitar Form',
  parameters: { layout: 'padded' },
  args: {
    mode: 'create',
    state: 'ready',
    lookupState: 'interactive',
    longContent: false,
  },
  argTypes: {
    mode: { control: 'select', options: ['create', 'edit', 'revision'] },
    state: {
      control: 'select',
      options: [
        'ready',
        'validation',
        'submitting',
        'server-error',
        'conflict',
      ],
    },
    lookupState: {
      control: 'select',
      options: ['interactive', 'loading', 'error', 'empty'],
    },
  },
  render: function GuitarFormWorkbench(args) {
    return (
      <GuitarFormPreview
        key={`${args.mode}-${args.state}-${args.lookupState}-${args.longContent}`}
        {...args}
      />
    );
  },
} satisfies Meta<PreviewProps>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = {};
export const Edit: Story = { args: { mode: 'edit' } };
export const DraftRevision: Story = { args: { mode: 'revision' } };
export const Validation: Story = { args: { state: 'validation' } };
export const Submitting: Story = {
  args: { mode: 'edit', state: 'submitting' },
};
export const ServerError: Story = {
  args: { mode: 'edit', state: 'server-error' },
};
export const Conflict: Story = {
  args: { mode: 'revision', state: 'conflict' },
};
export const LookupLoading: Story = {
  args: { mode: 'edit', lookupState: 'loading' },
};
export const LookupError: Story = {
  args: { mode: 'edit', lookupState: 'error' },
};
export const MobileLongContent: Story = {
  args: { mode: 'edit', longContent: true },
  globals: { viewport: { value: 'mobile', isRotated: false } },
};
