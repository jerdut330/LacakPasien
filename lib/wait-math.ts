// The wait-time maths on its own: no database, no AI, so it can be tested by itself
// (tests/wait.test.mjs). lib/wait.ts reads the numbers from the database and calls this.

export type WaitEstimate =
  | { kind: "range"; minLeft: number; maxLeft: number; patientsAhead: number; bedType: string }
  | { kind: "longer_than_usual"; patientsAhead: number; bedType: string }
  | null; // no estimate available

export type WaitAssumption = { min_minutes: number; max_minutes: number };

// How close to the assumed maximum we stop giving a number (60 min).
export const NEAR_MAX_MINUTES = 60;

export function estimateWait(
  status: string | null,
  bedType: string | null,
  minutesWaiting: number | null,
  assumption: WaitAssumption | null,
  patientsAhead: number | null,
): WaitEstimate {
  // Only for patients waiting for a bed, and only with all the data we need.
  if (status !== "waiting_bed" || !bedType || minutesWaiting === null || !assumption || patientsAhead === null) {
    return null;
  }

  // Past (or within an hour of) the assumed maximum: "up to 4 min more" would read
  // like a promise, so say it's longer than usual instead of inventing a number.
  if (minutesWaiting >= assumption.max_minutes - NEAR_MAX_MINUTES) {
    return { kind: "longer_than_usual", patientsAhead, bedType };
  }

  // What's left of the assumed range; the low end never goes below 0.
  return {
    kind: "range",
    minLeft: Math.max(0, Math.round(assumption.min_minutes - minutesWaiting)),
    maxLeft: Math.round(assumption.max_minutes - minutesWaiting),
    patientsAhead,
    bedType,
  };
}
