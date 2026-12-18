/**
 * Hai lớp canvas VFX của AI 2 phủ lên 8x8 ô của bàn pixel: `under` dưới quân, `over` trên quân.
 * Hiệu ứng lặp (tile thời tiết, dấu trạng thái, cảnh báo ô) chạy theo thế cờ; hiệu ứng một lần chỉ chạy
 * cho hành động mới nhất (không chạy khi tải lại trang hay Đi lại).
 */
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { APPROVED_CARD_SHOTS, warmApprovedCard, warmApprovedCards } from '../vfx/approvedCards';
import { supportPose } from '../vfx/approvedCardsSupport';
import type { CardLoop, CardShot } from './cardPresentation';
import { isReducedMotion } from './cardMotion';
import type { Color, WeirdState } from 'shared';
import { soundManager } from '../audio/soundManager';
import type { WeirdSfxName } from '../audio/themes';
import type { PieceCode } from '../ui/game-data';
import { type Board, playEffect, prepareEffect, startAmbient, startWarning } from '../vfx';
import { type Loop, loopsOf, type Shot, warningsOf } from './vfxPlan';
import { shotTiming } from './weirdSfx';

export type VfxShots = { id: number; shots: readonly (Shot|CardShot)[]; sounds?: readonly WeirdSfxName[];
  cardCastAt?: number; fogCast?: boolean; fogEntrance?: boolean; terrainDelay?: readonly string[];
};
const noLoops: readonly CardLoop[]=[];
const cardName=(name:string)=>Object.hasOwn(APPROVED_CARD_SHOTS,name);
// Only real one-shots that can cover a unit's counter. Ambient loops and terrain
// warnings never move a piece's number to the tray.
const COUNTER_OCCLUSION = new Set([
  'ability.shield', 'ability.break', 'ability.confident', 'ability.fear', 'ability.zombie',
  'ability.bash', 'weather.rock', 'card.stun', 'card.expose', 'card.cool.chill',
  'card.cool.quench', 'card.weaken.pin', 'card.weaken.drain', 'card.reinforce',
  'card.revive', 'card.revived', 'card.ghostMove', 'card.reinforceLost',
]);

function isCardLoop(loop: Loop|CardLoop): loop is CardLoop { return 'identity' in loop; }
function useCastMotion() {
  const [quiet,setQuiet]=useState(isReducedMotion);
  useEffect(()=>{
    const update=()=>setQuiet(isReducedMotion());
    const m=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
    const observer=new MutationObserver(update);
    observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-motion','data-move-effects']});
    m?.addEventListener('change',update);
    return ()=>{observer.disconnect();m?.removeEventListener('change',update);};
  },[]);
  return quiet;
}
function stunPose(board:HTMLElement,square:string,delay:number,scale:number) {
  const node=board.querySelector<HTMLElement>('[data-sq="'+square+'"] .wcb-piece:not(.ghost) .px');
  if(!node?.animate)return undefined;
  const translate=(x:number,y:number)=>'translate('+(x*scale)+'px,'+(y*scale)+'px)';
  const frames=[
    {transform:'none',offset:0},{transform:'none',offset:.56},{transform:translate(0,3),offset:160/280},
    {transform:translate(2,-1),offset:200/280},{transform:translate(-1,1),offset:240/280},{transform:'none',offset:1},
  ];
  const anim=node.animate(frames.map(frame=>({...frame,easing:'steps(1,end)'})),{duration:280,delay});
  return ()=>anim.cancel();
}

type Box = { size: number; left: number; top: number };

const images = new Map<string, HTMLImageElement>();
/** Ảnh quân đã tải xong (để đọc pixel), hoặc null nếu không tải được. */
function sprite(src: string): Promise<HTMLImageElement | null> {
  let img = images.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    images.set(src, img);
  }
  const ready = img;
  if (ready.complete && ready.naturalWidth > 0) return Promise.resolve(ready);
  return ready.decode().then(() => ready, () => null);
}

