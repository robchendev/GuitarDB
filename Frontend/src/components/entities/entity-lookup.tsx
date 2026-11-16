import { useId, useState } from 'react';
import Select, { createFilter } from 'react-select';

import field from '@/components/ui/form/field.module.css';
import { Z_INDEX_RECORD } from '@/config/z-index-record';

import styles from './entity-lookup.module.css';

export type LookupOption<TId extends number | string = number> = {
  id: TId;
  name: string;
};

type LookupSearch =
  | { query: string | null; onSearch: (name: string) => void }
  | { query?: never; onSearch?: never };

export function EntityLookup<T extends LookupOption<number | string>>({
  label,
  plural,
  selected,
  onSelect,
  query,
  onSearch,
  results,
  pending,
  error,
  disabled = false,
  placeholder = `Search for a ${label.toLowerCase()}...`,
}: {
  label: string;
  plural: string;
  selected: T | null;
  onSelect: (option: T | null) => void;
  results: readonly T[] | undefined;
  pending: boolean;
  error: Error | null;
  disabled?: boolean;
  placeholder?: string;
} & LookupSearch) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const search = draft.trim();
  const matches = !onSearch || (query !== null && query === search);
  const message = validationError ?? (matches ? error?.message : undefined);
  const filter = createFilter<T>();
  const options = (matches && !pending && !error ? (results ?? []) : []).filter(
    (option) =>
      onSearch
        ? true
        : filter(
            { label: option.name, value: String(option.id), data: option },
            draft,
          ),
  );
  return (
    <div className={styles.picker}>
      <label htmlFor={id}>{label}</label>
      <Select<T>
        inputId={id}
        instanceId={id}
        value={selected}
        onChange={(option) => {
          onSelect(option);
          setDraft('');
          setValidationError(null);
        }}
        inputValue={draft}
        onInputChange={(value, action) => {
          if (action.action === 'input-change') {
            setDraft(value);
            setValidationError(null);
          } else if (
            !onSearch &&
            ['menu-close', 'input-blur'].includes(action.action)
          ) {
            setDraft('');
          }
        }}
        menuIsOpen={menuOpen}
        onMenuOpen={() => setMenuOpen(true)}
        onMenuClose={() => setMenuOpen(false)}
        onKeyDown={(event) => {
          if (event.key !== 'Enter') return;
          if (!onSearch) {
            if (!menuOpen || !options.length) {
              event.preventDefault();
              event.stopPropagation();
              setMenuOpen(true);
            }
            return;
          }
          if (options.length > 0 && !message) {
            if (!menuOpen) {
              event.preventDefault();
              setMenuOpen(true);
            }
            return;
          }
          event.preventDefault();
          event.stopPropagation();
          setMenuOpen(true);
          if (matches && pending) return;
          if (draft.length > 100) {
            setValidationError(`${label} name must be at most 100 characters`);
            return;
          }
          setValidationError(null);
          onSearch(search);
        }}
        options={options}
        filterOption={onSearch ? undefined : null}
        isLoading={matches && pending}
        getOptionLabel={(option) => option.name}
        getOptionValue={(option) => String(option.id)}
        isClearable
        blurInputOnSelect={false}
        isDisabled={disabled}
        placeholder={placeholder}
        loadingMessage={() => 'Loading...'}
        noOptionsMessage={() =>
          message ?? (matches ? `No ${plural} found.` : 'Press Enter to search')
        }
        aria-invalid={Boolean(message)}
        aria-errormessage={message ? `${id}-error` : undefined}
        unstyled
        menuPortalTarget={document.body}
        menuPosition="fixed"
        styles={{
          menuPortal: (base) => ({
            ...base,
            zIndex: Z_INDEX_RECORD.feedback,
          }),
        }}
        classNames={{
          control: ({ isFocused }) =>
            `${styles.control}${isFocused ? ` ${styles.focused}` : ''}`,
          valueContainer: () => styles.value ?? '',
          placeholder: () => styles.placeholder ?? '',
          indicatorsContainer: () => styles.indicators ?? '',
          clearIndicator: () => styles.indicator ?? '',
          dropdownIndicator: () => styles.indicator ?? '',
          menu: () => styles.menu ?? '',
          menuList: () => styles.list ?? '',
          option: ({ isFocused, isSelected }) =>
            `${styles.option}${isFocused ? ` ${styles.optionFocused}` : ''}${isSelected ? ` ${styles.optionSelected}` : ''}`,
          loadingMessage: () => styles.message ?? '',
          noOptionsMessage: () => styles.message ?? '',
        }}
      />
      {message && (
        <p id={`${id}-error`} className={field.invalidFeedback} role="alert">
          {message}
        </p>
      )}
    </div>
  );
}
