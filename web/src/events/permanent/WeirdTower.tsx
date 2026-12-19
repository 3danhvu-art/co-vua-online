import { useMemo, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Link, useSearchParams } from 'react-router';
import { useLocale } from '../../i18n/LocaleProvider';
import EventChallenge from '../EventChallenge';
import { getChallenges } from '../gameContent';
import { useEventProgress } from '../useEventProgress';
import {
  TOWER_EVENT_ID, TOWER_FLOORS, TOWER_REWARD_FLOORS, clearedCount, floorCleared, loadTowerProgress,
  nextTowerFloor, recordTowerClear, type TowerFloor,
} from './towerData';
import { permanentCopy } from './permanentCopy';
import '../../ui/skins/event-tokens.css';
import './permanent.css';

const art = import.meta.env.BASE_URL + 'art/icons/';
const bandIcon: Record<TowerFloor['band'], string> = {
  lava: art + 'weather/lava.png',
  ice: art + 'weather/ice.png',
  disaster: art + 'weather/disaster.png',
  boss: art + 'pixel/winner.png',
};

type Props = { eventClient?: SupabaseClient | null; eventUserId?: string | null };

export default function WeirdTower({ eventClient, eventUserId }: Props) {
  const { locale } = useLocale();
  const c = permanentCopy(locale);
  const [params, setParams] = useSearchParams();
  const challenges = useMemo(() => getChallenges(TOWER_EVENT_ID, locale), [locale]);
  const ids = useMemo(() => challenges.map((challenge) => challenge.id), [challenges]);
  const [progress, setProgress] = useState(() => loadTowerProgress(localStorage));
  const {data, status, submit} = useEventProgress(TOWER_EVENT_ID, eventClient ?? null, eventUserId);

  const requested = Number(params.get('floor'));
  const fallback = nextTowerFloor(ids, progress);
  const floor = TOWER_FLOORS.find((f) => f.number === requested) ?? fallback;
  const challenge = floor.challengeIndex !== undefined ? challenges[floor.challengeIndex] : undefined;

  // Same reward path as the shared event page: only an earning, server-approved event submits a solve.
  const earning = status === 'ready' && data?.catalog.active === true && data.progress.phase === 'earning';
  const practice = !earning || !challenge || !!data?.progress.completed.includes(challenge.id);

  function choose(number: number) {
    const next = new URLSearchParams(params);
    next.set('floor', String(number));
    setParams(next, { replace: true });
  }

  const floorName = (f: TowerFloor) => {
    if (f.bot) return c('bossTitle');
    const ch = f.challengeIndex !== undefined ? challenges[f.challengeIndex] : undefined;
    return ch ? ch.title : c('soon');
  };

  return (
    <section className="wcpe-tower" aria-label={c('tower')}>
      <section className="wc-panel wcpe-tower-list" aria-labelledby="wcpe-tower-title">
        <h2 id="wcpe-tower-title" className="wc-panel-title">{c('tower')} · {c('cleared', clearedCount(ids, progress), TOWER_FLOORS.length)}</h2>
        <ol className="wcpe-floors" aria-label={c('floors')}>
          {TOWER_FLOORS.map((f) => {
            const cleared = floorCleared(f, ids, progress);
            const id = f.challengeIndex !== undefined ? ids[f.challengeIndex] : undefined;
            const stars = id ? progress.stars[id] : undefined;
            const open = f.bot || (f.challengeIndex !== undefined && id !== undefined);
            return (
              <li key={f.number}>
                <button type="button" className="wcpe-floor" data-band={f.band} data-open={open ? 'true' : undefined}
                  data-cleared={cleared ? 'true' : undefined} aria-current={f.number === floor.number ? 'step' : undefined}
                  onClick={() => choose(f.number)}>
                  <img src={bandIcon[f.band]} alt="" />
                  <span>{c('floor', f.number)} · {floorName(f)}</span>
                  {stars !== undefined && <em aria-label={c('stars', stars)}>{'★'.repeat(stars)}{'☆'.repeat(3 - stars)}</em>}
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="wc-panel wcpe-tower-floor" aria-labelledby="wcpe-floor-title">
        <h2 id="wcpe-floor-title" className="wc-panel-title">
          <img src={bandIcon[floor.band]} alt="" /> {c('floor', floor.number)} · {c(floor.band)}
        </h2>
        {challenge && floor.challengeIndex !== undefined ? (
          <EventChallenge
            key={challenge.id}
            eventId={TOWER_EVENT_ID}
            locale={locale}
            challengeIndex={floor.challengeIndex}
            practiceMode={practice}
            onComplete={async (challengeId, moves) => {
              if (!practice) await submit({kind: 'solve', challengeId, moves});
            }}
            onSolved={(challengeId, wrong) => setProgress((p) => recordTowerClear(localStorage, p, challengeId, wrong))}
          />
        ) : floor.bot ? (
          <div className="wcpe-floor-empty">
            <p>{c('bossText')}</p>
            <div className="wcpe-actions">
              <Link className="wc-btn primary" to="/bot?mode=weird">{c('playBot')}</Link>
              <Link className="wc-btn" to="/setup">{c('setup')}</Link>
            </div>
          </div>
        ) : (
          <div className="wcpe-floor-empty">
            <p>{c('soonText')}</p>
            <button type="button" className="wc-btn primary" onClick={() => choose(fallback.number)}>
              {c('floor', fallback.number)} →
            </button>
          </div>
        )}
      </section>

      <aside className="wc-panel wcpe-tower-side" aria-labelledby="wcpe-milestone-title">
        <h2 id="wcpe-milestone-title" className="wc-panel-title">{c('milestones')}</h2>
        <ul className="wcpe-milestones">
          {TOWER_REWARD_FLOORS.map((number) => {
            const f = TOWER_FLOORS[number - 1];
            return (
              <li key={number} data-band={f.band}>
                <img src={bandIcon[f.band]} alt="" />
                <span>{c('rewardFloor', number)}</span>
              </li>
            );
          })}
        </ul>
        <p className="wcpe-note">{c('rewardNote')}</p>
        <p className="wcpe-note">{c('starRule')}</p>
        <div className="wcpe-actions">
          <Link className="wc-btn" to="/bot?mode=weird">{c('playBot')}</Link>
          <Link className="wc-btn" to="/setup">{c('setup')}</Link>
        </div>
      </aside>
    </section>
  );
}
