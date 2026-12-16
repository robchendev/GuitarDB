import type { NotationOptions } from './notation-options';

export function NotationOptionsControls({
  options,
  available,
  onChange,
  editing = false,
}: {
  options: NotationOptions;
  available: { standard: boolean; tab: boolean };
  onChange: (options: NotationOptions) => void;
  editing?: boolean;
}) {
  const standard = available.standard && (options.standard || !available.tab);
  const tab = available.tab && (options.tab || !available.standard);
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={standard}
          disabled={!available.standard || (standard && !tab)}
          onChange={(event) =>
            onChange({ ...options, standard: event.currentTarget.checked })
          }
        />
        Standard notation
      </label>
      <label>
        <input
          type="checkbox"
          checked={tab}
          disabled={!available.tab || (tab && !standard)}
          onChange={(event) =>
            onChange({ ...options, tab: event.currentTarget.checked })
          }
        />
        TAB
      </label>
      {editing &&
        (
          [
            ['playback', 'Playback'],
            ['header', 'Score header'],
            ['wristThump', 'Wrist thump sound'],
            ['thumbSlap', 'Thumb slap sound'],
          ] as const
        ).map(([key, label]) => (
          <label key={key}>
            <input
              type="checkbox"
              checked={options[key]}
              disabled={
                !options.playback &&
                (key === 'wristThump' || key === 'thumbSlap')
              }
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
