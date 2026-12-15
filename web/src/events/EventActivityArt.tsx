export type EventActivityId = 'solo' | 'online' | 'daily' | 'draw' | 'exchange';

function Backdrop({eventId}: {eventId: string}) {
  switch (eventId) {
    case 'sun-moon-launch':
      return <>
        <path d="M0 40h32V16h-4v-4H12v4H8v24m24-24h12v24M100 40V16h12v24m0-24h4v-4h16v4h4v24h8M12 36h12m96 0h12M6 39h132"/>
        <g className="wcex-art-motion">
          <path className="wcex-art-day" d="M24 4h8m82 0h8M44 9l5 5m46 0 5-5M40 25h8m48 0h8"/>
          <path className="wcex-art-night" d="M24 5h4m-2-2v4m90-2h4m-2-2v4M46 10h4m-2-2v4m48-2h4m-2-2v4"/>
        </g>
      </>;
    case 'horrorfic-night':
      return <>
        <path d="M0 40h24l6-5h14m56 0h14l6 5h24M9 39v-8l4-4h10l4 4v7m90 0v-7l4-4h10l4 4v8M29 35V19l6-8 6 8v12m62 0V19l6-8 6 8v16M33 21h4m-2-2v4m72-2h4m-2-2v4"/>
        <g className="wcex-art-motion"><path d="M15 20v-3l3-4v4l-2 3zm111 0v-3l3-4v4l-2 3zM42 6h4m52 0h4m-79 3h2m94 0h2"/></g>
      </>;
    case 'weird-mastery':
      return <>
        <path d="m5 35 12-24 16 8-11 22zm12 5 10-19 12 7-5 10m105-3-12-24-16 8 11 22zm-12 5-10-19-12 7 5 10M5 42h134"/>
        <g className="wcex-art-motion"><path d="m40 6-5 8h5l-4 7m68-15 5 8h-5l4 7M8 15l4-7m120 0 4 7"/></g>
      </>;
    case 'puzzle-course-sprint':
      return <>
        <path d="M4 34h16V24h16V14h14m44 0h14v10h16v10h16M16 42V25m15 17V15m14 27V6m83 36V25m-15 17V15m-14 27V6M2 42h140"/>
        <g className="wcex-art-motion"><path d="m17 13 3 3 6-6m91 3 3 3 6-6m-88 1h5m58 0h5M8 31h4m120 0h4"/></g>
      </>;
    default:
      return <path d="M4 37h44m48 0h44M16 31h24m64 0h24"/>;
  }
}

/** Distinct subject illustrations; labels remain untranslated HTML outside the art. */
function Subject({activity}: {activity: EventActivityId}) {
  switch (activity) {
    case 'solo':
      return <>
        <path d="M1 26h30v5H1zm4-4h22v4H5zm3 4v5m6-5v5m8-5v5"/>
        <g className="wcex-art-action">
          <path className="wcex-art-solid" d="M9 22v-5l5-4 3-5-4-2V1l6 4 5 2 3 8v7z"/>
          <path d="M9 22v-5l5-4 3-5-4-2V1l6 4 5 2 3 8v7zM21 9h2M9 19h10"/>
        </g>
      </>;
    case 'online':
      return <>
        <path d="M2 25h12v5H2zm16 0h12v5H18zM6 25v-5h4v5m12 0v-5h4v5"/>
        <path className="wcex-art-solid" d="M3 13 8 8l5 5v7H3zm16 0 5-5 5 5v7H19z"/>
        <path className="wcex-art-action" d="m14 3 4 4-4 4m1 5h2m-2-2v4"/>
      </>;
    case 'daily':
      return <>
        <path className="wcex-art-solid" d="M4 6h24v24H4z"/>
        <path d="M4 6h24v24H4zM4 13h24M10 3v6m12-6v6m-13 9h2m11 7h2M8 30v2m16-2v2"/>
        <path className="wcex-art-action" d="m12 21 3 3 5-6"/>
      </>;
    case 'draw':
      return <>
        <path className="wcex-art-solid" d="m12 5-7 6v12l7 6h8l7-6V11l-7-6z"/>
        <path d="m12 5-7 6v12l7 6h8l7-6V11l-7-6zM16 2v3m0 24v3M2 17h3m22 0h3"/>
        <path className="wcex-art-action" d="m16 11 2 4 4 2-4 2-2 4-2-4-4-2 4-2z"/>
      </>;
    case 'exchange':
      return <>
        <path className="wcex-art-solid" d="M4 13h24v16H4z"/>
        <path d="M4 15v14h24V15m-12 0v14m-7-8h2m10 0h2"/>
        <g className="wcex-art-action">
          <path className="wcex-art-solid" d="M2 9h28v6H2z"/>
          <path d="M16 9l-7-7H6v4l6 3m4 0 7-7h3v4l-6 3m-4 0v6"/>
        </g>
      </>;
  }
}

export function EventActivityArt({eventId, activity}: {eventId: string; activity: EventActivityId}) {
  return <span className="wcex-tab-art" data-activity-art={activity} aria-hidden="true">
    <svg viewBox="0 0 144 44" focusable="false">
      <g className="wcex-art-scenery"><Backdrop eventId={eventId}/></g>
      <g transform="translate(56 5)" className="wcex-art-subject"><Subject activity={activity}/></g>
    </svg>
  </span>;
}
