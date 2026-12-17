/** The two pieces commit together; only the viewer's post-action sprites animate. */
export function transposeKeyframes(dx: number, dy: number): Keyframe[] {
  const prior = `translate(${dx}px,${dy}px)`;
  const current = 'translate(0px,0px)';
  const time = (ms:number) => ms/840;
  return [
    {offset:0, transform:prior, opacity:1},
    {offset:time(182), transform:prior, opacity:1, easing:'ease-in'},
    {offset:time(310), transform:prior+' scale(.86)', opacity:0, easing:'steps(1,end)'},
    {offset:time(458), transform:current+' scale(.86)', opacity:0},
    {offset:time(634), transform:current, opacity:1},
    {offset:1, transform:current, opacity:1},
  ];
}
export function transposePose(board:HTMLElement, from:string,to:string,delay:number){
  if(from===to||![from,to].every((sq)=>/^[a-h][1-8]$/.test(sq)))return;
  const [a,b]=[from,to].map(sq=>board.querySelector<HTMLElement>(`[data-sq="${sq}"]`));
  const nodes=[a,b].map(tile=>tile?.querySelector<HTMLElement>('.wcb-piece:not(.ghost)'));
  if(!a||!b||!nodes[0]?.animate||!nodes[1]?.animate)return;
  const A=a.getBoundingClientRect(),B=b.getBoundingClientRect();
  const dx=B.left-A.left,dy=B.top-A.top;
  if(!dx&&!dy)return;
  const animations=nodes.map((node,i)=>node!.animate(transposeKeyframes(i?-dx:dx,i?-dy:dy),{duration:840,delay,fill:'backwards'}));
  return ()=>animations.forEach(animation=>animation.cancel());
}
