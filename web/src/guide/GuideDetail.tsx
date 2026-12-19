import { createContext, useContext, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useLocale } from '../i18n/LocaleProvider';
import { pieceSrc } from '../ui/game-data';
import type { AbilityGuideItem, CardGuideItem, WeatherKindGuide } from './content';
import './guide-detail.css';

type Media = { kind:'image'|'gif'; src:string; alt:string; poster?:string };
export type Entry = { key:string; title:string; family:'ability'|'weather'|'card'|'info'; tags?:string[]; art?:string; symbol?:string; text:string; detail?:string; media?:Media };
export const abilityEntry = (a:AbilityGuideItem):Entry => ({key:'ability:'+a.code, title:a.name, family:'ability', art:a.icon, text:a.summary, detail:a.details, tags:[a.groupLabel,a.mark]});
export const cardEntry = (c:CardGuideItem, cost:string):Entry => ({key:'card:'+c.code,title:c.name,family:'card',art:c.art || '/art/icons/cards/'+c.code+'.png',symbol:c.glyph,text:c.text,detail:c.note,tags:[cost,c.group]});
export const weatherEntry = (w:WeatherKindGuide, s:WeatherKindGuide['skills'][number], duration:string, tiles:string):Entry => ({key:'weather:'+s.code,title:s.name,family:'weather',art:s.icon,text:s.effect,tags:[w.name,duration+' '+s.duration,tiles+' '+s.squares]});
export const infoEntry = (id:string,title:string,text:string,symbol?:string):Entry => ({key:'info:'+id,title,text,family:'info',symbol});

const ui = {
 vi:['Cẩm nang','Kỹ năng','Thời tiết','Thẻ bài','Ký hiệu','Minh họa','Tác dụng','Chi tiết','Đóng','Xem chi tiết','Sơ đồ','Biểu tượng','Phát GIF','Dừng GIF','Xe a1 → d1 · Tốt b1 giữ nguyên'],
 en:['Field guide','Ability','Weather','Card','Reference','Illustration','Effect','Details','Close','View details','Diagram','Icon','Play GIF','Stop GIF','Rook a1 → d1 · Pawn stays on b1'],
 de:['Handbuch','Fähigkeit','Wetter','Karte','Legende','Abbildung','Wirkung','Details','Schließen','Details ansehen','Diagramm','Symbol','GIF abspielen','GIF stoppen','Turm a1 → d1 · Bauer bleibt auf b1'],
 zh:['指南','技能','天气','卡牌','图例','示意图','效果','详情','关闭','查看详情','图解','图标','播放 GIF','停止 GIF','车 a1 → d1 · 兵留在 b1'],
 tw:['指南','技能','天氣','卡牌','圖例','示意圖','效果','詳情','關閉','查看詳情','圖解','圖示','播放 GIF','停止 GIF','車 a1 → d1 · 兵留在 b1'],
};
function labelsForLocale(locale:string):keyof typeof ui {
  return locale==='vi'?'vi':locale==='de'?'de':locale==='zh-CN'?'zh':locale==='zh-TW'?'tw':'en';
}
function useLabels(){return ui[labelsForLocale(useLocale().locale)];}
const mediaUi = {
  vi:{ poster:'Ảnh tĩnh', retry:'Thử lại GIF', unavailable:'Không tải được GIF.' },
  en:{ poster:'Still image', retry:'Retry GIF', unavailable:'The GIF could not be loaded.' },
  de:{ poster:'Standbild', retry:'GIF erneut laden', unavailable:'Das GIF konnte nicht geladen werden.' },
  zh:{ poster:'静态图片', retry:'重试 GIF', unavailable:'GIF 无法加载。' },
  tw:{ poster:'靜態圖片', retry:'重試 GIF', unavailable:'無法載入 GIF。' },
};
function retryUrl(src:string, attempt:number) {
  if (!attempt) return src;
  const [base, fragment] = src.split('#', 2);
  return base+(base.includes('?')?'&':'?')+'guideRetry='+attempt+(fragment===undefined?'':'#'+fragment);
}
const Context=createContext<(e:Entry,trigger:HTMLButtonElement)=>void>(()=>{});
export function DetailTrigger({entry,inlineLabel}:{entry:Entry;inlineLabel?:string}){
 const open=useContext(Context), l=useLabels();
 return <button className={inlineLabel?'wcgd-trigger wcgd-trigger-inline':'wcgd-trigger'} type="button" aria-haspopup="dialog" data-guide-entry={entry.key} aria-label={l[9]+': '+entry.title} onClick={e=>open(entry,e.currentTarget)}>{inlineLabel}<span aria-hidden="true">›</span></button>;
}
export function LavaFramePreview({icon}:{icon:string}){
 const {locale}=useLocale();
 if(locale!=='vi')return null;
 const entry:Entry={
   ...infoEntry('lava-frame-v5','Hiệu ứng khung Dung Nham','Viền ngoài của bàn cờ sáng dần rồi dịu xuống khi Đá Lửa xuất hiện. Đây là tín hiệu trên khung, khác với dấu dự báo ở từng ô.','◆'),
   art:icon,
   media:{kind:'gif',src:'/art/guide/lava-frame-v5.gif',poster:'/art/guide/lava-frame-v5-poster.png',alt:'Khung Dung Nham sáng lên, giữ sáng một nhịp rồi dịu trong lúc Đá Lửa rơi vào d5 và e1.'},
 };
 return <DetailTrigger entry={entry} inlineLabel="Hiệu ứng khung Dung Nham"/>;
}

