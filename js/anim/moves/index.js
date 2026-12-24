// Loads the movement families of one catalogue section on demand. Section = file name in this folder.

/** Definition for an exercise of the catalogue ({ id, group }) or for an explicit [family, options] pair. */
export async function loadMove(group, idOrAnim) {
  const { MOVES, ANIM } = await import(`./${group}.js`);
  const anim = Array.isArray(idOrAnim) ? idOrAnim : ANIM[idOrAnim];
  if (!anim) throw new Error(`no animation for ${group}/${idOrAnim}`);
  if (!MOVES[anim[0]]) throw new Error('unknown family ' + anim[0]);
  return MOVES[anim[0]](anim[1] || {});
}
