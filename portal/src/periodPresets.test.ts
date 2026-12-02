// Run with `npm test` (Node's built-in test runner; Node 22.18+ runs TypeScript directly).
import { test } from "node:test";
import assert from "node:assert/strict";
import { endOfMonth, getPresetRange, isPresetParam, presetShape, presetValues, type PeriodPreset } from "./periodPresets.ts";

function dmy(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

/** "P1 from–P1 to  vs  P2 from–P2 to", as the acceptance cases are written. */
function describe(preset: PeriodPreset, today: Date): string {
  const r = getPresetRange(preset, today);
  return `${dmy(r.period1.from)}–${dmy(r.period1.to)}  vs  ${dmy(r.period2.from)}–${dmy(r.period2.to)}`;
}

test("1. today 03/12/2026: anchors on November 2026", () => {
  const today = new Date(2026, 11, 3);
  assert.equal(describe("last-month", today), "01/11/2025–30/11/2025  vs  01/11/2026–30/11/2026");
  assert.equal(describe("year-to-date", today), "01/01/2025–30/11/2025  vs  01/01/2026–30/11/2026");
});

test("2. today 03/01/2027: anchors on December 2026 (the previous year), YTD is 12 months", () => {
  const today = new Date(2027, 0, 3);
  assert.equal(describe("last-month", today), "01/12/2025–31/12/2025  vs  01/12/2026–31/12/2026");
  assert.equal(describe("year-to-date", today), "01/01/2025–31/12/2025  vs  01/01/2026–31/12/2026");
});

test("3. today 15/03/2025: February ends on the 29th in 2024 (leap year) and the 28th in 2025", () => {
  const today = new Date(2025, 2, 15);
  assert.equal(describe("last-month", today), "01/02/2024–29/02/2024  vs  01/02/2025–28/02/2025");
});

test("anchors on the month before today on the first and last day of a month", () => {
  assert.equal(describe("last-month", new Date(2026, 11, 1)), "01/11/2025–30/11/2025  vs  01/11/2026–30/11/2026");
  assert.equal(describe("last-month", new Date(2026, 11, 31, 23, 59)), "01/11/2025–30/11/2025  vs  01/11/2026–30/11/2026");
});

test("endOfMonth handles 30/31-day months and February", () => {
  assert.equal(dmy(endOfMonth(2026, 3)), "30/04/2026");
  assert.equal(dmy(endOfMonth(2026, 11)), "31/12/2026");
  assert.equal(dmy(endOfMonth(2024, 1)), "29/02/2024");
  assert.equal(dmy(endOfMonth(2100, 1)), "28/02/2100");
});

test("two-period presetValues gives ISO dates under the four parameter names", () => {
  assert.deepEqual(presetValues("year-to-date", new Date(2026, 11, 3), "two-period"), {
    period1FromDate: "2025-01-01",
    period1ToDate: "2025-11-30",
    period2FromDate: "2026-01-01",
    period2ToDate: "2026-11-30",
  });
});

/** fromDate–toDate of a single-range preset, as dd/MM/yyyy. */
function rangeDmy(preset: PeriodPreset, today: Date): string {
  const v = presetValues(preset, today, "range");
  const iso = (s: string) => s.split("-").reverse().join("/");
  return `${iso(v.fromDate)}–${iso(v.toDate)}`;
}

test("range, today 03/12/2026: current year 2026 only", () => {
  const today = new Date(2026, 11, 3);
  assert.equal(rangeDmy("last-month", today), "01/11/2026–30/11/2026");
  assert.equal(rangeDmy("year-to-date", today), "01/01/2026–30/11/2026");
  assert.deepEqual(Object.keys(presetValues("last-month", today, "range")), ["fromDate", "toDate"]);
});

test("range, today 03/01/2027: still anchors on December 2026", () => {
  const today = new Date(2027, 0, 3);
  assert.equal(rangeDmy("last-month", today), "01/12/2026–31/12/2026");
  assert.equal(rangeDmy("year-to-date", today), "01/01/2026–31/12/2026");
});

test("range, today 15/03/2024: February of a leap year ends on the 29th", () => {
  assert.equal(rangeDmy("last-month", new Date(2024, 2, 15)), "01/02/2024–29/02/2024");
});

test("presetShape: four period dates, else fromDate + toDate, else none", () => {
  const dates = (...names: string[]) => names.map((name) => ({ name, type: "date" }));
  const four = dates("period1FromDate", "period1ToDate", "period2FromDate", "period2ToDate");
  assert.equal(presetShape([...four, { name: "signedBy", type: "text" }]), "two-period");
  assert.equal(presetShape(four.slice(1)), null);
  assert.equal(presetShape([...four.slice(1), { name: "period1FromDate", type: "text" }]), null);
  assert.equal(presetShape([...dates("fromDate", "toDate"), { name: "signedBy", type: "text" }]), "range");
  assert.equal(presetShape(dates("fromDate")), null);
  assert.equal(presetShape(dates("endDate")), null);
  assert.equal(isPresetParam("toDate") && isPresetParam("period2FromDate") && !isPresetParam("endDate"), true);
});
