/** Weather forecast overlay, reconstructed from approved GIF V2. No game/clock logic.
 * The caller hands this module only already-public square codes, and the actual
 * presentation stage (1/2/3) or the published Rift growth countdown (2/1).
 * Positive stage reflects an existing forecast; never feed an active tile here. */
export const TILE = 40;
const MODES = Object.freeze({
  wormhole: ['#301c52','#a079ef','#e6d1ff'],
  rift: ['#32234d','#9c81d3','#d9ecff'],
  shadow: ['#210f38','#9b7acf','#e6d4ff'],
  'acid-rain': ['#354322','#8fa763','#e4f8a9'],
  corrosion: ['#253c34','#64a586','#d2edbe'],
  vaccine: ['#133e3a','#68c6b2','#d0fff1']
});
const parse = (s) => s.slice(1).match(/../g).map(x => parseInt(x,16));
const colors = Object.fromEntries(Object.entries(MODES).map(([k,c])=>[k,c.map(parse)]));
export const SKILLS = Object.freeze(Object.keys(MODES));
const rankFile = /^[a-h][1-8]$/;
const clamp = a => Math.max(0,Math.min(1,a));
const rotate = (u,v,q) => q === 0 ? [u,v] : q === 1 ? [39-v,u] : q === 2 ? [39-u,39-v] : [v,39-u];
const newLayer = () => new Uint8ClampedArray(TILE*TILE*4);
function px(layer, x,y, c,a) {
  if(x<0 || x>=TILE || y<0 || y>=TILE) return;
  const i=(y*TILE+x)*4;
  layer.set([...c,Math.round(clamp(a)*255)],i);
}
function path(layer, corners, color, alpha, q=0) {
  for(let i=0;i+1<corners.length;i++) {
    let [x,y]=corners[i]; const [u,v]=corners[i+1],dx=Math.abs(u-x), dy=-Math.abs(v-y);
    let error=dx+dy;
    for(;;) {
      px(layer,...rotate(x,y,q),color,alpha);
      if(x===u && y===v) break;
      const step=2*error;
      if(step>=dy){error+=dy;x+=x<u?1:-1;}
      if(step<=dx){error+=dx;y+=y<v?1:-1;}
    }
  }
}
const drawPoint = (a,x,y,r,c,opacity,q) => {
  for(let dy=-r;dy<=r;dy++) for(let dx=-r;dx<=r;dx++) if(Math.abs(dx)+Math.abs(dy)<=r)
    px(a,...rotate(x+dx,y+dy,q),c,opacity);
};
const corner = Object.freeze({
  wormhole: [[0,9],[0,4],[1,2],[4,0],[11,0]],
  rift: [[1,10],[0,8],[1,6],[0,4],[3,1],[7,0],[11,1]],
  shadow: [[0,7],[1,5],[0,4],[2,2],[5,2],[7,0],[11,1]],
  'acid-rain': [[0,10],[1,6],[0,4],[4,1],[9,1],[11,0]],
  corrosion: [[0,10],[1,7],[0,6],[1,3],[4,1],[6,2],[8,0],[11,1]],
  vaccine: [[0,10],[0,5],[1,3],[3,1],[5,0],[11,0]]
});
const mid = Object.freeze({
  wormhole: [[15,1],[17,1],[20,2],[22,1],[24,1]],
  rift: [[11,1],[13,1],[15,0],[17,2],[19,4],[21,2],[23,0],[26,1],[28,1]],
  shadow: [[13,0],[15,0],[17,2],[19,6],[21,3],[23,1],[26,0]],
  'acid-rain': [[12,1],[15,1],[17,3],[19,3],[20,1],[23,0],[26,1]],
  corrosion: [[11,2],[13,1],[15,2],[17,1],[19,3],[22,2],[24,0],[27,1]],
  vaccine: [[11,0],[17,0],[22,0],[28,0]]
});
function standard(skill,stage,frame,reduced) {
  const edge=newLayer(), detail=newLayer(), [dark,ink,high]=colors[skill];
  const pulse=reduced ? .86 : .85+.13*Math.sin(frame*Math.PI*2/38);
  for(let q=0;q<4;q++) {
    const k=corner[skill], flip=k.map(([x,y])=>[39-y,x]);
    if(stage===1) {
      const len=skill==='shadow'?3:5, sparse=skill==='rift' || skill==='corrosion';
      const mark=sparse ? [[1,4],[1,3],[3,1],[5,1]] : [[0,3],[0,1],[2,0],[2+len,0]];
      path(edge,mark,ink,(sparse?.58:.65)*pulse,q);
      if(sparse) {
        path(detail,[[2,4],[3,3]],high,skill==='shadow'?.39:.48,q);
        px(detail,...rotate(5,2,q),high,.43);
      } else {
        path(detail,[[3,2],[6,2]],high,.52,q);
        path(detail,[[2,2],[2,5]],ink,.52,q);
      }
      continue;
    }
    for(const p of [k,flip]) {
      path(edge,p.map(([x,y])=>[x,y+2>39?39:y+2]),dark,stage===3?.87:.66,q);
      path(edge,p,ink,(stage===3?1:.91)*pulse,q);
    }
    if(stage===2) {
      px(detail,...rotate(5,1,q),high,.72);
      path(edge,[[10,0],[13,0],[15,1]],ink,.82*pulse,q);
      path(edge,[[24,1],[26,0],[29,0]],ink,.82*pulse,q);
      if(skill==='shadow') {
        path(edge,[[14,1],[17,1],[19,5]],dark,.76,q);
        px(detail,...rotate(18,3,q),high,.54);
      }
      if(skill==='corrosion')px(detail,...rotate(7,4,q),high,.74);
      if(skill==='vaccine') { px(detail,...rotate(18,1,q),high,.92);px(detail,...rotate(22,1,q),high,.83); }
      if(skill==='wormhole')path(detail,[[8,1],[12,1]],high,.77,q);
      if(skill==='rift')path(detail,[[6,1],[8,0],[11,0]],high,.59,q);
      if(skill==='acid-rain')path(detail,[[6,1],[9,1],[11,3]],high,.72,q);
      continue;
    }
    if(skill==='vaccine') {
      // Separate mint brackets and inlaid top ticks, unlike the living/toxic motifs.
      for(const [a,b] of [[12,16],[18,21],[24,28]])path(edge,[[a,0],[b,0]],high,.89*pulse,q);
      for(const p of [k,flip])path(edge,p.map(([x,y])=>[x+1<40?x+1:x,y]),ink,.49,q);
      px(detail,...rotate(19,3,q),high,.88);
    } else {
      path(edge,mid[skill].map(([x,y])=>[x,y+2]),dark,.80,q);
      path(edge,mid[skill],ink,.93*pulse,q);
      if(skill==='wormhole')drawPoint(detail,20,2,2,high,pulse,q);
      if(skill==='rift') {
        px(detail,...rotate(19,4,q),high,pulse);
        path(detail,[[7,0],[10,0]],high,.74,q);
      }
      if(skill==='shadow')path(detail,[[16,0],[19,6],[21,3],[23,1]],high,pulse,q);
      if(skill==='acid-rain') {
        path(detail,[[7,1],[10,1],[11,3]],high,.91,q);
        px(detail,...rotate(15,4,q),high,.74*pulse);
        px(detail,...rotate(23,1,q),high,.94*pulse);
      }
      if(skill==='corrosion') {
        for(const [x,y] of [[5,1],[11,4],[17,2],[26,1],[34,2]])px(detail,...rotate(x,y,q),high,.90*pulse);
      }
    }
  }
  return Object.freeze({edge,detail});
}
function grow(beats,frame,reduced) {
  const {edge,detail}=standard('rift',beats===2?2:3,frame,reduced);
  const [ink,pale]=colors.rift.slice(1), shadow=parse('#171127');
  const body=beats===2?[[22,11],[20,16],[25,21],[23,24],[27,31]]:[[23,8],[20,13],[21,17],[26,21],[23,25],[27,29],[28,34]];
  path(detail,body.map(([x,y])=>[x+1,y]),shadow,.76);
  path(detail,body,ink,.85);
  for(const [x,y] of body.filter((_,i)=>i%2===0))px(detail,x,y,pale,.82);
  // Tiny ! is kept to one side of the diagonal hairline, not a unit/status badge.
  path(detail,[[11,18],[11,24]],shadow,.94);
  path(detail,[[12,17],[12,24]],shadow,.99);
  path(detail,[[13,18],[13,23]],pale,.99);
  path(detail,[[13,26],[13,27]],pale,.99);
  px(detail,12,27,shadow,1);
  return Object.freeze({edge,detail});
}
/**
 * Render one public forecast cell. Unlike forecast stage, queued growth can
 * display only the explicit 2→1 countdown; it must never reset from the VFX.
 */
