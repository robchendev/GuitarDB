export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.';
}

export type ServerDiagnostic = {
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