function JumpDiagram({caption}:{caption:string}){return <figure className="wcgd-jump" aria-label={caption}>
 <div className="wcgd-rank"><div className="wcgd-route" aria-hidden="true"><svg viewBox="0 0 400 62" preserveAspectRatio="none"><path d="M49 58 C75 0 294 0 346 51 M326 47 L347 53 L346 34"/></svg></div>
 {['a','b','c','d'].map((f,i)=><div key={f} className={'wcgd-sq s'+i}>{i===0 || i===1?<img src={pieceSrc(i===0?'wr':'wp')} alt="" />: i===3?<i/>:null}<small>{f}1</small></div>)}</div>
 <figcaption>{caption}</figcaption></figure>}

function DetailDialog({entry,onClose}:{entry:Entry;onClose:()=>void}){
 const {locale}=useLocale();
 if(locale==='vi' && entry.key==='ability:jump') entry={...entry, media:{kind:'gif',src:'/art/guide/jump-v1.gif',poster:'/art/guide/jump-v1-poster.png',alt:'Xe trắng nhảy từ a1 qua Tốt trắng b1, đến d1. Tốt vẫn ở b1.'}};
 if(locale==='vi' && entry.key==='weather:wall') entry={...entry,media:{kind:'gif',src:'/art/guide/ice-wall-v1.gif',poster:'/art/guide/ice-wall-v1-poster.png',alt:'Cảnh báo tăng qua ba mức. Tường Băng dựng trên ô Tượng C4; sau tám nước chung, Tượng có thể đi lại.'}};
 if(locale==='vi' && entry.key==='card:revive') entry={...entry,media:{kind:'gif',src:'/art/guide/revive-v1.gif',poster:'/art/guide/revive-v1-poster.png',alt:'Sau khi Hậu bị ăn, dấu lông vũ bám vào Xe đen. Bắt lại đúng Xe, chọn e3 để Hậu hồi sinh; hào quang theo Hậu khi đi e2.'}};
 if(locale==='vi' && entry.key==='card:cleanse') entry={...entry,media:{kind:'gif',src:'/art/guide/cleanse-v1.gif',poster:'/art/guide/cleanse-v1-poster.png',alt:'Mã trắng c3 hết Choáng và Cháy, vẫn giữ Tăng cường. Hai dải sáng xoắn quanh thân quân; Trắng vẫn được đi.'}};
 if(locale==='vi' && entry.key==='card:weaken') entry={...entry,media:{kind:'gif',src:'/art/guide/weaken-v1.gif',poster:'/art/guide/weaken-v1-poster.png',alt:'Mã đen còn Choáng 2, Tượng còn Tăng cường 1, Xe hết Tăng cường. Dấu tím chỉ ở quân còn hiệu ứng đã thay đổi.'}};
 if(locale==='vi' && entry.key==='card:breakTile') entry={...entry,media:{kind:'gif',src:'/art/guide/break-tile-v1.gif',poster:'/art/guide/break-tile-v1-poster.png',alt:'Hai ví dụ riêng: dùng Phá Ô ở d4 để gỡ Tường Băng hoặc Thảm Lửa. Ô d5 cùng nhóm vẫn còn hiệu ứng. Thẻ tính nước.'}};
 if(locale==='vi' && entry.key==='card:shorten') entry={...entry,media:{kind:'gif',src:'/art/guide/shorten-v1.gif',poster:'/art/guide/shorten-v1-poster.png',alt:'Hai ví dụ riêng: giảm thời gian Thảm Lửa từ 6 còn 2, hoặc hết hạn Tường Băng còn 3 nước trên cả d4 và d5. Ô g4 độc lập giữ nguyên.'}};
 if(locale==='vi' && entry.key==='card:stun') entry={...entry,media:{kind:'gif',src:'/art/guide/stun-v1.gif',poster:'/art/guide/stun-v1-poster.png',alt:'Trắng đánh Choáng vào Mã đen f5. Hết hai lượt của Đen, Mã đi từ f5 tới h6.'}};
 if(locale==='vi' && entry.key==='card:cool') entry={...entry,media:{kind:'gif',src:'/art/guide/cool-v1.gif',poster:'/art/guide/cool-v1-poster.png',alt:'Hai ví dụ riêng của Hạ Nhiệt trên Mã e5: Cháy 3 còn 1, hoặc khi chưa cháy thì nhận Băng Lạnh 3 lượt.'}};
 if(locale==='vi' && entry.key==='card:shiftTile') entry={...entry,media:{kind:'gif',src:'/art/guide/shift-tile-v1.gif',poster:'/art/guide/shift-tile-v1-poster.png',alt:'Dùng thẻ Dời Ô để dời Tường Băng từ c4 sang e5. Mã trắng trên e5 vẫn đứng nguyên.'}};
 if(locale==='vi' && entry.key==='card:reinforce') entry={...entry,media:{kind:'gif',src:'/art/guide/reinforce-v1.gif',poster:'/art/guide/reinforce-v1-poster.png',alt:'Hậu thật ở d3 chờ 5 lượt trong ván Local/Bot mới. Bóng giả đi d4; ăn bóng không làm Hậu mất, còn ăn đúng d3 kết thúc pha chờ.'}};
 if(locale==='vi' && entry.key==='card:expose') entry={...entry,media:{kind:'gif',src:'/art/guide/expose-v1.gif',poster:'/art/guide/expose-v1-poster.png',alt:'Hai ví dụ riêng: lật quân thật ở f6 để thấy Hậu đang chờ 4 lượt, hoặc xóa bóng giả ở f5 mà không lộ quân thật.'}};
 if(locale==='vi' && entry.key==='card:fog') entry={...entry,media:{kind:'gif',src:'/art/guide/fog-v1.gif',poster:'/art/guide/fog-v1-poster.png',alt:'Khi sương dâng, hai phe thấy khác nhau: đối thủ không thấy quân đen ở f5. Mã trắng vẫn có thể đi từ f3 vào e5.'}};
 if(locale==='vi' && entry.key==='weather:chill') entry={...entry,media:{kind:'gif',src:'/art/guide/chill-v1.gif',poster:'/art/guide/chill-v1-poster.png',alt:'Băng bám dưới chân nhưng không khóa quân. Xe trắng ở d4 chỉ đi tối đa hai ô; sau khi rời nền lạnh, Xe lại đi được ba ô.'}};
 if(locale==='vi' && entry.key==='weather:carpet') entry={...entry,media:{kind:'gif',src:'/art/guide/fire-carpet-v1.gif',poster:'/art/guide/fire-carpet-v1-poster.png',alt:'Xe trắng rời thảm từ c4 đến c2 rồi giảm một tầng Cháy; Mã ở lại d4, đạt năm tầng và bị thiêu rụi.'}};
 if(locale==='vi' && entry.key==='weather:rock') entry={...entry,media:{kind:'gif',src:'/art/guide/rock-v1.gif',poster:'/art/guide/rock-v1-poster.png',alt:'Đá rơi ở d3 và f3. Mã trắng ở d3 nhận hai lượt Choáng và hai tầng Cháy; Xe đã rời f3 xuống f2 nên không bị trúng.'}};
 if(locale==='vi' && entry.key==='weather:collapse') entry={...entry,media:{kind:'gif',src:'/art/guide/collapse-v1.gif',poster:'/art/guide/collapse-v1-poster.png',alt:'Hố mở ở d5 làm Mã không có Khiên rơi xuống. Ở ví dụ khác, Tượng rơi nếu dừng trên d5 nhưng qua an toàn nếu đi tiếp tới e6.'}};
 if(locale==='vi' && entry.key==='ability:boom') entry={...entry,media:{kind:'gif',src:'/art/guide/pawn-boom-v1.gif',poster:'/art/guide/pawn-boom-v1-poster.png',alt:'Khi Hậu ăn Tốt mang Pawn Boom ở d5, vụ nổ loại quân ở c4 và e4, còn Hậu trên d5 vẫn sống.'}};
 if(locale==='vi' && entry.key==='ability:break') entry={...entry,media:{kind:'gif',src:'/art/guide/break-v1.gif',poster:'/art/guide/break-v1-poster.png',alt:'Mã trắng ăn quân thường tại d5 mà không mất Break. Sau đó Mã ăn Tượng tại f6, xuyên Khiên và tiêu hao Break.'}};
 if(locale==='vi' && entry.key==='ability:fear') entry={...entry,media:{kind:'gif',src:'/art/guide/fear-sacrifice-v1.gif',poster:'/art/guide/fear-sacrifice-v1-poster.png',alt:'Xe trắng ăn Tốt ở d5; Fear tác động lên Xe, Tốt c4 và Mã e5. Khi tới lượt Trắng, Tốt chưa thể đi và Mã bước chéo tiến sang f6.'}};
 if(locale==='vi' && entry.key==='ability:zombie') entry={...entry,media:{kind:'gif',src:'/art/guide/zombie-v1.gif',poster:'/art/guide/zombie-v1-poster.png',alt:'Tốt đen bị ăn ở d5, hiện lại ở ô trống d4. Sau một lượt của Đen, Zombie có thể ăn ngang sang c4.'}};
 if(locale==='vi' && entry.key==='ability:shield') entry={...entry,media:{kind:'gif',src:'/art/guide/shield-v1.gif',poster:'/art/guide/shield-v1-poster.png',alt:'Mã trắng c3 thử ăn Mã đen d5. Shield chặn lần đầu, cả hai đứng nguyên. Sau khi Đen đi quân khác, Mã trắng ăn được ở lần sau.'}};
 if(locale==='vi' && entry.key==='ability:bash') entry={...entry,media:{kind:'gif',src:'/art/guide/bash-push-v1.gif',poster:'/art/guide/bash-push-v1-poster.png',alt:'Tốt trắng d4 bước lên d5, đẩy Mã đen sang d6 mà không ăn quân. Nếu d6 có quân đứng, cú đẩy không thực hiện được.'}};
 if(locale==='vi' && entry.key==='ability:quick') entry={...entry,media:{kind:'gif',src:'/art/guide/quick-feet-v1.gif',poster:'/art/guide/quick-feet-v1-poster.png',alt:'Tượng trắng dùng Quick Feet để ăn thẳng từ c1 đến c2 một lần, sau đó vẫn đi chéo bình thường từ c2 đến d3.'}};
 if(locale==='vi' && entry.key==='ability:confident') entry={...entry,media:{kind:'gif',src:'/art/guide/pushing-confident-v1.gif',poster:'/art/guide/pushing-confident-v1-poster.png',alt:'Mã trắng c3 ăn Tốt đen d5, giúp Tốt đồng minh c4 tăng tầm. Tốt dùng buff để ăn chéo hai ô sang a6 qua b5 trống.'}};
 if(locale==='vi' && entry.key==='ability:castle') entry={...entry,media:{kind:'gif',src:'/art/guide/force-castle-v1.gif',poster:'/art/guide/force-castle-v1-poster.png',alt:'Vua trắng qua f1 đang bị khống chế để đến g1 an toàn. Xe từ h1 về f1, rồi dùng nước thêm để đi tới f3 mà không ăn quân hay chiếu.'}};
 if(locale==='vi' && entry.key==='ability:struggle') entry={...entry,media:{kind:'gif',src:'/art/guide/struggle-round-v1.gif',poster:'/art/guide/struggle-round-v1-poster.png',alt:'Vua đen bị chiếu hết: nếu Mã d5 an toàn, Mã lên làm Vua mới và ván cờ tiếp tục. Nếu Mã cũng bị tấn công, Trắng thắng.'}};
 if(locale==='vi' && entry.key==='weather:quake') entry={...entry,media:{kind:'gif',src:'/art/guide/quake-v1.gif',poster:'/art/guide/quake-v1-poster.png',alt:'Rìa ô báo trước ở c4 và h7 rồi mặt đất nứt, rung nhẹ giữa lượt. Ví dụ riêng: sau khi khe nứt khép lại, Xe đi một ô từ d4 đến d5.'}};
 const l=useLabels(), id=useId(), d=useRef<HTMLDialogElement>(null);
 const labels=mediaUi[labelsForLocale(locale)];
 const [play,setPlay]=useState(false);
 const [posterFailed,setPosterFailed]=useState(false);
 const [gifFailed,setGifFailed]=useState(false);
 const [imageFailed,setImageFailed]=useState(false);
 const [artFailed,setArtFailed]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const gif=entry.media?.kind==='gif'?entry.media:undefined;
 const poster=gif?.poster&&!posterFailed?gif.poster:undefined;
 const image=entry.media?.kind==='image'&&!imageFailed?entry.media:undefined;
 const kind=play?'GIF':poster||image?labels.poster:entry.key==='ability:jump'?l[10]:l[11];
 const fallback=entry.key==='ability:jump'?<JumpDiagram caption={l[14]}/>:(
   <div className="wcgd-plate"><div className="wcgd-seal">{entry.art&&!artFailed?
     <img src={entry.art} alt="" onError={()=>setArtFailed(true)}/>:<span>{entry.symbol||'◇'}</span>}
   </div></div>
 );
 function toggleGif() {
   if (play) { setPlay(false); return; }
   if (gifFailed) { setAttempt(n=>n+1); setGifFailed(false); }
   setPlay(true);
 }
 useLayoutEffect(()=>{const el=d.current!;el.showModal(); const old=document.body.style.overflow;document.body.style.overflow='hidden';return()=>{el.close();document.body.style.overflow=old;};},[]);
 const [aspect,setAspect]=useState(false);
 return <dialog ref={d} className="wcgd-dialog" aria-labelledby={id} onCancel={e=>{e.preventDefault();onClose()}} onPointerDown={e=>{setAspect(e.target===d.current)}} onClick={e=>{if(aspect && e.target===d.current)onClose()}} onKeyDown={e=>{
 if(e.key!=='Tab')return;const items=Array.from(d.current!.querySelectorAll<HTMLButtonElement>('button:not([disabled])'));
 if(e.shiftKey && document.activeElement===items[0]){e.preventDefault();items.at(-1)?.focus()}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0]?.focus()}
 }}>
 <div className="wcgd-shell"><header><div className="wcgd-eyebrow"><i/>{l[0]} <b>/</b> {l[{ability:1,weather:2,card:3,info:4}[entry.family]]}</div>
 <h2 id={id}>{entry.title}</h2><button type="button" className="wcgd-x" aria-label={l[8]} onClick={onClose} autoFocus>×</button></header>
 <div className="wcgd-scroll"><div className="wcgd-media">
 <div className="wcgd-media-head"><span>{l[5]}</span><b>{kind}</b></div>
 {gif?<div className="wcgd-media-asset">
   {play?<img key={'gif:'+attempt} src={retryUrl(gif.src,attempt)} alt={gif.alt} onError={()=>{setGifFailed(true);setPlay(false);}}/>:
    poster?<img key="poster" src={poster} alt={gif.alt} onError={()=>setPosterFailed(true)}/>:fallback}
   <button type="button" onClick={toggleGif}>{play?l[13]:gifFailed?labels.retry:l[12]}</button>
   {gifFailed&&<span className="wcgd-media-status" role="status">{labels.unavailable}</span>}
 </div>:image?<div className="wcgd-media-asset"><img src={image.src} alt={image.alt} onError={()=>setImageFailed(true)}/></div>:fallback}
 </div><div className="wcgd-copy"><div className="wcgd-eyebrow"><i/>{l[entry.family==='info'?7:6]}</div><p>{entry.text}</p>
 {entry.detail&&<div className="wcgd-note">{entry.detail}</div>}{entry.tags?.length?<div className="wcgd-tags">{entry.tags.map(tag=><span key={tag}>{tag}</span>)}</div>:null}</div></div>
 </div></dialog>
}
export function GuideDetailProvider({children}:{children:ReactNode}){
 const [entry,setEntry]=useState<Entry|null>(null);const trigger=useRef<HTMLButtonElement|null>(null);
 return <Context.Provider value={(e,el)=>{trigger.current=el;setEntry(e)}}>{children}{entry&&<DetailDialog key={entry.key} entry={entry} onClose={()=>{setEntry(null);requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));}}/>}</Context.Provider>
}
