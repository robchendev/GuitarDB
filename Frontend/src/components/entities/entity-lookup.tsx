import { useCallback, useId, useLayoutEffect, useRef, useState } from 'react';
import Select, {
  components,
  type InputProps,
  type SelectInstance,
} from 'react-select';

import field from '@/components/ui/form/field.module.css';
import { Z_INDEX_RECORD } from '@/config/z-index-record';
import { lookupKey, lookupLabel, type LookupReference } from '@/utils/lookup';

import styles from './entity-lookup.module.css';

export type LookupOption<TId extends number | string = number> = {
  id: TId;
  name: string;
};

function LookupInput<T extends LookupReference>(props: InputProps<T, false>) {
  const { selectProps } = props;
  const description =
    'aria-describedby' in selectProps &&
    typeof selectProps['aria-describedby'] === 'string'
      ? selectProps['aria-describedby']
      : undefined;
  return (
    <components.Input
      {...props}
      aria-describedby={
        [props['aria-describedby'], description].filter(Boolean).join(' ') ||
        undefined
      }
    />
  );
}

export function EntityLookup<T extends LookupReference>({
  label,
  labelledBy,
  staticLabel = false,
  hint,
  plural,
  selected,
  onSelect,
  query,
  onSearch,
  results,
  pending,
  error,
  disabled = false,
  collapsedPlaceholder,
  isOptionDisabled,
  name,
  selectRef,
  onBlur,
  fieldError,
  focusOnMount = false,
  inlineMenu = false,
  maxSearchLength = 100,
  groupBy,
  showIds = true,
}: {
  label: string;
  labelledBy?: string;
  staticLabel?: boolean;
  hint?: string | undefined;
  plural: string;
  selected: T | null;
  onSelect: (option: T | null) => void | boolean;
  query: string | null;
  onSearch: (name: string) => void;
  results: readonly T[] | undefined;
  pending: boolean;
  error: Error | null;
  disabled?: boolean;
  collapsedPlaceholder?: string;
  isOptionDisabled?: (option: T) => boolean;
  name?: string;
  selectRef?: (instance: SelectInstance<T> | null) => void;
  onBlur?: () => void;
  fieldError?: string | undefined;
  focusOnMount?: boolean;
  inlineMenu?: boolean;
  maxSearchLength?: number;
  groupBy?: (option: T) => string | undefined;
  showIds?: boolean;
}) {
  const id = useId();
  const select = useRef<SelectInstance<T>>(null);
  const assignRef = useCallback(
    (instance: SelectInstance<T> | null) => {
      select.current = instance;
      selectRef?.(instance);
    },
    [selectRef],
  );
  useLayoutEffect(() => {
    if (focusOnMount) select.current?.focus();
  }, [focusOnMount]);
  const [draft, setDraft] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const search = draft.trim();
  const matches = query !== null && query === search;
  const searchError = validationError ?? (matches ? error?.message : undefined);
  const message = searchError ?? fieldError;
  const options =
    matches && !pending && !error ? (results ?? []).slice(0, 20) : [];
  const groups = new Map<string | undefined, T[]>();
  for (const option of options) {
    const key = groupBy?.(option);
    const entries = groups.get(key) ?? [];
    entries.push(option);
    groups.set(key, entries);
  }
  const groupedOptions = groupBy
    ? [...groups].flatMap<T | { label: string; options: T[] }>(
        ([label, entries]) =>
          label === undefined ? entries : [{ label, options: entries }],
      )
    : options;
  const listOpen = menuOpen && (!inlineMenu || options.length > 0);
  const showLookupStatus = inlineMenu && !message && options.length === 0;
  const lookupStatus = matches
    ? pending
      ? 'Loading...'
      : `No ${plural} found.`
    : 'Press Enter to search.';
  return (
    <div className={styles.picker}>
      {!labelledBy &&
        (staticLabel ? (
          <span id={`${id}-label`} className={styles.staticLabel}>
            {label}
          </span>
        ) : (
          <label htmlFor={id}>{label}</label>
        ))}
      {hint && (
        <p id={`${id}-hint`} className={field.hint}>
          {hint}
        </p>
      )}
      <Select<T>
        openMenuOnFocus={focusOnMount}
        {...(name === undefined ? {} : { name })}
        ref={assignRef}
        {...(onBlur ? { onBlur } : {})}
        inputId={id}
        aria-labelledby={
          labelledBy ?? (staticLabel ? `${id}-label` : undefined)
        }
        instanceId={id}
        value={selected}
        onChange={(option) => {
          if (onSelect(option) === false) return;
          setDraft('');
          setValidationError(null);
        }}
        inputValue={draft}
        onInputChange={(value, action) => {
          if (action.action === 'input-change') {
            setDraft(value);
            setValidationError(null);
          }
        }}
        menuIsOpen={listOpen}
        onMenuOpen={() => setMenuOpen(true)}
        onMenuClose={() => {
          setMenuOpen(false);
          if (collapsedPlaceholder !== undefined) {
            setDraft('');
            setValidationError(null);
          }
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          if (options.length > 0 && !searchError) {
            if (!listOpen) {
              event.preventDefault();
              setMenuOpen(true);
            }
            if (isOptionDisabled && options.every(isOptionDisabled)) {
              event.preventDefault();
              event.stopPropagation();
            }
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          setMenuOpen(true);
          if (matches && pending) return;
          if (draft.length > maxSearchLength) {
            setValidationError(
              `${label} name must be at most ${maxSearchLength} characters`,
            );
            return;
          }
          if (search === '#') {
            setValidationError('Enter an ID after #.');
            return;
          }
          setValidationError(null);
          onSearch(search);
        }}
        options={groupedOptions}
        isLoading={matches && pending}
        getOptionLabel={showIds ? lookupLabel : (option) => option.name}
        getOptionValue={lookupKey}
        filterOption={null}
        {...(isOptionDisabled ? { isOptionDisabled } : {})}
        maxMenuHeight={280}
        isClearable
        blurInputOnSelect={false}
        tabSelectsValue={!inlineMenu}
        isDisabled={disabled}
        controlShouldRenderValue={
          collapsedPlaceholder === undefined || !listOpen
        }
        placeholder={
          (listOpen ? undefined : collapsedPlaceholder) ??
          (showIds ? 'Name or #ID' : 'Name')
        }
        loadingMessage={() => 'Loading...'}
        noOptionsMessage={() =>
          message ?? (matches ? `No ${plural} found.` : 'Press Enter to search')
        }
        aria-invalid={Boolean(message)}
        aria-errormessage={message ? `${id}-error` : undefined}
        aria-describedby={
          message
            ? `${id}-error`
            : showLookupStatus
              ? `${id}-status`
              : hint
                ? `${id}-hint`
                : undefined
        }
        unstyled
        components={{
          Input: LookupInput,
          ...(inlineMenu
            ? { DropdownIndicator: null, IndicatorSeparator: null }
            : {}),
        }}
        {...(inlineMenu ? {} : { menuPortalTarget: document.body })}
        menuPosition={inlineMenu ? 'absolute' : 'fixed'}
        styles={{
          control: (base) => ({
            ...base,
            minHeight: 'var(--lookup-height, 34px)',
          }),
          menu: (base) => (inlineMenu ? { ...base, position: 'static' } : base),
          menuPortal: (base) => ({
            ...base,
            zIndex: Z_INDEX_RECORD.feedback,
          }),
        }}
        classNames={{
          control: ({ isDisabled }) =>
            isDisabled && collapsedPlaceholder !== undefined
              ? `${styles.control} ${styles.controlDisabled}`
              : (styles.control ?? ''),
          valueContainer: () => styles.value ?? '',
          placeholder: () => styles.placeholder ?? '',
          indicatorsContainer: () => styles.indicators ?? '',
          clearIndicator: () => styles.indicator ?? '',
          dropdownIndicator: () => styles.indicator ?? '',
          menu: () => styles.menu ?? '',
          menuList: () => styles.list ?? '',
          group: () => styles.group ?? '',
          groupHeading: () => styles.groupHeading ?? '',
          option: ({ isFocused, isSelected, isDisabled }) =>
            `${styles.option}${isFocused ? ` ${styles.optionFocused}` : ''}${isSelected ? ` ${styles.optionSelected}` : ''}${isDisabled ? ` ${styles.optionDisabled}` : ''}`,
          loadingMessage: () => styles.message ?? '',
          noOptionsMessage: () => styles.message ?? '',
        }}
      />
      {message && (
        <p id={`${id}-error`} className={field.invalidFeedback} role="alert">
          {message}
        </p>
      )}
      {showLookupStatus && (
        <p className={styles.message} id={`${id}-status`} role="status">
          {lookupStatus}
        </p>
      )}
    </div>
  );
}
