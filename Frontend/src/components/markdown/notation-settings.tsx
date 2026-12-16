import type { NotationOptions } from './notation-options';
import { NotationOptionsControls } from './notation-options-controls';
import styles from './notation-view.module.css';

export function NotationSettings({
  options,
  onChange,
}: {
  options: NotationOptions;
  onChange: (options: NotationOptions) => void;
}) {
  return (
    <div className={styles.controls}>
      <NotationOptionsControls options={options} onChange={onChange} />
    </div>
  );
}
