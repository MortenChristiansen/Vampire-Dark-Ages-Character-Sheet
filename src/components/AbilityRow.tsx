import DotRating from "./DotRating";
import type { AbilityItem, DotValue } from "../model/sheet";

type Props = {
  item: AbilityItem;
  onChange: (next: AbilityItem) => void;
  labelEditable?: boolean;
  labelPlaceholder?: string;
  onRemove?: () => void;
};

export default function AbilityRow({
  item,
  onChange,
  labelEditable,
  labelPlaceholder,
  onRemove,
}: Props) {
  const gridCols = onRemove
    ? "grid-cols-[1fr_140px_64px]"
    : "grid-cols-[1fr_140px]";

  return (
    <div className={`grid ${gridCols} items-center gap-2 py-0.5`}>
      <div className="flex min-w-0 items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            {labelEditable ? (
              <input
                className="min-w-0 flex-1 rounded border border-zinc-200 bg-white px-1 py-0.5 text-sm text-zinc-900"
                placeholder={labelPlaceholder}
                value={item.label}
                onChange={(e) => onChange({ ...item, label: e.target.value })}
              />
            ) : (
              <div className="truncate text-sm text-zinc-900">{item.label}</div>
            )}
            <input
              className="min-w-0 flex-1 rounded border border-zinc-200 bg-sky-100 px-1 py-0.5 text-[11px] text-zinc-900"
              placeholder="specialty"
              value={item.specialty}
              onChange={(e) => onChange({ ...item, specialty: e.target.value })}
            />
          </div>
        </div>
      </div>

      <div className="justify-self-end">
        <DotRating
          ariaLabel={item.label}
          value={item.dots}
          onChange={(v) => onChange({ ...item, dots: v as DotValue })}
        />
      </div>

      {onRemove ? (
        <button
          type="button"
          className="justify-self-end rounded border border-zinc-300 bg-white px-2 py-1 text-xs"
          onClick={onRemove}
        >
          Remove
        </button>
      ) : null}
    </div>
  );
}
