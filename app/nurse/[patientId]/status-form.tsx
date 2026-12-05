"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { saveStatus } from "@/app/nurse/action";
import { STATUSES, LOCATIONS, BED_TYPES, NEEDS_BED_TYPE, LIKELY_NEXT, word } from "@/lib/option";

const UNDO_MS = 5000;

type Props = {
  patientId: string;
  currentStatus: string;
  currentLocation: string | null;
  currentBedType: string | null;
};

type Choice = { status: string; bed: string | null };

// Tap mode: one tap picks a status, it saves after 5 s unless the nurse taps Undo.
// The wait happens before saving, so status_updates stays append-only (nothing is ever deleted).
export function StatusForm({ patientId, currentStatus, currentLocation, currentBedType }: Props) {
  const [state, formAction, pending] = useActionState(saveStatus, null);
  const [location, setLocation] = useState(currentLocation ?? "");
  const [choice, setChoice] = useState<Choice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  function pick(c: Choice) {
    setChoice(c);
    const fd = new FormData();
    fd.set("patient_id", patientId);
    fd.set("status", c.status);
    fd.set("location", location);
    if (c.bed) fd.set("bed_type", c.bed);
    timer.current = setTimeout(() => startTransition(() => formAction(fd)), UNDO_MS);
  }

  function undo() {
    clearTimeout(timer.current);
    setChoice(null);
  }

  // Likely next first, then "still <current>" (refreshes the time), then everything else.
  const likely = LIKELY_NEXT[currentStatus] ?? [];
  const others = STATUSES.filter((s) => !likely.includes(s) && s !== currentStatus);
  const busy = choice !== null || pending;

  function statusButton(status: string, main = false, label?: string) {
    const style = `min-h-14 rounded-xl border px-4 text-left text-lg disabled:opacity-40 ${
      main ? "border-care bg-care font-semibold text-paper hover:bg-care-deep" : "border-edge bg-paper hover:border-care"
    }`;
    // Bed statuses need a bed type: one button per bed type instead of an extra question.
    if (NEEDS_BED_TYPE.includes(status)) {
      return (
        <div key={status} className="grid grid-cols-3 gap-2">
          <span className="col-span-3 font-semibold">{label ?? word(status)}</span>
          {BED_TYPES.map((b) => (
            <button key={b} type="button" disabled={busy} onClick={() => pick({ status, bed: b })}
              className={`${style} text-center ${b === currentBedType ? "ring-3 ring-ink ring-offset-2" : ""}`}>
              {b === "ward" ? "Ward" : b.toUpperCase()}
            </button>
          ))}
        </div>
      );
    }
    return (
      <button key={status} type="button" disabled={busy} onClick={() => pick({ status, bed: null })} className={style}>
        {label ?? word(status)}
      </button>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <label className="flex items-center gap-3 font-semibold">
        Location
        <select value={location} onChange={(e) => setLocation(e.target.value)} disabled={busy}
          className="min-h-12 flex-1 rounded-xl border border-edge bg-paper px-3 font-normal">
          <option value="">-</option>
          {LOCATIONS.map((l) => (
            <option key={l} value={l}>{word(l)}</option>
          ))}
        </select>
      </label>

      {choice ? (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-warn p-3 text-warn-ink" role="status">
          <span>
            {pending ? "Saving…" : `Saving "${word(choice.status)}${choice.bed ? ` (${choice.bed === "ward" ? "ward" : choice.bed.toUpperCase()})` : ""}" in 5 seconds`}
          </span>
          {!pending && (
            <button type="button" onClick={undo} className="min-h-12 rounded-xl bg-warn-ink px-5 font-semibold text-paper">
              Undo
            </button>
          )}
        </div>
      ) : null}
      {state?.error && <p className="rounded-xl bg-alert-soft p-3 text-alert" role="alert">{state.error}</p>}

      {likely.length > 0 && (
        <div className="grid gap-2">
          {likely.map((s) => statusButton(s, true))}
        </div>
      )}
      <div className="grid gap-2">
        {statusButton(currentStatus, false, `Still ${word(currentStatus).toLowerCase()} (update the time)`)}
      </div>

      <details>
        <summary className="cursor-pointer py-3 font-semibold text-ink-soft">Other statuses</summary>
        <div className="mt-2 grid gap-2">
          {others.map((s) => statusButton(s))}
        </div>
      </details>
    </section>
  );
}
