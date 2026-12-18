import { nameOf, type Played, type SkillCode, SKILLS_OF, type Weather, type WeatherKind } from 'shared';

export type WeatherFeedback = {
  id: number;
  at: number;
  kind: WeatherKind;
  activated: readonly SkillCode[];
  expired: readonly SkillCode[];
};

export const WEATHER_FEEDBACK_MS = 2100;
export const forecastStage = (left: number) => left >= 6 ? 'early' : left >= 3 ? 'near' : 'imminent';

export function skillTiles(w: Weather) {
  return SKILLS_OF[w.kind].map((skill) => {
    const forecasts = [w.plan, w.pending].flatMap((p) => {
      if (!p || p.skill !== skill) return [];
      const left = p.at - w.ply;
      const squares = [...new Set(p.squares.map(nameOf))];
      return left >= 1 && left <= 10 ? [{ left, squares, at: p.at }] : [];
    });
    const next = [...new Map(forecasts.map(p => [`${p.at}:${p.squares.join(',')}`, p])).values()].sort((a,b) => a.left - b.left);
    const active = w.tiles.reduce((left, p) => p.skill === skill && p.squares.length > 0 ? Math.max(left, p.left) : left, 0);
    return { skill, next, active };
  });
}

/** Presentation only. Call for a strictly appended, accepted action suffix, not for saved history. */
export function weatherFeedbackOf(before: Weather | null | undefined, steps: readonly Played[], id: number, at: number): WeatherFeedback | null {
  const after = steps.at(-1)?.state.weather;
  if (!after) return null;
  const allowed: readonly SkillCode[] = SKILLS_OF[after.kind];
  const activated = [...new Set(steps.flatMap(step => step.events.flatMap(event =>
    event.type === 'skill' && allowed.includes(event.skill) && event.squares.length ? [event.skill] : [])))];
  const finalTiles = skillTiles(after);
  // Do not treat a removal by Dời Ô/Phá Ô as natural expiry. Deduplicate by skill, not by affected tile.
  const destroyed = new Set(steps.flatMap(step => step.events.flatMap(event =>
    event.type === 'card' && event.card === 'breakTile' ? event.targets.slice(0, 1) : [])));
  const previousTiles = before?.kind === after.kind ? skillTiles({
    ...before,
    tiles: before.tiles.filter(tile => tile.squares.some(s => !destroyed.has(nameOf(s)))),
  }) : [];
  const elapsed = before ? after.ply - before.ply : 0;
  const expired = elapsed > 0 ? previousTiles.flatMap(p =>
    p.active > 0 && p.active <= elapsed && !activated.includes(p.skill)
      && !finalTiles.find(next => next.skill === p.skill)?.active ? [p.skill] : []) : [];
  return activated.length || expired.length ? { id, at, kind: after.kind, activated, expired } : null;
}
