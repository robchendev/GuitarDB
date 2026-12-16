import { useNotation } from './notation-api';
import type { NotationOptions } from './notation-options';
import { NotationOptionsControls } from './notation-options-controls';
import { notationStaffRoles } from './notation-staves';
import styles from './notation-view.module.css';

export function NotationSettings({
  id,
  options,
  onChange,
}: {
  id: string;
  options: NotationOptions;
  onChange: (options: NotationOptions) => void;
}) {
  const notation = useNotation(id);
  if (notation.isPending) return <p role="status">Loading notation...</p>;
  if (notation.error) return <p role="alert">{notation.error.message}</p>;
  const roles = notationStaffRoles(
    notation.data.score.tracks.map((track) => ({
      staves: track.staves.map((staff) => ({
        showStandardNotation: staff.showstandardnotation,
        showTablature: staff.showtablature,
        tuning: staff.stringtuning.tunings,
        isPercussion: staff.ispercussion,
      })),
    })),
  );
  return (
    <div className={styles.controls}>
      <NotationOptionsControls
        options={options}
        available={{
          standard: roles.some((role) => role.standard),
          tab: roles.some((role) => role.tab),
        }}
        onChange={onChange}
        editing
      />
    </div>
  );
}
