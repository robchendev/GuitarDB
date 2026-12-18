import { type AlphaTabApi, synth } from '@coderline/alphatab';

export function deferNotationResize(
  renderer: AlphaTabApi,
  element: HTMLElement,
) {
  const viewport = element.parentElement;
  if (!viewport) throw new Error('The notation viewport is unavailable.');
  const originalWidth = element.style.width;
  let width = viewport.clientWidth;
  let timeout: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  let anchor: { index: number; top: number } | undefined;
  renderer.container.width = width;

  const restore = () => {
    const saved = anchor;
    if (!saved) return;
    anchor = undefined;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      frame = 0;
      const bar = renderer.renderer.boundsLookup?.findMasterBarByIndex(
        saved.index,
      );
      if (bar && renderer.playerState !== synth.PlayerState.Playing)
        window.scrollBy({
          top:
            element.getBoundingClientRect().top + bar.realBounds.y - saved.top,
          behavior: 'instant',
        });
    });
  };
  renderer.postRenderFinished.on(restore);

  const observer = new ResizeObserver(() => {
    clearTimeout(timeout);
    if (viewport.clientWidth === 0 || viewport.clientWidth === width) return;
    timeout = setTimeout(() => {
      const next = viewport.clientWidth;
      if (next === 0 || next === width) return;
      const bounds = element.getBoundingClientRect();
      const middle = innerHeight / 2;
      if (
        renderer.playerState !== synth.PlayerState.Playing &&
        bounds.top <= middle &&
        bounds.bottom > middle
      ) {
        const bar = renderer.renderer.boundsLookup?.staffSystems.find(
          ({ realBounds }) => bounds.top + realBounds.y + realBounds.h > middle,
        )?.bars[0];
        if (bar)
          anchor = { index: bar.index, top: bounds.top + bar.realBounds.y };
      }
      width = next;
      renderer.container.width = width;
    }, 150);
  });
  observer.observe(viewport);
  return () => {
    observer.disconnect();
    clearTimeout(timeout);
    cancelAnimationFrame(frame);
    renderer.postRenderFinished.off(restore);
    element.style.width = originalWidth;
  };
}
