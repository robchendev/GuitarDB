import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useRef, useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { action } from 'storybook/actions';

import { EntityForm } from '@/components/entities/entity-form';
import {
  EntityLookup,
  type LookupOption,
} from '@/components/entities/entity-lookup';
import { RevisionFields } from '@/components/entities/revision-fields';
import { TextInput } from '@/components/ui/form/text-input';
import { ApiError } from '@/utils/errors';

import type { Mode, Values } from '../types/editor';
import { formSchema } from '../types/editor';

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

function PreviewFields({ mode, state, lookupState }: PreviewProps) {
  const {
    register,
    trigger,
    getValues,
    setValue,
    formState: { errors },
  } = useFormContext<Values>();
  const button = useRef<HTMLButtonElement>(null);
  const [selected, setSelected] = useState(
    () => makers.find((maker) => maker.id === getValues('luthierId')) ?? null,
  );
  const [lookup, setLookup] = useState<string | null>(
    lookupState === 'interactive' ? null : '',
  );
  useEffect(() => {
    if (state === 'validation') void trigger();
  }, [state, trigger]);
  return (
    <RevisionFields>
      {mode !== 'create' && (
        <EntityLookup
          label="Luthier"
          plural="luthiers"
          buttonRef={button}
          input={
            <TextInput
              label="Luthier"
              {...register('luthierSearch')}
              error={errors.luthierSearch?.message}
            />
          }
          selected={selected}
          visible={lookup !== null}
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
                : makers.filter((maker) =>
                    maker.name.toLowerCase().includes(lookup.toLowerCase()),
                  )
          }
          onSearch={() => {
            void trigger('luthierSearch').then((valid) => {
              if (valid) setLookup(getValues('luthierSearch'));
            });
          }}
          onAssign={(luthier) => {
            setSelected(luthier);
            setValue('luthierId', luthier.id, { shouldDirty: true });
            setValue('luthierSearch', luthier.name);
            setLookup(null);
            button.current?.focus();
          }}
        />
      )}
    </RevisionFields>
  );
}

export function GuitarFormPreview(props: PreviewProps) {
  const { mode, state, longContent } = props;
  const [previewValues, setPreviewValues] = useState<Values>();
  const [reloadNotice, setReloadNotice] = useState(false);
  const maker = mode === 'create' ? null : makers[longContent ? 2 : 0]!;
  const loaded: Values = {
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
    luthierId: maker?.id ?? null,
    brandId: null,
    brandSearch: '',
    luthierSearch: maker?.name ?? '',
    countryId: mode === 'create' ? null : 'US',
  };
  return (
    <div style={{ maxWidth: 1120 }}>
      <EntityForm
        label="Guitar"
        mode={mode}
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
                  comment: 'Correct the catalog description',
                }
              : loaded
        }
        unchanged={(values) =>
          mode !== 'create' &&
          values.name === loaded.name &&
          values.description === loaded.description &&
          values.luthierId === loaded.luthierId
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
