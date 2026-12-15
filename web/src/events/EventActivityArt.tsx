export type EventActivityId = 'solo' | 'online' | 'daily' | 'draw' | 'exchange';

type Shade = 'o' | 'd' | 'm' | 'l' | 'a' | 'h';
// A character is a pixel: outline, shadow, midtone, light, accent, or highlight.
const sprites: Record<EventActivityId, readonly string[]> = {
  solo: [
    '......ooo', '.....olho', '....olhmoo', '...olmmhmooo',
    '..olmmmmmmhmo', '.olhhhmmmllmo', '.ooooommmdmmo', '......omddmo',
    '.....olmmdmo', '....olmmdmmo', '...olmmdddmo', '...odddddddo',
    '..ooooooooooo', '..olllllllllo', '..ommmmmmmmmo', '..ooooooooooo',
  ],
  online: [
    '......aa', '.....ahha', '......aa', '.ooo.....ooo',
    'olhlo...oahao', 'omlmo...odado', '.omo.....odo', '.odo.....odo',
    '..o.......o', '.omo.....oao', '.omo.....odo', 'olmmmo.odaaado',
    'ommmdo.oddaado', 'oooooo.ooooooo', '.ddddd.ddddddd',
  ],
  daily: [
    '...oo....oo', '...lo....lo', '.ooooooooooooo', 'olllllmllllllmo',
    'ommmmmmmmmdmmmo', 'odddddddddddddo', 'olllllllllllldo',
    'olmmllmmllmmldo', 'olmmllmmllmmldo', 'olllllllllllldo',
    'olmmllmmllmmldo', 'olmmllmmllmmldo', 'olllllllllllldo',
    'odddddddddddddo', '.ooooooooooooo',
  ],
  draw: [
    '......ooo', '....oomhmoo', '..oolhmddmloo', '..olhmdaaamdo',
    '.olmmdaaaaaado', '.ommdaaaaaaado', 'ommdmaaaadddddo', 'ommdmaaaadddddo',
    'ommdmaaaadddddo', '.ommddaaddmmdo', '.odmmmddmmdddo', '..odmmmmmmddo',
    '..ooddddddoo', '....ooooooo', '.....ddddd',
  ],
  exchange: [
    '...ooooooooo', '..olhhhhhhhmo', '.olllllllllmmo', '.ommmmmmmmmddo',
    'ommmmmmmmmmmmdo', 'ooooooooooooooo', 'oddddddlddddddo',
    'olmmmdolodmmldo', 'olmmmdolodmmldo', 'olmmmdododmmldo',
    'olmmmddddmmmldo', 'odddddddddddddo', 'odollldolllodo',
    'ooooooooooooooo', '.ddddddddddddd',
  ],
};

const shades: readonly Shade[] = ['o','d','m','l','a','h'];

// Coalesce consecutive pixels of one color; emit only filled, integer-aligned cells.
function paint(rows: readonly string[]): readonly {shade: Shade; d: string}[] {
  return shades.map(shade => {
    let d = '';
    rows.forEach((row,y) => {
      for (let x = 0; x < row.length;) {
        if (row[x] !== shade) { x++; continue; }
        const start = x;
        while (row[x] === shade) x++;
        const width = x - start;
        d += `M${start} ${y}h${width}v1h-${width}z`;
      }
    });
    return {shade,d};
  }).filter(layer => layer.d);
}

const painted = {
  solo: paint(sprites.solo),
  online: paint(sprites.online),
  daily: paint(sprites.daily),
  draw: paint(sprites.draw),
  exchange: paint(sprites.exchange.map((row,y) => y < 6 ? '' : row)),
};
const chestLid = paint(sprites.exchange.slice(0,6));
const check = paint(['....aa','...aa','a.aa','aaa','.a']);
const glint = paint(['..h','..h','hhhhh','..h','..h']);

function Layers({data}: {data: ReturnType<typeof paint>}) {
  return <>{data.map(({shade,d}) => <path key={shade} data-ink={shade} d={d} />)}</>;
}

