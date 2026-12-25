/**
 * Requests that start before the page is ready to ask for them, so that nobody waits for the
 * sign-in check, or for the page's own code, before the data even sets out.
 */

/** The one request behind each dashboard. */
export const DASHBOARD_PATHS = {
  "/student": "/student/dashboard",
  "/admin": "/admin/dashboard",
  "/instructor": "/instructor/overview",
} as const;

type Early = Record<string, { at: number; answer: Promise<Response | null> } | undefined>;
declare global {
  interface Window { __early?: Early }
}

/** Runs in the head of the first page, before any other code has loaded. */
export const EARLY_SCRIPT = `(function(){var e=window.__early={};function go(p){e[p]={at:Date.now(),answer:fetch("/api"+p,{credentials:"include"}).catch(function(){return null})}}go("/auth/me");var d=${JSON.stringify(DASHBOARD_PATHS)}[location.pathname];if(d)go(d)})();`;

/** Starts a request that a page is about to make. */
export function startEarly(path: string) {
  (window.__early ??= {})[path] = {
    at: Date.now(),
    answer: fetch(`/api${path}`, { credentials: "include" }).catch(() => null),
  };
}

/** The answer to a request started early. Each is used once, and only while it is fresh and good. */
export async function takeEarly(path: string): Promise<Response | null> {
  const early = window.__early?.[path];
  if (!early) return null;
  delete window.__early![path];
  if (Date.now() - early.at > 10_000) return null;
  const res = await early.answer;
  // For the sign-in check "not signed in" is an answer too.
  return res && (res.ok || (path === "/auth/me" && res.status === 401)) ? res : null;
}
