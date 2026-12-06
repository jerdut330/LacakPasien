import "server-only";
import { admin } from "@/lib/supabase/admin";
import { estimateWait, type WaitEstimate } from "@/lib/wait-math";

// Wait-time estimate for a bed. Plain code, no AI: the numbers come from
// wait_assumptions (PLACEHOLDER numbers, labelled as assumptions everywhere)
// minus the time already waited. The queue (patients ahead) is shown as
// context only; it doesn't change the numbers, because we have no data on
// how fast beds free up. This file only reads the database; the maths is in
// lib/wait-math.ts (tested in tests/wait.test.mjs).

export type { WaitEstimate };

export async function getWaitEstimate(
  status: string | null,
  bedType: string | null,
  minutesWaiting: number | null,
): Promise<WaitEstimate> {
  if (status !== "waiting_bed" || !bedType || minutesWaiting === null) return null;

  // The assumed wait for this bed type
  const { data: assumption } = await admin
    .from("wait_assumptions")
    .select("min_minutes, max_minutes")
    .eq("bed_type", bedType)
    .maybeSingle();

  // Patients ahead: waiting for the same bed type for longer than this one.
  // +1 min margin: the view computes minutes from now(), so by the time this
  // query runs the patient's own wait has grown a little and would count itself.
  const { count, error } = await admin
    .from("patient_current")
    .select("patient_id", { count: "exact", head: true })
    .eq("status", "waiting_bed")
    .eq("bed_type", bedType)
    .gt("minutes_waiting_for_bed", minutesWaiting + 1);

  return estimateWait(status, bedType, minutesWaiting, assumption, error ? null : count);
}
