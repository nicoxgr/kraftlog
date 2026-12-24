// Moving between pages without importing the router everywhere.

let render = () => {};
export const onNavigate = (fn) => { render = fn; };
export const path = () => location.hash.replace(/^#/, '') || '/';
/** Position in the session history, decides the direction of the transition. */
export const position = () => history.state?.i ?? 0;

export function go(to, { replace = false } = {}) {
  if (to === path()) return;
  if (replace) history.replaceState({ i: position() }, '', `#${to}`); else history.pushState({ i: position() + 1 }, '', `#${to}`);
  render();
}
/** One step back, or to the fallback when the app was opened on this page. */
export function back(fallback = '/') { if (position() > 0) history.back(); else go(fallback, { replace: true }); }
/** Draws the current page again, scroll position stays. */
export const refresh = () => render(true);
