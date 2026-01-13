type Props = {
  value: number;
  max: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  disabled?: boolean;
};

export default function SquareRating({
  value,
  max,
  onChange,
  ariaLabel,
  disabled,
}: Props) {
  const safeValue = Math.max(0, Math.min(max, value));

  return (
    <div
      className={
        "flex flex-wrap items-center gap-1" + (disabled ? " opacity-60" : "")
      }
    >
      {Array.from({ length: max }, (_, i) => {
        const idx = i + 1;
        const checked = idx <= safeValue;
        return (
          <label key={idx} className="cursor-pointer">
            <input
              type="checkbox"
              className="sr-only"
              checked={checked}
              disabled={disabled}
              aria-label={`${ariaLabel} ${idx}`}
              onChange={(e) => {
                const next = e.target.checked ? idx : idx - 1;
                onChange(next);
              }}
            />
            <span
              className={
                "inline-block h-3.5 w-3.5 border border-zinc-400 " +
                (checked ? "bg-zinc-200" : "bg-zinc-900")
              }
            />
          </label>
        );
      })}
    </div>
  );
}
