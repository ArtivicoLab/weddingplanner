interface Props<T extends string> {
  // dataTour: lets a CoachTour step target ("spotlight") or beforeTarget
  // (click-to-reveal, see CoachTour.tsx) one specific segment button, not
  // just the control as a whole — needed for a tour to switch tabs itself
  // as it advances instead of splitting into a different tour per tab.
  options: readonly { value: T; label: string; dataTour?: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <div className="segmented" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          data-tour={o.dataTour}
          className={`segmented__seg${o.value === value ? " segmented__seg--on" : ""}`}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