export default function WeirdVfx({ state, shots, orientation, pieceSrc, viewer = null, cardLoops = noLoops, playOnMount = false, onCounterOcclusion }: {
  state: WeirdState;
  shots: VfxShots | null;
  orientation: Board['orientation'];
  playOnMount?: boolean;
  cardLoops?: readonly CardLoop[];
  viewer?: Color | null;
  pieceSrc: (code: PieceCode) => string;
  onCounterOcclusion?: (id: number, squares: ReadonlySet<string>) => void;
}) {
  const anchor = useRef<HTMLSpanElement>(null);
  const under = useRef<HTMLCanvasElement>(null);
  const over = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  const quiet=useCastMotion();
  const activeCards=useRef<AbortController|null>(null);
  const poses=useRef<(() => void)[]>([]);
  const [cardDebug,setCardDebug] = useState('');
  const delayedWeather = useRef(new Map<string,number>());
  const [assetEpoch,setAssetEpoch]=useState(0);
  useEffect(()=>{
    if(quiet)return;
    let live=true;
    void warmApprovedCards().then(()=>{if(live)setAssetEpoch(e=>e+1);}).catch(()=>{});
    return ()=>{live=false;};
  },[quiet]);
  useEffect(()=>{
    const cancel=()=>{
      activeCards.current?.abort();
      for(const stop of poses.current.splice(0))stop();
    };
    if(quiet){cancel();setCardDebug('');}
    return cancel;
  },[quiet,orientation,box?.size]);


  // Đo lưới ô (.wcb) cùng khung để canvas phủ đúng 8x8 ô, không phủ viền.
  useLayoutEffect(() => {
    const grid = anchor.current?.parentElement?.querySelector<HTMLElement>('.wcb');
    if (!grid) return;
    const measure = () => {
      const size = grid.clientWidth / 8;
      if (!(size > 0)) return;
      setBox((b) => {
        const next = { size, left: grid.offsetLeft + grid.clientLeft, top: grid.offsetTop + grid.clientTop };
        return b && b.size === next.size && b.left === next.left && b.top === next.top ? b : next;
      });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => observer.disconnect();
  }, []);

  const target = () => (under.current && over.current ? { under: under.current, over: over.current } : null);
  const board = (b: Box): Board => ({ squareSize: b.size, orientation });

  const initialSeen = (shots?.id ?? 0) - Number(playOnMount);
  const seen = useRef(initialSeen);
  const activeAudio = useRef(new Map<() => void, number>());
  const generation = useRef(0);
  const turnStart = useRef<number | undefined>(undefined);
  const ready = box !== null;

  useEffect(() => {
    const sounds = activeAudio.current;
    return () => {
      generation.current++;
      for (const stop of sounds.keys()) stop();
      sounds.clear();
      seen.current = initialSeen;
    };
  }, []);

  useEffect(() => {
    const id = shots?.id ?? 0;
    const t = target();
    if (!box || !t) return;
    const advanced = id > seen.current;
    if (id !== seen.current) {
      activeCards.current?.abort();
      for(const stop of poses.current.splice(0))stop();
      setCardDebug('');
    }
    if (id < seen.current) {
      delayedWeather.current.clear();
      generation.current++;
      for (const stop of activeAudio.current.keys()) stop();
      activeAudio.current.clear();
    }
    seen.current = id;
    if (!advanced || !shots) return;

    const view = board(box);
    for (const shot of shots.shots) {
      if (!shot.sprite) prepareEffect(shot.name, shot.squares, view);
    }
    const startAt = performance.now();
    const currentGeneration = generation.current;
    const cardAbort=new AbortController();
    const occluded = new Map<string, number>();
    const publish = () => {
      if (seen.current === id) onCounterOcclusion?.(id, new Set(occluded.keys()));
    };
    activeCards.current=cardAbort;
    const cardAt=Math.max(startAt,shots.cardCastAt??startAt);
    const names=shots.shots.filter(s=>cardName(s.name)).map(s=>s.name);
    if(!quiet && (names.length||shots.fogCast))setCardDebug([...new Set([...names,...(shots.fogCast?['card.fog']:[])])].join(' '));
    turnStart.current = startAt;
    if(!quiet)shots.terrainDelay?.forEach(s=>delayedWeather.current.set(s,cardAt+960));
    const audioPlayed = new Set<WeirdSfxName>();
    for (const [stop, until] of activeAudio.current) {
      if (until < startAt) activeAudio.current.delete(stop);
    }
    const schedule = (name: WeirdSfxName, delay: number, origin = startAt) => {
      if (audioPlayed.has(name)) return;
      audioPlayed.add(name);
      const delayMs = Math.max(0, origin + delay - performance.now());
      const stop = soundManager.scheduleWeirdSfx(name, delayMs);
      // One-shot clips last at most 2.08 seconds.
      activeAudio.current.set(stop, origin + delay + 2500);
    };
    for (const name of shots.sounds ?? []) schedule(name, 0);
    for (const shot of shots.shots) {
      const approved=cardName(shot.name);
      const timing = shotTiming(shot.name);
      if(approved && quiet)continue;
      const play = (img?: HTMLImageElement | null) => {
        if (generation.current !== currentGeneration || over.current !== t.over || (approved&&cardAbort.signal.aborted)) return;
        if (shot.sprite) prepareEffect(shot.name, shot.squares, view, img ?? undefined);
        const origin = shot.sprite ? performance.now() : startAt;
        if (timing.sound) schedule(timing.sound, timing.audioDelay, origin);
        if(approved){
          const root=anchor.current?.parentElement;
          if(root&&'pose'in shot&&shot.pose) {
            const delay=Math.max(0,cardAt-performance.now());
            const cleanup=shot.name==='card.stun'
              ? stunPose(root,shot.squares[0],delay,box.size/40)
              : supportPose(root,shot.name,shot.squares,delay);
            if(cleanup) poses.current.push(cleanup);
          }
        }
        const visualAt = approved ? Math.max(cardAt, performance.now()) : origin + timing.visualDelay;
        const squares = COUNTER_OCCLUSION.has(shot.name) || shot.name.startsWith('card.cleanse')
          ? [...new Set(shot.squares)] : [];
        let mark = false;
        let timer: number | undefined;
        const startOcclusion = () => {
          if (seen.current !== id) return;
          mark = true;
          for (const square of squares) occluded.set(square, (occluded.get(square) ?? 0) + 1);
          publish();
        };
        if (onCounterOcclusion && !quiet && squares.length) {
          const delay = Math.max(0, visualAt - performance.now());
          if (delay > 0) timer = window.setTimeout(startOcclusion, delay);
          else startOcclusion();
        }
        void playEffect(t, shot.name, shot.squares, view, approved
          ? { startAt: visualAt, signal:cardAbort.signal, ...(img ? { sprite:img } : {}) }
          : { startAt: origin, delayMs: timing.visualDelay, ...(img ? { sprite: img } : {}) }).finally(() => {
            if (timer !== undefined) window.clearTimeout(timer);
            if (!mark || seen.current !== id) return;
            for (const square of squares) {
              const count = (occluded.get(square) ?? 1) - 1;
              if (count) occluded.set(square, count);
              else occluded.delete(square);
            }
            publish();
          });
      };
      const init=()=>{if(shot.sprite)void sprite(pieceSrc(shot.sprite)).then(play);else play();};
      const warm=approved ? warmApprovedCard(shot.name) : undefined;
      if(warm)void Promise.race([warm,new Promise(resolve=>window.setTimeout(resolve,170))]).then(init,init);
      else init();
    }
  }, [shots, ready]);

  // Ambient layers keep their phase when an unrelated turn changes the overlay list.
  const stockLoops=loopsOf(state,viewer);
  const loops: (Loop|CardLoop)[]=[...stockLoops.filter(l=>quiet || !cardLoops.some(c=>
    c.squares[0]===l.squares[0] && ((l.name==='status.stun'&&c.name==='status.card.stun')||(l.name==='status.wait'&&c.name==='card.wait')))),
    ...cardLoops];

  const warnings = warningsOf(state);
  const loopKey = JSON.stringify([loops, warnings]);
  const epochs = useRef(new Map<string, number>());
  useEffect(() => {
    const t = target();
    if (!box || !t) return;
    let live = true;
    const stops: (() => void)[] = [];
    const previous = epochs.current;
    const next = new Map<string, number>();
    const start = (loop: Loop) => {
      const approved=isCardLoop(loop);
      const key=approved ? JSON.stringify([loop.name,loop.identity,loop.epoch]) : JSON.stringify([loop.name,loop.squares]);
      if(approved&&quiet)return;
      const sound = loop.name.startsWith('weather.') ? `weird-${loop.name.slice('weather.'.length)}` : null;
      const fired = turnStart.current !== undefined && shots?.sounds?.some((name) => name === sound);
      const now=performance.now();
      let startAt = (fired ? undefined : previous.get(key)) ?? turnStart.current ?? now;
      if(loop.name.startsWith('weather.')) startAt=Math.max(startAt,delayedWeather.current.get(loop.squares[0])??0);
      if(approved && !previous.has(key) && loop.epoch===shots?.id && turnStart.current!==undefined) {
        const hold=loop.name==='status.card.stun'?1000:loop.name==='status.card.chill'?460:loop.name==='status.card.weaken'?1200:loop.name==='card.halo'?760:0;
        startAt=Math.max(startAt,shots?.cardCastAt??now)+hold;
      }
      next.set(key, startAt);
      if (!loop.sprite) return void stops.push(startAmbient(t, loop.name, loop.squares, board(box), { startAt }));
      void sprite(pieceSrc(loop.sprite)).then((img) => {
        if (live) stops.push(startAmbient(t, loop.name, loop.squares, board(box), { startAt, ...(img ? { sprite: img } : {}) }));
      });
    };
    loops.forEach(start);
    epochs.current = next;
    turnStart.current = undefined;
    warnings.forEach((w) => stops.push(startWarning(t, w.skill, w.squares, w.movesLeft, board(box))));
    return () => {
      live = false;
      stops.forEach((stop) => stop());
    };
  }, [loopKey, box, orientation, pieceSrc, shots?.id, quiet, assetEpoch]);

  const style = box
    ? { left: box.left, top: box.top, width: box.size * 8, height: box.size * 8 }
    : { display: 'none' };
  return (
    <span ref={anchor} className="wcb-vfx" data-card-shots={cardDebug||undefined} aria-hidden>
      {/* key theo cỡ ô: đổi cỡ thì dựng canvas mới (mỗi canvas giữ cỡ ô lúc tạo). */}
      <canvas key={`u${box?.size}`} ref={under} className="wcb-vfx-under" style={style} />
      <canvas key={`o${box?.size}`} ref={over} className="wcb-vfx-over" style={style} />
    </span>
  );
}
