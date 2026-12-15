import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { EVENT_CHALLENGE_FIXTURES } from './gameContent';

it('keeps authored challenge IDs, tiers and ordered canonical actions synchronized with the reward server', () => {
  const sql = readFileSync(new URL('../../../supabase/migrations/20261215080000_event_reward_engine.sql', import.meta.url), 'utf8');
  const seed = sql.match(/insert into event_engine\.challenges \(event_id,challenge_id,tier,solution\) values(?<rows>[^;]+);/)?.groups?.rows;
  expect(seed).toBeDefined();
  const rows = Array.from(seed.matchAll(/\('([^']+)','([^']+)',(\d+),array\[([^\]]+)\]\)/g), ([, eventId, id, tier, actions]) => ({
    eventId, id, tier: Number(tier), solution: Array.from(actions.matchAll(/'([^']+)'/g), ([, action]) => action),
  }));
  const fixtures = Object.entries(EVENT_CHALLENGE_FIXTURES).flatMap(([eventId, values]) =>
    values.map(({ id, tier, solution }) => ({ eventId, id, tier, solution })));
  expect(rows).toHaveLength(18);
  expect(rows).toEqual(expect.arrayContaining(fixtures));
});
