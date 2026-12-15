/** Small decorative marks drawn on a shared grid; the art is distinct per event. */
export function EventSeal({eventId, cue}: {
  eventId: string;
  cue: 'tab' | 'solved' | 'reward';
}) {
  const mark = (() => {
    switch (eventId) {
      case 'sun-moon-launch':
        return <>
          <path className="wcex-seal-day" d="M10 5h4l2 2v2l2 2v2l-2 2v2l-2 2h-4l-2-2v-2l-2-2v-2l2-2V7zM12 2v1m0 18v1M2 12h1m18 0h1M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1"/>
          <path className="wcex-seal-night" d="M12 4a8 8 0 1 0 8 12 8 8 0 0 1-8-12Zm6 0v5m-2.5-2.5h5"/>
        </>;
      case 'horrorfic-night':
        return <>
          <path d="m12 2 8 10-8 10L4 12zM2 8v8m20-8v8"/>
          <path d="M14 6c0 3 2 4 2 7a4 4 0 0 1-8 0c0-2 2-3 3-5 0 2 1 3 2 3 1-1 1-3 1-5Z"/>
        </>;
      case 'weird-mastery':
        return <>
          <path d="m5 5-2 2v14h11l2-2M8 3h12v15H8z"/>
          <path d="m15 6-3 5h4l-3 4"/>
        </>;
      case 'puzzle-course-sprint':
        return <>
          <path d="M3 3h18v18H3zM9 3v18M3 9h18M3 15h18M15 3v6m0 6v6"/>
          <path d="m11 12 2 2 5-5"/>
        </>;
      default:
        return null;
    }
  })();
  if (!mark) return null;
  return <span className="wcex-seal" data-cue={cue} aria-hidden="true">
    <svg viewBox="0 0 24 24" focusable="false">{mark}</svg>
  </span>;
}
