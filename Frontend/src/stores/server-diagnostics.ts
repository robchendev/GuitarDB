type ServerDiagnostic = {
  statusCode: number;
  message: string;
  details: string | null;
};

let diagnostic: ServerDiagnostic | null = null;

const diagnosticListeners = new Set<() => void>();

export function getServerDiagnostic() {
  return diagnostic;
}

export function subscribeServerDiagnostics(listener: () => void) {
  diagnosticListeners.add(listener);
  return () => {
    diagnosticListeners.delete(listener);
  };
}

export function reportServerDiagnostic(value: ServerDiagnostic) {
  diagnostic = value;
  diagnosticListeners.forEach((listener) => listener());
}

export function clearServerDiagnostic() {
  diagnostic = null;
  diagnosticListeners.forEach((listener) => listener());
}
