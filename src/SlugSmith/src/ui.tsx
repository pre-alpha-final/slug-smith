export function Slider({
  label,
  value,
  set,
  min = 0,
  max = 100,
}: {
  label: string;
  value: number;
  set: (n: number) => void;
  min?: number;
  max?: number;
}) {
  return (
    <label>
      <span className="row">
        {label}
        <output>{value}</output>
      </span>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export function Color({
  label,
  value,
  set,
}: {
  label: string;
  value: string;
  set: (s: string) => void;
}) {
  return (
    <label className="row swatch">
      {label}
      <span className="fill" />
      <code>{value.toUpperCase()}</code>
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
