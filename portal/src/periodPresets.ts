// Quick-select date ranges ("Last Month" / "Year to Date") for reports whose filters have one of two shapes:
//   - two periods (PERIOD_PARAMS, e.g. DLTMS's Compare Revenue by Division / by Tax Type): Period 2 is the range
//     in the anchor's year, Period 1 the same range a year earlier;
//   - one range (RANGE_PARAMS, fromDate/toDate, e.g. the DLTMS audit reports): just the anchor-year range.
// The user can still edit the dates afterwards, and nothing runs until they press Run.
//
// Both presets anchor on the LAST COMPLETED MONTH, not on today: in January the anchor is December of the
// previous year, so "Year to Date" is then a full year, never an empty one.
//
// Pure on purpose -- `today` is always passed in (no `new Date()` here), so the rules are unit-tested with a
// fixed date (periodPresets.test.ts). Dates are built in local time with `new Date(y, m, d)` and formatted from
// their local parts: no string parsing and no UTC, so no off-by-one day.

export type PeriodPreset = "last-month" | "year-to-date";

export const PERIOD_PRESETS: { key: PeriodPreset; label: string }[] = [
  { key: "last-month", label: "Last Month" },
  { key: "year-to-date", label: "Year to Date" },
];

/** The four date parameters a report must have for the preset buttons to show. */
export const PERIOD_PARAMS = {
  period1From: "period1FromDate",
  period1To: "period1ToDate",
  period2From: "period2FromDate",
  period2To: "period2ToDate",
} as const;

/** The two date parameters of a single-range report. */
export const RANGE_PARAMS = {
  from: "fromDate",
  to: "toDate",
} as const;

const PERIOD_PARAM_NAMES: readonly string[] = Object.values(PERIOD_PARAMS);
const RANGE_PARAM_NAMES: readonly string[] = Object.values(RANGE_PARAMS);

/** Which preset shape a form's filters have, or null when the buttons don't apply. */
export type PresetShape = "two-period" | "range";

export interface DateRange {
  from: Date;
  to: Date;
}

export interface PresetRange {
  period1: DateRange;
  period2: DateRange;
}

/** Last day of month `m` (0-based, like Date) of year `y`; day 0 of the next month handles 28/29/30/31. */
export function endOfMonth(y: number, m: number): Date {
  return new Date(y, m + 1, 0);
}

/** Period 1 is the same range one year earlier than Period 2. */
export function getPresetRange(preset: PeriodPreset, today: Date): PresetRange {
  // First day of the month before today; Date rolls month -1 back into December of the previous year.
  const anchor = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  const startMonth = preset === "last-month" ? m : 0;
  return {
    period1: { from: new Date(y - 1, startMonth, 1), to: endOfMonth(y - 1, m) },
    period2: { from: new Date(y, startMonth, 1), to: endOfMonth(y, m) },
  };
}

/** Local date -> ISO "YYYY-MM-DD", the form the portal stores and sends date parameters in. */
export function toIsoDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** The preset as parameter values for a form of `shape`, ready to merge into the form's values. */
export function presetValues(preset: PeriodPreset, today: Date, shape: PresetShape): Record<string, string> {
  const r = getPresetRange(preset, today);
  if (shape === "range") {
    return { [RANGE_PARAMS.from]: toIsoDate(r.period2.from), [RANGE_PARAMS.to]: toIsoDate(r.period2.to) };
  }
  return {
    [PERIOD_PARAMS.period1From]: toIsoDate(r.period1.from),
    [PERIOD_PARAMS.period1To]: toIsoDate(r.period1.to),
    [PERIOD_PARAMS.period2From]: toIsoDate(r.period2.from),
    [PERIOD_PARAMS.period2To]: toIsoDate(r.period2.to),
  };
}

/** The preset shape of a form's filters: all four period dates, else fromDate + toDate, else null (no buttons). */
export function presetShape(parameters: { name: string; type: string }[]): PresetShape | null {
  const hasAll = (names: readonly string[]) => names.every((n) => parameters.some((p) => p.name === n && p.type === "date"));
  if (hasAll(PERIOD_PARAM_NAMES)) return "two-period";
  if (hasAll(RANGE_PARAM_NAMES)) return "range";
  return null;
}

/** True for a date parameter the preset buttons fill -- editing one by hand clears the active button. */
export function isPresetParam(name: string): boolean {
  return PERIOD_PARAM_NAMES.includes(name) || RANGE_PARAM_NAMES.includes(name);
}
