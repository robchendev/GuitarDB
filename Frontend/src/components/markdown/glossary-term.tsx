import { useEffect, useId, useRef } from 'react';

import styles from './glossary-term.module.css';

export function GlossaryTerm({
  term,
  definition,
}: {
  term: string;
  definition: string;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const tooltip = useRef<HTMLSpanElement>(null);
  const pinned = useRef(false);
  function close() {
    pinned.current = false;
    tooltip.current?.hidePopover();
  }
  function positionTooltip() {
    const button = trigger.current;
    const popup = tooltip.current;
    if (!button || !popup?.matches(':popover-open')) return;
    const rect = button.getBoundingClientRect();
    const width = popup.offsetWidth;
    const height = popup.offsetHeight;
    popup.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))}px`;
    popup.style.top = `${rect.top >= height + 8 ? rect.top - height : rect.bottom}px`;
  }
  function open() {
    tooltip.current?.showPopover();
    positionTooltip();
  }
  useEffect(() => {
    window.addEventListener('scroll', positionTooltip, true);
    window.addEventListener('resize', positionTooltip);
    return () => {
      window.removeEventListener('scroll', positionTooltip, true);
      window.removeEventListener('resize', positionTooltip);
    };
  }, []);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={styles.term}
        aria-describedby={id}
        onFocus={open}
        onBlur={close}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') open();
        }}
        onPointerLeave={(event) => {
          if (
            event.relatedTarget !== tooltip.current &&
            !pinned.current &&
            document.activeElement !== trigger.current
          )
            close();
        }}
        onClick={() => {
          if (pinned.current) close();
          else {
            pinned.current = true;
            open();
          }
        }}
        onKeyDown={(event) => {
          if (event.key === 'Escape') close();
        }}
      >
        {term}
      </button>
      <span
        id={id}
        ref={tooltip}
        role="tooltip"
        popover="auto"
        className={styles.tooltip}
        onPointerLeave={() => {
          if (!pinned.current && document.activeElement !== trigger.current)
            close();
        }}
        onToggle={(event) => {
          if (event.newState === 'closed') pinned.current = false;
        }}
      >
        {definition}
      </span>
    </>
  );
}
