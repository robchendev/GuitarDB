import { useLayoutEffect, type RefObject } from 'react';

export function useFilterPanelPosition(
  open: boolean,
  trigger: RefObject<HTMLButtonElement | null>,
  panel: RefObject<HTMLDivElement | null>,
) {
  useLayoutEffect(() => {
    if (!open) return;
    const viewport = window.visualViewport;
    const position = () => {
      const bounds = trigger.current?.getBoundingClientRect();
      const element = panel.current;
      if (!bounds || !element) return;
      const top = viewport?.offsetTop ?? 0;
      const height = viewport?.height ?? window.innerHeight;
      const above = bounds.top - top;
      const below = top + height - bounds.bottom;
      element.dataset.placement = above > below ? 'above' : 'below';
      element.style.setProperty(
        '--choice-panel-space',
        `${Math.max(above, below)}px`,
      );
      element.style.setProperty('--picker-viewport-top', `${top}px`);
      element.style.setProperty('--picker-viewport-height', `${height}px`);
      element.style.setProperty('--choice-inline-offset', '0px');
      const inset = Number.parseFloat(
        getComputedStyle(document.documentElement).fontSize,
      );
      element.style.setProperty(
        '--choice-inline-offset',
        `${Math.min(0, window.innerWidth - element.getBoundingClientRect().right - inset)}px`,
      );
    };
    position();
    viewport?.addEventListener('resize', position);
    viewport?.addEventListener('scroll', position);
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position, true);
    return () => {
      viewport?.removeEventListener('resize', position);
      viewport?.removeEventListener('scroll', position);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position, true);
    };
  }, [open, trigger, panel]);
}
