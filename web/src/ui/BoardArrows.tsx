import type { BoardArrow } from '../analysis/guide';

type Orientation = 'white' | 'black';
type Props = {
  arrows: readonly BoardArrow[];
  orientation: Orientation;
  activeArrow?: string;
};

const SQUARE = 100;
const BOARD = 8 * SQUARE;

function center(square: string, orientation: Orientation) {
  const file = square.charCodeAt(0) - 97;
  const rank = Number(square[1]) - 1;
  const x = orientation === 'white' ? file : 7 - file;
  const y = orientation === 'white' ? 7 - rank : rank;
  return { x: (x + 0.5) * SQUARE, y: (y + 0.5) * SQUARE };
}

export default function BoardArrows({ arrows, orientation, activeArrow }: Props) {
  if (!arrows.length) return null;

  const byRoute = new Map<string, { variants: BoardArrow[]; rank: number }>();
  for (const [index, arrow] of arrows.entries()) {
    const key = `${arrow.startSquare}-${arrow.endSquare}`;
    const rank = arrow.rank ?? index + 1;
    const route = byRoute.get(key);
    // Different promotion choices can share the same route.
    if (route) {
      route.variants.push(arrow);
      route.rank = Math.min(route.rank, rank);
    } else {
      byRoute.set(key, { variants: [arrow], rank });
    }
  }

  const routes = [...byRoute].flatMap(([key, { variants, rank }]) => {
    const highlighted = activeArrow === undefined ? undefined : variants.find((arrow) => arrow.id === activeArrow);
    const arrow = highlighted ?? variants.find((variant) => variant.rank === rank) ?? variants[0];
    const from = center(arrow.startSquare, orientation);
    const to = center(arrow.endSquare, orientation);
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const length = Math.hypot(dx, dy);
    if (!Number.isFinite(length) || length === 0) return [];

    const ux = dx / length;
    const uy = dy / length;
    const direction = dx < 0 || (dx === 0 && dy < 0) ? -1 : 1;
    const sign = orientation === 'white' ? direction : -direction;
    // Use the same perpendicular for both directions along a line.
    const nx = -uy * sign;
    const ny = ux * sign;
    const line = [nx, ny, nx * from.x + ny * from.y].map((value) => Math.round(value * 1000)).join('/');
    return [{ key, arrow, rank, highlighted: !!highlighted, from, to, ux, uy, nx, ny, line }];
  }).sort((a, b) => b.rank - a.rank);

  const lines = new Map<string, string[]>();
  for (const { key, line } of routes) {
    const keys = lines.get(line);
    if (keys) keys.push(key);
    else lines.set(line, [key]);
  }
  const highlighting = routes.some((route) => route.highlighted);

  return (
    <svg className="wcc-board-arrows" viewBox={`0 0 ${BOARD} ${BOARD}`} aria-hidden="true">
      {routes.map(({ key, arrow, rank, highlighted, from, to, ux, uy, nx, ny, line }) => {
        const width = rank === 1 ? 15 : rank === 2 ? 11 : 9;
        const keys = lines.get(line)!;
        // Separate collinear routes such as e2–e3 and e2–e4 without curving either arrow.
        const lane = keys.length > 1 ? 40 * (keys.indexOf(key) / (keys.length - 1) - 0.5) : 0;
        const sx = from.x + ux * 18 + nx * lane;
        const sy = from.y + uy * 18 + ny * lane;
        const tipX = to.x - ux * 14 + nx * lane;
        const tipY = to.y - uy * 14 + ny * lane;
        const baseX = tipX - ux * width * 2.15;
        const baseY = tipY - uy * width * 2.15;
        const halfHead = width * 1.225;
        const points = `${tipX},${tipY} ${baseX + nx * halfHead},${baseY + ny * halfHead} ${baseX - nx * halfHead},${baseY - ny * halfHead}`;
        const opacity = highlighted ? 0.96 : highlighting ? 0.16 : rank === 1 ? 0.9 : 0.62;

        return (
          <g key={key} data-arrow={key} data-rank={rank} opacity={opacity}>
            <line x1={sx} y1={sy} x2={baseX + ux} y2={baseY + uy} stroke={arrow.color} strokeWidth={width} />
            <circle cx={sx} cy={sy} r={width * 0.55} fill={arrow.color} />
            <polygon points={points} fill={arrow.color} />
          </g>
        );
      })}
    </svg>
  );
}
