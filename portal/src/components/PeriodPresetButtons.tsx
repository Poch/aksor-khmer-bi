import { PERIOD_PRESETS, type PeriodPreset } from "../periodPresets";

/** "Last Month" / "Year to Date" above a two-period report's filters (see periodPresets.ts). Only fills the
 * dates: the parent clears `active` when a period date is edited by hand, and nothing runs until Run. */
export default function PeriodPresetButtons({
  active,
  onPick,
}: {
  active: PeriodPreset | null;
  onPick: (preset: PeriodPreset) => void;
}) {
  return (
    <div className="period-presets" role="group" aria-label="Quick date ranges">
      {PERIOD_PRESETS.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          className={`btn btn-sm${active === key ? " active" : ""}`}
          aria-pressed={active === key}
          onClick={() => onPick(key)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
