// Will this step of the fight be seen? On a slow machine several steps go by for
// each picture; in all but the last, what is only for the eye is put off.
export const view = { unseen: false };
/** Do something that was put off now, because the fight needs it. */
export function atOnce(fn) {
  const was = view.unseen;
  view.unseen = false;
  fn();
  view.unseen = was;
}
/** Time owed to something not shown: add dt, and get 0 back while unseen. */
export function due(o, dt) {
  o.owed = Math.min((o.owed ?? 0) + dt, 0.25);
  if (view.unseen) return 0;
  const t = o.owed;
  o.owed = 0;
  return t;
}
