/** A row's date, which gives way to a short aside while the row is hovered or focused. */
export default function DateSwap({ date, aside }: { date: string; aside?: string }) {
  if (!aside) return date;
  return (
    <span className="date-swap">
      <span className="date-swap__date">{date}</span>
      <span className="date-swap__aside">{aside}</span>
    </span>
  );
}
