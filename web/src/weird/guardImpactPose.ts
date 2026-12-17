type Kind = 'block' | 'recoil' | 'break';

/** Local pixel choreography only. Offsets return to the authoritative square. */
export function guardKeyframes(kind: Kind, dx: number, dy: number, size: number) {
  const distance = Math.hypot(dx, dy);
  if (!(distance > 0) || !(size > 0)) return null;
  const nx = dx / distance, ny = dy / distance;
  const contact = Math.max(0, distance - size * 0.52);
  const signal = kind === 'recoil';
  if (kind === 'break') {
    const duration = 435;
    const at = (ms: number, n: number, squash = 1, easing = 'linear') =>
      frame(ms, duration, nx, ny, n, squash, easing);
    return { duration, frames: [
      at(0, -distance), at(96, -distance * 0.62, 1, 'cubic-bezier(.18,.64,.35,1)'),
      at(220, contact-distance, 1, 'ease-in'), at(270, contact-distance, .9),
      at(318, size*.09, 1.05, 'ease-out'), at(386, -size*.055), at(435, 0),
    ] };
  }
  const duration = signal ? 655 : 505;
  const at = (ms: number, n: number, squash = 1, easing = 'linear') =>
    frame(ms, duration, nx, ny, n, squash, easing);
  return { duration, frames: [
    at(0, 0), at(35, Math.min(size*.10, contact*.15), 1, 'cubic-bezier(.42,0,.65,1)'),
    at(209, contact, 1, 'steps(1,end)'), at(244, contact, .88, 'steps(1,end)'),
    at(273, contact - size*.06, .93, 'cubic-bezier(.12,.73,.28,1)'),
    at(372, -size*.17, 1.02, 'ease-out'), at(428, size*.035), at(489, 0),
    ...(signal ? [at(508,0,1,'steps(1,end)'), at(519,-size*.085,.94,'ease-out'), at(567,size*.045), at(621,0), at(duration,0)] : [at(duration,0)]),
  ] };
}

function frame(ms: number, duration: number, nx: number, ny: number, along: number, scale: number, easing: string): Keyframe {
  return { offset: ms / duration, easing, transform: `translate(${nx*along}px,${ny*along}px) scale(${scale})` };
}

export function guardImpactPose(board: HTMLElement, kind: Kind, defender: string, attacker: string, visualDelay: number) {
  if (![defender,attacker].every((sq) => /^[a-h][1-8]$/.test(sq))) return;
  const from = board.querySelector<HTMLElement>(`[data-sq="${attacker}"]`);
  const to = board.querySelector<HTMLElement>(`[data-sq="${defender}"]`);
  const tile = kind === 'break' ? to : from;
  const piece = tile?.querySelector<HTMLElement>('.wcb-piece:not(.ghost)');
  if (!from || !to || !piece?.animate) return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  const pose = guardKeyframes(kind,b.left-a.left,b.top-a.top,Math.min(a.width,b.width));
  if (!pose) return;
  piece.dataset.guardPose = kind;
  const effect = piece.animate(pose.frames, {
    duration:pose.duration, fill:'backwards', delay:Math.max(0,visualDelay-(kind==='break'?60:105)),
  });
  const finish = () => { if (piece.dataset.guardPose === kind) delete piece.dataset.guardPose; };
  effect.addEventListener('finish', finish, {once:true});
  return () => { effect.cancel(); finish(); };
}
