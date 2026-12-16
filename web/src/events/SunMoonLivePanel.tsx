import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { useLocale } from '../i18n/LocaleProvider';
import { EventActivityArt, type EventActivityId } from './EventActivityArt';
import { EventSeal } from './EventSeal';
import { SUN_MOON_PUZZLES } from './sunMoonPuzzles';
import { PathIcon, PuzzleMap, PuzzleRun, SkinStage } from './SunMoonPreviewPanel';
import copies from './sunMoonPreviewCopy';
import { liveCopy } from './sunMoonLiveCopy';
import SunMoonReveal, { type RevealDraw } from './SunMoonReveal';
import { type LiveAction, livePuzzleId, playerPlies, type LiveController, type LiveState } from './sunMoonLive';
import type { Banner } from './sunMoonPreview';
import './sun-moon-live.css';

const eventId='sun-moon-launch';
const sections=['puzzles','daily','shop','draw','arena'] as const;
const paths=['sun','moon'] as const;
type Section=(typeof sections)[number];
const activity:Record<Section,EventActivityId>={puzzles:'solo',daily:'daily',shop:'exchange',draw:'draw',arena:'online'};
const mainFrame='event-sun-moon';

export default function SunMoonLivePanel({controller,state}: {controller:LiveController;state:LiveState}) {
  const {locale}=useLocale();
  const v=liveCopy(locale);
  const t=copies[locale];
  const labels={...t,arena:v.rankedTab,draw:v.drawTab};
  const [reveal,setReveal]=useState<{draw:RevealDraw;label:string}|null>(null);
  const [section,show]=useState<Section>('puzzles');
  const [banner,choose]=useState<Banner>('sun');
  const [puzzleNumber,setPuzzle]=useState(1);
  const [solvedLocally,setSolvedLocally]=useState<{id:string;moves:string[]}|null>(null);
  const current=useRef<HTMLElement>(null);
  const n=new Intl.NumberFormat(locale);
  const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Ho_Chi_Minh'});
  const fmtDate=(iso:string|null)=>iso?date.format(new Date(iso))+' ICT':'';
  const pc=new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:2});
  const canWrite=state.signedIn&&!controller.pending&&!controller.intent;
  const earning=state.phase==='earning';
  const spending=earning||state.phase==='spend';
  const phase=v[state.phase==='preview'?'event':state.phase];
  const wallet=state.wallet[banner];
  const dayLabel=<span>{v.earnEnd} <b>{fmtDate(state.earnEnds)}</b></span>;
  const list=SUN_MOON_PUZZLES.filter(entry=>entry.side===banner);
  const puzzle=list.find(entry=>entry.number===puzzleNumber);
  const checkedToday=state.checkins.includes(state.today);
  const won=state.frames.includes(mainFrame)&&state.mainPrize;
  const seasonSolved=SUN_MOON_PUZZLES.filter(p=>state.solved.includes(livePuzzleId(state.version,p.side,p.number))).map(p=>p.id);
  const message=controller.outcome;
  function selectPuzzle(number:number) {
    setPuzzle(number);setSolvedLocally(null);
    if(current.current&&current.current.getBoundingClientRect().top<0) current.current.scrollIntoView({block:'start'});
  }
  async function send(action?:LiveAction) {
    const kind=action?.kind??controller.intent?.action.kind;
    const response=await controller.send(action);
    if(kind!=='draw'||!response?.ok||!response.result?.label||!response.result?.banner)return;
    const reward=response.result;
    const visual:RevealDraw['reward']=reward.kind==='skin'?'fullSkin':reward.kind==='frame'?'avatarFrame':
      reward.kind==='chest'?'commonChest':reward.kind==='marks'?'marks':'keepsake';
    setReveal({draw:{banner:response.result.banner,reward:visual,duplicate:reward.duplicate??false,
      duplicateMarks:reward.duplicate?reward.amount:undefined,marks:reward.amount},label:response.result.label});
  }
  const resultMessage=message && (message.ok
    ? message.result?.label
      ? [v.reward,message.result.label,message.result.duplicate?v.duplicate:null,message.result.amount?message.result.amount+' '+t.marks:null].filter(Boolean).join(' · ')
      : v.confirmed
    : message.code==='retry'?v.previousBalance
    : message.code==='already_claimed'||message.code==='already_solved'?v.received
    : message.code==='limit_reached'?v.eventLimit
    : message.code==='spend'||message.code==='closed'||message.code==='upcoming'?v.earnOnly
    : message.code==='wrong_solution'?v.wrong:v.failed);
  return <section id="nhat-nguyet-live" className="wcsm wcex wcsm-live" aria-label={t.title}
    data-event-style={eventId} data-path={banner} data-section={section} data-phase={state.phase}>
    <div className="wc-panel wcsm-live-status">
      <div className="wcsm-row"><strong>{v.event} · {phase}</strong>{dayLabel}</div>
      <div className="wcsm-row">
        <span>{v.noCash}</span>
        {state.phase==='upcoming'?<span>{v.opens} <b>{fmtDate(state.start)}</b></span>:
          <span>{v.spendEnd} <b>{fmtDate(state.spendEnds)}</b></span>}
      </div>
      {!state.signedIn&&<Link to="/login" className="wc-btn primary">{v.signIn}</Link>}
      {state.phase==='closed'&&<p>{v.starsSpent}</p>}
      {(resultMessage||controller.intent)&&<div className="wcsm-live-message" role="status" aria-live="polite">
        {resultMessage}
        {controller.intent&&!controller.pending&&<button type="button" className="wc-btn" onClick={()=>void send()}>{v.retry}</button>}
      </div>}
    </div>
    <nav className="wcex-tabs wcsm-sections" aria-label={t.title}>
      {sections.map(tab=><button className="wcex-tab" key={tab} type="button" aria-pressed={tab===section} onClick={()=>show(tab)}>
        <EventActivityArt eventId={eventId} activity={activity[tab]}/><span className="wcex-tab-label">{labels[tab]}</span>
      </button>)}
    </nav>
    <div className="wcex-grid">
      <section className="wcex-main wc-panel" ref={current} aria-labelledby="wcsm-live-title">
        <h2 id="wcsm-live-title" className="wc-panel-title wcex-activity-title">
          <span>{labels[section]}</span><EventSeal key={section} eventId={eventId} cue="tab"/>
        </h2>
        {section!=='daily'&&<div className="wcsm-paths wcex-select" role="group" aria-label={t.route}>
          {paths.map(s=><button type="button" key={s} data-side={s} aria-pressed={s===banner}
            onClick={()=>{ if(s!==banner) {choose(s);setPuzzle(1);setSolvedLocally(null);} }}>
            <PathIcon side={s}/>{t[s]}
          </button>)}
        </div>}
        {section==='puzzles'&&puzzle&&<>
          <PuzzleRun key={puzzle.id} puzzle={puzzle} t={{...t,wrong:v.wrong}} onSolve={actions=>{
            const id=livePuzzleId(state.version,banner,puzzle.number);
            if(!earning||state.solved.includes(id))return;
            const moves=playerPlies(actions);
            setSolvedLocally({id,moves});
            if(canWrite)void controller.send({kind:'solve',id,moves});
          }} next={puzzle.number<list.length?()=>selectPuzzle(puzzle.number+1):undefined}/>
          {solvedLocally&&earning&&!state.solved.includes(solvedLocally.id)&&
            <button className="wc-btn" type="button" disabled={!canWrite} onClick={()=>void controller.send({kind:'solve',...solvedLocally})}>{v.sendSolve}</button>}
          {!earning&&<p>{v.earnOnly}</p>}
        </>}
        {section==='daily'&&<>
          <div className="wcsm-row"><span>{t.claimed}</span><strong>{state.checkins.length}/{state.calendar.length}</strong></div>
          <ol className="wcsm-calendar" aria-label={t.daily}>
            {state.calendar.map((r,i)=><li key={r.step} data-claimed={state.checkins.length>i}>
              <strong>{t.milestone} {r.step}</strong>
              <div>{paths.map(s=><span key={s}><PathIcon side={s}/>{t[s]} · {r[s==='sun'?'sun_marks':'moon_marks']} {t.marks}
                {' · '}{r[s==='sun'?'sun_stars':'moon_stars']} {t.stars}</span>)}</div>
            </li>)}
          </ol>
          <button className="wc-btn primary" type="button" disabled={!canWrite||!earning||checkedToday||state.checkins.length>=state.calendar.length}
            onClick={()=>void controller.send({kind:'checkin'})}>{t.claim}</button>
        </>}
        {section==='shop'&&<>
          <div className="wcsm-offers">
            <div><strong>{wallet.marks} {t.marks} · {t[banner]}</strong>
              <button type="button" className="wc-btn" disabled={!canWrite||!spending||wallet.marks<state.cost}
                onClick={()=>void controller.send({kind:'exchange',banner})}>{state.cost} {t.marks} → 1 {t.star}</button></div>
            {state.freeAvailable&&<div><strong>{t.both} · 1 {t.star}</strong>
              <button type="button" className="wc-btn primary" disabled={!canWrite||!earning}
                onClick={()=>void controller.send({kind:'free',banner})}>{t.free}</button></div>}
          </div>
          {state.shop.some(item=>item.banner===banner)&&<h3>{v.shopItems}</h3>}
          <div className="wcsm-offers">
            {state.shop.filter(item=>item.banner===banner).map(item=><div key={item.item}><strong>{item.label} · {item.cost} {t.marks}</strong>
              <button type="button" className="wc-btn" disabled={!canWrite||!spending||wallet.marks<item.cost}
                onClick={()=>void controller.send({kind:'buy',banner,id:item.item})}>{v.buy}</button></div>)}
          </div>
        </>}
        {section==='draw'&&<>
          <div className="wcsm-row"><h3>{t[banner]}</h3><strong>{wallet.stars} {t.stars}</strong></div>
          <SkinStage banner={banner}/>
          <div className="wcsm-row"><span>{t.pull}: <b>{wallet.misses+1}/{state.hardPull}</b></span><span>{t.draws}: <b>{wallet.pulls}</b></span></div>
          <progress max={state.hardPull} value={wallet.misses+1} aria-label={t.pull}/>
          <button type="button" className="wc-btn primary" disabled={!canWrite||!spending||wallet.stars===0}
            onClick={()=>void send({kind:'draw',banner})}>{v.drawAction}</button>
          <h3>{v.inventory}</h3>
          <div className="wcsm-offers">
            {state.inventory.filter(item=>item.banner===banner).map(item=><div key={item.item}>
              <strong>{item.label} ×{item.count}</strong>
              {item.kind==='chest'&&<button type="button" className="wc-btn" disabled={!canWrite||!spending}
                onClick={()=>void controller.send({kind:'open',banner,id:item.item})}>{v.open}</button>}
            </div>)}
            {!state.inventory.some(item=>item.banner===banner)&&<p>{v.noItems}</p>}
          </div>
        </>}
        {section==='arena'&&<>
          <p>{v.onlineInfo}</p>
          <div className="wcsm-row"><b>{v.ranked}</b><strong>{state.onlineUsed}/{state.onlineCap}</strong></div>
          <p>{state.onlineMinPlies} {t.moves.toLowerCase()} · +{state.onlineMarks} {t.marks}</p>
          {!state.online.length&&<p>{v.noGames}</p>}
          <div className="wcsm-offers">
            {state.online.map(game=><div key={game.id}><strong>{v.game} · {fmtDate(game.finished_at)}</strong>
              <button type="button" className="wc-btn" disabled={!canWrite||!earning||state.onlineUsed>=state.onlineCap}
                onClick={()=>void controller.send({kind:'online',banner,id:game.id})}>{v.claimGame}</button></div>)}
          </div>
          <Link to="/menu" className="wc-btn">{v.playRanked}</Link>
        </>}
      </section>
      <aside className="wcex-side">
        <section className="wc-panel wcex-progress">
          <h2 className="wc-panel-title">{v.accountWallet}</h2>
          <div className="wcsm-wallet">
            {paths.map(s=><div key={s} data-balance={s} aria-current={s===banner}>
               <strong><PathIcon side={s}/>{t[s]}</strong><span>{n.format(state.wallet[s].marks)} {t.marks} · {n.format(state.wallet[s].stars)} {t.stars}</span>
            </div>)}
          </div>
          <div className="wcsm-live-milestone">
            <div className="wcsm-row"><strong>{v.activity}</strong><span>{Math.min(state.activity,state.goal)}/{state.goal}</span></div>
            <progress value={Math.min(state.activity,state.goal)} max={state.goal} aria-label={v.activity}/>
            <p>{won?v.earned:v.guarantee}</p>
            <small>{v.earnNote}</small>
          </div>
        </section>
        <section className="wc-panel wcex-info">
          {section==='puzzles'?<PuzzleMap list={list} selected={puzzleNumber} solved={seasonSolved} onSelect={selectPuzzle} t={t}/>:
           section==='draw'?<>
            <h2 className="wc-panel-title">{t.odds}</h2>
            <dl className="wcsm-odds">
              {wallet.odds.map(item=><div key={item.item}><dt>{item.label}{item.duplicate_marks>0&&<small> · {v.duplicate}: +{item.duplicate_marks} {t.marks}</small>}</dt><dd>{pc.format(item.weight_bp/10_000)}</dd></div>)}
            </dl>
            <p>{v.drawOdds.replace('{hard}',n.format(state.hardPull))}</p>
            {state.chestOdds.length>0&&<details>
              <summary>{t.odds} · {v.open}</summary>
              <dl className="wcsm-odds">{state.chestOdds.map(row=><div key={row.chest+':'+row.label}><dt>{row.title}: {row.label}</dt><dd>{pc.format(row.bp/10_000)}</dd></div>)}</dl>
            </details>}
           </>:<>
            <h2 className="wc-panel-title">{v.activity}</h2>
            <p>{v.earnNote}</p>
           </>}
        </section>
      </aside>
    </div>
    {reveal&&<SunMoonReveal draw={reveal.draw} label={reveal.label}
      t={{...t,draw:v.drawTab,preview:v.event,duplicate:v.duplicate}} onDismiss={()=>setReveal(null)}/>}
  </section>;
}
