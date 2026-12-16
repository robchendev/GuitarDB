import type { NotationOptions } from './notation-options';

export function NotationOptionsControls({
  options,
  onChange,
}: {
  options: NotationOptions;
  onChange: (options: NotationOptions) => void;
}) {
  return (
    <>
      {(
        [
          ['wristThump', 'Wrist thump sound'],
          ['thumbSlap', 'Thumb slap sound'],
        ] as const
      ).map(([key, label]) => (
        <label key={key}>
          <input
            type="checkbox"
            checked={options[key]}
            onChange={(event) =>
              onChange({ ...options, [key]: event.currentTarget.checked })
            }
          />
          {label}
        </label>
      ))}
    </>
  );
}
