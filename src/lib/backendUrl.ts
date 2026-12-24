const APPS_SCRIPT_URL = /^https:\/\/script\.google\.com\/(a\/macros\/[^/]+|macros)\/s\/[\w-]+\/exec$/;

/**
 * Returns why a configured backend URL is unusable, or null when it is fine.
 * Blank is fine (Mock Mode). Used at build time so a bad value never ships.
 */
export function backendUrlProblem(raw: string | undefined): string | null {
  const url = (raw ?? '').trim();
  if (!url || APPS_SCRIPT_URL.test(url)) return null;
  return (
    'VITE_APPS_SCRIPT_URL must be the plain Apps Script web app URL ' +
    '(https://script.google.com/macros/s/.../exec), with no brackets, quotes or Markdown link.'
  );
}
