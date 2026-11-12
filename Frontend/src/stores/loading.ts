let activeRequests = 0;

let progress = { value: 0, visible: false };

let interval: number | undefined;

let timeout: number | undefined;

const listeners = new Set<() => void>();

function update(value: number, visible: boolean) {
  progress = { value, visible };
  listeners.forEach((listener) => listener());
}

function clearTimers() {
  window.clearInterval(interval);
  window.clearTimeout(timeout);
  interval = undefined;
  timeout = undefined;
}

export function getLoadingProgress() {
  return progress;
}

export function subscribeLoading(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function beginRequest() {
  activeRequests += 1;
  if (activeRequests === 1) {
    clearTimers();
    update(0, true);
    interval = window.setInterval(() => {
      const next = Math.min(0.85, progress.value + 0.01);
      update(next, true);
      if (next === 0.85) {
        window.clearInterval(interval);
        interval = undefined;
      }
    }, 12);
  }
  return () => {
    activeRequests -= 1;
    if (activeRequests === 0) {
      clearTimers();
      update(1, true);
      timeout = window.setTimeout(() => {
        update(1, false);
        timeout = window.setTimeout(() => {
          update(0, false);
          timeout = undefined;
        }, 200);
      }, 200);
    }
  };
}

if (import.meta.hot) {
  import.meta.hot.dispose(clearTimers);
}
