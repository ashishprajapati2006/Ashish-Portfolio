export function api(path: string, options: RequestInit = {}) {
  return fetch("/api/" + path, {
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
    ...options,
  });
}
