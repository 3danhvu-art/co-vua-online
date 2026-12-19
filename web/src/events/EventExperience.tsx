import { useState, type ReactNode } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Link } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { useCopy } from '../i18n/extended/useCopy';
import type { EventMilestone, GameEvent } from './data';
import EventChallenge from './EventChallenge';
import { EventActivityArt, type EventActivityId } from './EventActivityArt';
import { EventSeal } from './EventSeal';
import { getChallenges } from './gameContent';
import { useEventProgress, type EventAction } from './useEventProgress';
import './event-experience.css';
import '../ui/skins/event-tokens.css';
import './eventVisuals.css';
import './event-activity-art.css';

type TabId = EventActivityId;
const tabs: readonly { id: TabId; title: string; icon: string }[] = [
  {id: 'solo', title: 'Chơi đơn', icon: 'board'},
  {id: 'online', title: 'Đấu online', icon: 'duel'},
  {id: 'daily', title: 'Điểm danh', icon: 'calendar'},
  {id: 'draw', title: 'Vòng quay', icon: 'draw'},
  {id: 'exchange', title: 'Đổi quà', icon: 'exchange'},
];
const phaseText = {
  preview: 'Chưa mở phần thưởng',
  upcoming: 'Sắp mở',
  earning: 'Đang kiếm thưởng',
  spend: 'Chỉ đổi quà',
  closed: 'Đã kết thúc',
} as const;

function Icon({name}: {name: string}) {
  const shapes: Record<string,string> = {
    board: 'M4 4h16v16H4zM9 4v16m6-16v16M4 9h16M4 15h16',
    duel: 'M4 20v-3a4 4 0 0 1 8 0v3m2-7a4 4 0 0 1 6 4v3M8 4a3 3 0 1 1 0 6a3 3 0 0 1 0-6Zm7 1a3 3 0 0 1 0 6',
    calendar: 'M3 6h18v15H3zM7 3v6m10-6v6M3 11h18m-12 4l2 2 4-4',
    draw: 'M12 2v3m0 14v3M2 12h3m14 0h3M12 4a8 8 0 1 1 0 16a8 8 0 0 1 0-16Zm0 4l1.4 2.6L16 12l-2.6 1.4L12 16l-1.4-2.6L8 12l2.6-1.4Z',
    exchange: 'M4 8h16v12H4zM2 6h20v4H2zm10 4v10m0-14c0-4-5-5-5-2c0 2 3 2 5 2c0-4 5-5 5-2c0 2-3 2-5 2Z',
  };
  return <svg className="wcex-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={shapes[name]}/></svg>;
}

type Props = {
  event: GameEvent;
  milestones: readonly EventMilestone[];
  eventClient?: SupabaseClient | null;
  eventUserId?: string | null;
  children?: ReactNode;
};

