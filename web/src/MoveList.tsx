export default function MoveList({ moves }: { moves: readonly string[] }) {
  const turns = Array.from({ length: Math.ceil(moves.length / 2) }, (_, i) => moves.slice(i * 2, i * 2 + 2));
  return (
    <ol className="moves" aria-label="Các nước đã đi">
      {turns.map(([white, black], i) => (
        <li key={i}>
          <span>{white}</span>
          <span>{black}</span>
        </li>
      ))}
    </ol>
  );
}
