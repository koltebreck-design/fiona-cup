// Teal dots for handicap strokes received on a hole. The count is also written out for screen readers.
export function StrokeDots({ count }: { count: number }) {
  if (count <= 0) return <span className="sr-only">No strokes on this hole</span>;
  return (
    <span className="inline-flex items-center gap-1" aria-label={`Gets ${count} stroke${count > 1 ? "s" : ""}`} role="img">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className="h-3 w-3 rounded-full bg-accent" />
      ))}
    </span>
  );
}