export default function EventExperience({event,milestones,eventClient,eventUserId,children}: Props) {
  const tr = useCopy();
  const {locale} = useLocale();
  const [tab, setTab] = useState<TabId>('solo');
  const [challengeIndex, setChallengeIndex] = useState(0);
  const [actionStatus, setActionStatus] = useState<{key: string; result: 'confirmed' | 'error'; params?: readonly (string | number)[]} | null>(null);
  const {data, status, pending, error, submit} = useEventProgress(event.id, eventClient ?? null, eventUserId);
  const challenges = getChallenges(event.id, locale);
  const progress = data?.progress;
  const catalog = data?.catalog;
  const active = status === 'ready' && catalog?.active === true && progress != null;
  const phase = active ? progress.phase : 'preview';
  const earning = phase === 'earning';
  const spending = earning || phase === 'spend';
  const phaseName = tr(phaseText[phase]);
  const mode = catalog?.mode ?? (event.category === 'skin' ? 'timed' : event.category === 'challenge' ? 'recurring' : 'permanent');
  const modeName = tr(mode === 'recurring' ? 'Theo tuần' : mode === 'timed' ? 'Theo đợt' : 'Mở thường trực');
  const index = challengeIndex < challenges.length ? challengeIndex : 0;
  const capReached = active && catalog.dailyCap !== null && progress.todayPoints >= catalog.dailyCap;
  const practice = !earning || capReached || !!progress?.completed.includes(challenges[index]?.id ?? '');
  const points = progress?.points ?? 0;
  const rulesTitle = tr('Chưa công bố lịch hoặc phần thưởng. Bạn vẫn có thể chơi thử.');
  const number = new Intl.NumberFormat(locale);
  const formatDate = (value: string | null | undefined) => {
    if (!value) return null;
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return null;
    return new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeStyle: 'short'}).format(date);
  };

  async function apply(action: EventAction) {
    if (!active || pending || ((action.kind === 'solve' || action.kind === 'claim') ? !earning : !spending)) return;
    setActionStatus(null);
    const result = await submit(action);
    if (!result?.ok) {
      setActionStatus({key:'Thao tác chưa hoàn tất. Vui lòng thử lại.',result:'error'});
      return;
    }
    const itemId = result.result?.itemId ?? (action.kind === 'exchange' ? action.itemId : null);
    const itemName = [...result.catalog.drawPool, ...result.catalog.shop].find((item) => item.id === itemId)?.name;
    if (action.kind === 'draw' && result.result?.duplicate && result.result.coins !== undefined) {
      setActionStatus({key:'Quà trùng đã đổi thành {0} xu.',result:'confirmed',params:[number.format(result.result.coins)]});
    } else if (itemName) {
      setActionStatus({key:'Đã nhận {0}.',result:'confirmed',params:[tr(itemName)]});
    } else {
      setActionStatus({key:'Đã ghi nhận.',result:'confirmed'});
    }
  }

  function unavailable() {
    if (status === 'signed-out') return <><p>{tr('Đăng nhập để xem tiến độ và số dư.')}</p><Link className="wc-btn" to="/login">{tr('Đăng nhập')}</Link></>;
    if (status === 'loading') return <p role="status">{tr('Đang tải tiến độ…')}</p>;
    if (status === 'unavailable') return <p role="status">{tr('Chưa thể tải tiến độ sự kiện.')}</p>;
    return <p>{rulesTitle}</p>;
  }

  const grants = active ? catalog.milestones : [];
  const next = [...grants].sort((a,b) => a.points - b.points).find((milestone) => milestone.points > points);
  const goal = grants.reduce<(typeof grants)[number] | undefined>((highest, milestone) => !highest || milestone.points > highest.points ? milestone : highest, undefined);
  const loginLimitReached = active && catalog.daily.limit !== null && progress.loginCount >= catalog.daily.limit;
  const dates = active ? [
    ['Bắt đầu kiếm thưởng', formatDate(progress.earnStartsAt)],
    ['Hết thời gian kiếm thưởng', formatDate(progress.earnEndsAt)],
    ['Hạn cuối đổi quà', formatDate(progress.spendEndsAt)],
    ['Tuần bắt đầu', formatDate(progress.weekStartsAt)],
  ].filter(([, value]) => value) : [];

  return (
    <section className="wcex" data-tone={event.tone} data-event-style={event.id} aria-label={tr('Hoạt động sự kiện')}>
      <div className="wcex-mobile-phase wcex-pills"><span className="wcev-pill subtle">{modeName}</span><span className="wcev-pill subtle">{phaseName}</span></div>
      <nav className="wcex-tabs" aria-label={tr('Hoạt động sự kiện')}>
        {tabs.map(({id,title})=>(
          <button type="button" key={id} className="wcex-tab" aria-pressed={tab === id} onClick={() => {setTab(id);setActionStatus(null);}}>
            <EventActivityArt eventId={event.id} activity={id} />
            <span className="wcex-tab-label">{tr(title)}</span>
          </button>
        ))}
      </nav>
      <div className="wcex-grid">
        <section className="wc-panel wcex-main" aria-labelledby="wcex-main-title">
          <h2 id="wcex-main-title" className="wc-panel-title wcex-activity-title">
            <span>{tr(tabs.find(({id}) => id === tab)?.title ?? 'Thử thách')}</span>
            <EventSeal key={tab} eventId={event.id} cue="tab" />
          </h2>
          {tab === 'solo' && challenges.length === 0 && <p>{tr('Chưa có thử thách chơi đơn.')}</p>}
          {tab === 'solo' && challenges.length > 0 && (
            <>
              <label className="wcex-select">
                <span>{tr('Chọn thử thách')}</span>
                <select value={index} onChange={(e) => {setChallengeIndex(Number(e.currentTarget.value));setActionStatus(null);}}>
                  {challenges.map((challenge, position)=><option key={challenge.id} value={position}>{position+1}. {challenge.title}</option>)}
                </select>
              </label>
              {capReached && <p className="wcex-note">{tr('Đã đạt giới hạn điểm hôm nay. Bạn vẫn có thể chơi thử.')}</p>}
              <EventChallenge
                key={challenges[index].id}
                eventId={event.id}
                locale={locale}
                challengeIndex={index}
                practiceMode={practice}
                onComplete={async (challengeId, moves) => {
                  if (!practice) await apply({kind:'solve',challengeId,moves});
                }}
              />
            </>
          )}
          {tab === 'online' && (
            <div className="wcex-unavailable"><Icon name="duel"/><p>{tr('Chưa có ghép trận sự kiện. Chơi đơn vẫn khả dụng.')}</p>
              <button className="wc-btn" type="button" onClick={() => setTab('solo')}>{tr('Chơi đơn')}</button>
            </div>
          )}
          {tab !== 'solo' && tab !== 'online' && (!active || !catalog || !progress) && (
            <div className="wcex-unavailable"><Icon name={tabs.find(({id})=>id===tab)?.icon ?? 'exchange'}/>{unavailable()}</div>
          )}
          {tab === 'daily' && active && (
            <>
              <p className="wcex-note">{tr(catalog.daily.limit === null ? 'Đã điểm danh {0} lần.' : 'Đã điểm danh {0}/{1} lần.', number.format(progress.loginCount), number.format(catalog.daily.limit ?? 0))}</p>
              <div className="wcex-balances"><b>{tr('{0} xu',number.format(catalog.daily.coins))}</b><b>{tr('{0} vé',number.format(catalog.daily.tickets))}</b></div>
              <button type="button" className="wc-btn primary" disabled={!earning || !progress.canClaim || loginLimitReached || pending} onClick={() => void apply({kind:'claim'})}>
                {tr(loginLimitReached ? 'Đã nhận đủ quà điểm danh' : progress.claimedToday ? 'Đã nhận hôm nay' : 'Nhận quà hôm nay')}
              </button>
            </>
          )}
          {tab === 'draw' && active && catalog && progress && (
            <>
              <p className="wcex-note">{tr('Mỗi lượt quay dùng vé kiếm được trong sự kiện.')}</p>
              <button type="button" className="wc-btn primary" disabled={!spending || pending || progress.tickets < 1 || catalog.drawPool.length === 0} onClick={() => void apply({kind:'draw'})}>
                {tr('Quay · 1 vé')}
              </button>
              {catalog.drawPool.length > 0 ? <details className="wcex-odds" open>
                <summary>{tr('Tỉ lệ quà')}</summary>
                <ul className="wcex-list">
                  {catalog.drawPool.map((item) => (
                    <li key={item.id}>
                      <span>{tr(item.name)}<small>{tr('Quà trùng tự đổi thành {0} xu.',number.format(item.duplicateCoins))}</small></span>
                      <b>{new Intl.NumberFormat(locale, {style:'percent',maximumFractionDigits:3}).format(item.chance / 100)}</b>
                    </li>
                  ))}
                </ul>
              </details> : <p className="wcex-note">{tr('Chưa có dữ liệu phần thưởng.')}</p>}
            </>
          )}
          {tab === 'exchange' && active && catalog.shop.length === 0 && <p className="wcex-note">{tr('Chưa có dữ liệu phần thưởng.')}</p>}
          {tab === 'exchange' && active && catalog.shop.length > 0 && (
            <ul className="wcex-list">
              {catalog.shop.map((item) => (
                <li key={item.id}>
                  <span>{tr(item.name)}</span>
                  <button type="button" className="wc-btn" disabled={!spending || pending || progress.coins < item.cost || progress.owns.includes(item.id)} onClick={() => void apply({kind:'exchange',itemId:item.id})}>
                    {progress.owns.includes(item.id) ? tr('Đã sở hữu') : tr('{0} xu',number.format(item.cost))}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p className="wcex-feedback" role="status" data-result={actionStatus?.result ?? (error && active ? 'error' : undefined)}>
            {actionStatus?.result === 'confirmed' && <EventSeal eventId={event.id} cue="reward" />}
            {actionStatus ? tr(actionStatus.key,...(actionStatus.params ?? [])) : error && active ? tr('Thao tác chưa hoàn tất. Vui lòng thử lại.') : ''}
          </p>
        </section>

        <aside className="wcex-side">
          <section className="wc-panel wcex-progress" aria-labelledby="wcex-progress-title">
            <h2 id="wcex-progress-title" className="wc-panel-title">{tr('Tiến độ sự kiện')}</h2>
            <div className="wcex-pills wcex-desktop-phase"><span className="wcev-pill subtle">{modeName}</span><span className="wcev-pill subtle">{phaseName}</span></div>
            {active && progress ? (
              <>
                <div className="wcex-balances"><b>{tr('{0} xu',number.format(progress.coins))}</b><b>{tr('{0} vé',number.format(progress.tickets))}</b></div>
                {goal && <><div className="wcex-score"><b>{tr('{0} điểm',number.format(points))}</b><span>{tr('Đến {0} điểm',number.format(goal.points))}</span></div>
                  <progress max={goal.points} value={Math.min(goal.points, points)} aria-label={tr('Tiến độ sự kiện')}/>
                  <ul className="wcex-list">
                    {grants.map((milestone) => <li key={milestone.points}><span>{tr('{0} điểm',number.format(milestone.points))} · {tr(milestone.name)}</span>{progress.earned.includes(milestone.points) && <b>{tr('Mốc đã nhận')}</b>}</li>)}
                  </ul>
                  <p className="wcex-note">{next ? `${tr('Mốc tiếp theo')}: ${tr('{0} điểm',number.format(next.points))}` : tr('Đã hoàn thành các mốc')}</p></>}
                {dates.length > 0 && <dl className="wcex-dates">{dates.map(([label,value])=><div key={label}><dt>{tr(label ?? '')}</dt><dd>{value}</dd></div>)}</dl>}
              </>
            ) : <div className="wcex-wait">{unavailable()}</div>}
            {progress && progress.ownedRewards.length > 0 && (
              <details className="wcex-odds" open>
                <summary>{tr('Quà đã nhận')}</summary>
                <ul className="wcex-list">
                  {progress.ownedRewards.map((item) => <li key={item.id}><span>{tr(item.name)}</span></li>)}
                </ul>
              </details>
            )}
          </section>

          {milestones.length > 0 && (
            <section className="wc-panel wcex-progress">
              <h2 className="wc-panel-title">{tr('Tiến độ thử thách của bạn')}</h2>
              <ul className="wcex-list">
                {milestones.map((milestone) => (
                  <li key={milestone.id}>
                    <span>{milestone.label}</span>
                    <b>{number.format(milestone.current)}/{number.format(milestone.target)} · {milestone.reward}</b>
                    <progress max={milestone.target} value={milestone.current} aria-label={milestone.label} />
                  </li>
                ))}
              </ul>
            </section>
          )}
          {children}
        </aside>
      </div>
    </section>
  );
}
