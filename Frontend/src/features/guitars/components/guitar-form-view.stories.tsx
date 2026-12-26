import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { action } from 'storybook/actions';

import { EntityForm } from '@/components/entities/entity-form';
import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import { RevisionFields } from '@/components/entities/revision-fields';
import { entityFieldHints } from '@/constants/entity-field-hints';
import { ApiError } from '@/utils/errors';
import { matchesLookup } from '@/utils/lookup';
import { guitarSpecificationInput } from '@/testing/fixtures';

import { guitarFieldLabels } from '../constants/field-labels';
import type { Mode, Values } from '../types/editor';
import { formSchema } from '../types/editor';
import { GuitarType } from '../types/specifications';

type PreviewProps = {
  mode: Mode;
  state: 'ready' | 'validation' | 'submitting' | 'server-error' | 'conflict';
  lookupState: 'interactive' | 'loading' | 'error' | 'empty';
  longContent: boolean;
};

const makers: LookupOption[] = [
  { id: 1, name: 'River Workshop' },
  { id: 2, name: 'Northwood Instruments' },
  {
    id: 3,
    name: 'IndependentWorkshopWithAnExtendedUnbrokenNameForNarrowScreenVerification',
  },
];

const brands: LookupOption[] = [
  { id: 1, name: 'Workshop Brand' },
  { id: 2, name: 'Northwood Guitars' },
];

const countries: LookupOption<string>[] = [
  { id: 'US', name: 'United States' },
  { id: 'CN', name: 'China' },
];

function PreviewCountry() {
  const { getValues, setValue } = useFormContext<Values>();
  const [selected, setSelected] = useState(
    () =>
      countries.find((country) => country.id === getValues('countryId')) ??
      null,
  );
  const [query, setQuery] = useState('');
  return (
    <EntityLookup
      label={guitarFieldLabels.country}
      hint={entityFieldHints.guitar.country}
      plural="countries"
      selected={selected}
      query={query}
      onSearch={setQuery}
      results={countries.filter((country) => matchesLookup(country, query))}
      pending={false}
      error={null}
      onSelect={(country) => {
        setSelected(country);
        setValue('countryId', country?.id ?? null, { shouldDirty: true });
      }}
    />
  );
}

function PreviewLookup({
  name,
  options,
  lookupState,
}: {
  name: 'brand' | 'luthier';
  options: LookupOption[];
  lookupState: PreviewProps['lookupState'];
}) {
  const { getValues, setValue } = useFormContext<Values>();
  const label = guitarFieldLabels[name];
  const [selected, setSelected] = useState(
    () =>
      options.find((option) => option.id === getValues(`${name}Id`)) ?? null,
  );
  const [lookup, setLookup] = useState<string | null>(
    lookupState === 'interactive' ? null : '',
  );
  return (
    <EntityLookup
      label={label}
      plural={`${name}s`}
      selected={selected}
      query={lookup}
      pending={lookupState === 'loading'}
      error={
        lookupState === 'error'
          ? new ApiError(
              0,
              'Unable to reach GuitarDB. Check your connection and try again.',
            )
          : null
      }
      results={
        ['loading', 'error'].includes(lookupState) || lookup === null
          ? undefined
          : lookupState === 'empty'
            ? []
            : options.filter((option) => matchesLookup(option, lookup))
      }
      onSearch={setLookup}
      onSelect={(option) => {
        setSelected(option);
        setValue(`${name}Id`, option?.id ?? null, { shouldDirty: true });
        setValue(`${name}Search`, option?.name ?? '');
        setLookup(null);
      }}
    />
  );
}

function PreviewFields({ state, lookupState }: PreviewProps) {
  const { trigger } = useFormContext<Values>();
  useEffect(() => {
    if (state === 'validation') void trigger();
  }, [state, trigger]);
  return (
    <RevisionFields labels={guitarFieldLabels} hints={entityFieldHints.guitar}>
      <PreviewLookup name="brand" options={brands} lookupState={lookupState} />
      <PreviewLookup
        name="luthier"
        options={makers}
        lookupState={lookupState}
      />
      <PreviewCountry />
    </RevisionFields>
  );
}

export function GuitarFormPreview(props: PreviewProps) {
  const { mode, state, longContent } = props;
  const [previewValues, setPreviewValues] = useState<Values>();
  const [reloadNotice, setReloadNotice] = useState(false);
  const maker = mode === 'create' ? null : makers[longContent ? 2 : 0]!;
  const loaded: Values = {
    ...guitarSpecificationInput,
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
          ? 'Correct the guitar description'
          : '',
    luthierId: maker?.id ?? null,
    brandId: mode === 'create' ? null : brands[0]!.id,
    brandSearch: mode === 'create' ? '' : brands[0]!.name,
    luthierSearch: maker?.name ?? '',
    pickups: [],
    stringSet: null,
    tunerMachineHead: null,
    countryId: mode === 'create' ? null : 'US',
    guitarType: GuitarType.Acoustic,
    guitarBodyShapeId: null,
    guitarBracingTypeId: null,
    numberOfStrings: null,
    numberOfFrets: null,
    scaleLength: null,
    isLeftHanded: null,
    weightGrams: null,
    bodyMaterialId: null,
    bodyConstruction: null,
    hasVibrato: null,
    bridgeStringLocking: null,
    nutStringLocking: null,
    supportsCoilSplitting: null,
    supportsCoilTapping: null,
  };
  return (
    <div style={{ maxWidth: 1120 }}>
      <EntityForm
        label="Guitar"
        mode={mode}
        revisionVersion={null}
        id={mode === 'revision' ? 11 : 24}
        schema={formSchema}
        defaultValues={
          state === 'validation'
            ? { ...loaded, name: '', comment: '' }
            : ['submitting', 'server-error', 'conflict'].includes(state)
              ? {
                  ...loaded,
                  description:
                    loaded.description + '\nUpdated in this local sample.',
                  comment: 'Correct the guitar description',
                }
              : loaded
        }
        unchanged={(values) =>
          mode !== 'create' &&
          values.name === loaded.name &&
          values.description === loaded.description &&
          values.luthierId === loaded.luthierId &&
          values.brandId === loaded.brandId &&
          values.countryId === loaded.countryId
        }
        pending={state === 'submitting'}
        error={
          state === 'conflict'
            ? new ApiError(409, 'Revision changed on the server')
            : state === 'server-error'
              ? new ApiError(
                  503,
                  'Something went wrong on the server. Please try again.',
                )
              : null
        }
        reloading={false}
        reload={() => {
          setReloadNotice(true);
          action('Reload requested (fixed conflict preview only)')();
        }}
        onSubmit={(input) => {
          setPreviewValues(input);
          action('Local validation only; no revision submitted')(input);
        }}
      >
        <PreviewFields {...props} />
      </EntityForm>
      {reloadNotice && <p role="status">Reload requested; preview only.</p>}
      {previewValues && (
        <section aria-labelledby="preview-values-title">
          <h3 id="preview-values-title">Validated local values</h3>
          <pre style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {JSON.stringify(previewValues, null, 2)}
          </pre>
        </section>
      )}
    </div>
  );
}

const meta = {
  excludeStories: ['GuitarFormPreview'],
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