export function weatherWarningTile(skill,{stage,mode='forecast',beatsRemaining,frame=0,reducedMotion=false}={}) {
  if (!Object.hasOwn(MODES,skill) || !Number.isFinite(frame)) return null;
  if (mode==='rift-growth') return skill==='rift' && (beatsRemaining===1 || beatsRemaining===2)
    ? grow(beatsRemaining,frame,reducedMotion) : null;
  return mode==='forecast' && [1,2,3].includes(stage) ? standard(skill,stage,frame,reducedMotion) : null;
}
/** Outputs one 40x40 transparent layer pair per unique *published* square.
 * No game object, RNG, forecast generation, or hit animation is consulted.
 * Refreshing changes position only when accepted source data does; rendering
 * is a pure function and never synthesizes a next phase.
 */
export function publicWeatherWarningTiles(cues,{frame=0,reducedMotion=false,orientation='white'}={}) {
  const result = [];
  for(const cue of cues ?? []) {
    if(!cue || !Array.isArray(cue.squares)) continue;
    const {skill,stage,mode,beatsRemaining}=cue;
    const warning=weatherWarningTile(skill,{stage,mode,beatsRemaining,frame,reducedMotion});
    if (!warning) continue;
    for(const square of new Set(cue.squares.filter(s=>typeof s==='string' && rankFile.test(s)))) {
      let col=square.charCodeAt(0)-97,row=8-Number(square[1]);
      if(orientation==='black'){col=7-col;row=7-row;}
      result.push({skill,square,col,row,mode:mode??'forecast',...warning});
    }
  }
  return result;
}
