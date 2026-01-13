type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export default function Field({ label, value, onChange, placeholder }: Props) {
  return (
    <label className="grid grid-cols-[120px_1fr] items-center gap-2">
      <span className="text-xs font-semibold tracking-wide text-zinc-300">
        {label}
      </span>
      <input
        className="w-full rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-100 placeholder:text-zinc-500"
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