/** Four low-contrast tilemaps, with silhouettes taken from each event's setting. */
function Backdrop({eventId}: {eventId: string}) {
  switch (eventId) {
    case 'sun-moon-launch':
      return <>
        <path className="px-far" d="M0 21v-7h4v-3h4V8h8v3h4v3h4v7zm40 0v-6h3v-3h4V9h9v3h4v3h4v6z"/>
        <path className="px-ground" d="M0 20h64v4H0zM3 13h17v2H3zm0 4h3v3H3zm7-2h3v5h-3zm8 0h3v5h-3zm25-2h16v2H43zm2 4h3v3h-3zm5-2h3v5h-3zm6 0h3v5h-3z"/>
        <path className="px-detail" d="M1 21h62v1H1zM7 12h3v1H7zm41 0h5v1h-5z"/>
        <g className="wcex-art-motion">
          <path className="wcex-art-day px-light" d="M11 2h5v4h-5zM9 3h1v2H9zm8 0h1v2h-1zm-4-3h1v1h-1zM46 5h2v1h-2z"/>
          <path className="wcex-art-night px-light" d="M50 1h2v3h5v2h-2v1h-4V5h-1zM57 1h1v1h-1zM9 5h2v2H9zm9-2h1v1h-1z"/>
        </g>
      </>;
    case 'horrorfic-night':
      return <>
        <path className="px-far" d="M0 20v-4h5v-3h5V9h6v3h2v8h6v4H0zm39 0h7v-7h2v-3h4v3h2v5h5v-4h3v2h2v8H39z"/>
        <path className="px-ground" d="M0 21h64v3H0zM9 20V9h2V7h4v2h2v11zm39-1v-6h2v-2h3v2h2v6zM2 20v-4h4v4zm57 0v-3h3v3z"/>
        <path className="px-detail" d="M12 10h1v5h-1zm-1 1h3v1h-3zm40 2h1v4h-1zm-1 1h3v1h-3zM6 22h3v1H6zm46 0h3v1h-3z"/>
        <path className="wcex-art-motion px-light" d="M19 10h1V7h1v2h1v2h-3zm23-3h1V5h1v3h1v1h-3zM6 7h1v1H6zm50 1h1v1h-1z"/>
      </>;
    case 'weird-mastery':
      return <>
        <path className="px-far" d="M0 19h8v-4h5v-4h6v4h4v9H0zm42-5h5v-4h6v4h5v5h6v5H42z"/>
        <path className="px-ground" d="M4 21v-7h4v-4h8v2h4v9zm41 0v-7h4v-4h8v2h4v9zM0 22h64v2H0z"/>
        <path className="px-detail" d="M8 13h8v1H8zm-2 2h2v4H6zm41-2h9v1h-9zm11 2h2v4h-2zM3 23h5v1H3zm48 0h5v1h-5z"/>
        <path className="wcex-art-motion px-light" d="M15 4h2V2h4v2h-2v2h-2v2h-2zm31 1h4v2h-2v2h-2zm9-2h2v2h-2z"/>
      </>;
    case 'puzzle-course-sprint':
      return <>
        <path className="px-far" d="M0 11h8v4h8v-4h8v4h16v-4h8v4h8v-4h8v13H0z"/>
        <path className="px-ground" d="M0 20h8v-4h8v-4h7v3h-6v4H9v2H0zm42-8h6v4h8v4h8v2h-9v-3h-8v-4h-5zM0 22h64v2H0z"/>
        <path className="px-detail" d="M4 20h4v1H4zm8-4h4v1h-4zm7-4h4v1h-4zm23 0h5v1h-5zm7 4h6v1h-6zm8 4h5v1h-5z"/>
        <path className="wcex-art-motion px-light" d="M9 9h2V7h2v3h-2v1H9zm42 0h2V7h2v3h-2v1h-2zM5 14h1v1H5zm53 0h1v1h-1z"/>
      </>;
    default: return <path className="wcex-art-motion px-ground" d="M0 22h64v2H0z"/>;
  }
}

function Subject({activity}: {activity: EventActivityId}) {
  const stationary = activity === 'daily' || activity === 'draw' || activity === 'exchange';
  return <>
    <g className={stationary ? undefined : 'wcex-art-action'}><Layers data={painted[activity]}/></g>
    {activity === 'exchange' && <g className="wcex-art-action"><Layers data={chestLid}/></g>}
    {(activity === 'daily' || activity === 'draw') && <g transform={activity === 'daily' ? 'translate(5 8)' : 'translate(5 5)'}>
      <g className="wcex-art-action"><Layers data={activity === 'daily' ? check : glint}/></g>
    </g>}
  </>;
}

export function EventActivityArt({eventId, activity}: {eventId: string; activity: EventActivityId}) {
  return <span className="wcex-tab-art" data-activity-art={activity} aria-hidden="true">
    <svg viewBox="0 0 64 24" shapeRendering="crispEdges" focusable="false">
      <g className="wcex-art-scenery"><Backdrop eventId={eventId}/></g>
      <g transform="translate(24 5)" className="wcex-art-subject"><Subject activity={activity}/></g>
    </svg>
  </span>;
}
