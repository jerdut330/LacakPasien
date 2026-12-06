"use client";

import { startTransition, useActionState, useRef, useState } from "react";
import { saveStatus } from "@/app/nurse/action";
import { LOCATIONS, BED_TYPES, NEEDS_BED_TYPE, LIKELY_NEXT, STATUS_GROUPS, word } from "@/lib/option";

const UNDO_MS = 5000;

type Props = {
  patientId: string;
  currentStatus: string;
  currentLocation: string | null;
  currentBedType: string | null;
};

type Choice = { status: string; bed: string | null };

const bedWord = (b: string) => (b === "ward" ? "Ward" : b.toUpperCase());

// One button system: exactly one filled button (the most likely next step), everything else outlined.
// Hover is a colour step, a tap presses in slightly.
const base =
  "rounded-xl border px-4 transition-[transform,background-color,border-color] active:scale-98 disabled:opacity-40 disabled:active:scale-100";
const filled = `${base} border-care bg-care font-semibold text-paper hover:bg-care-deep`;
const outline = `${base} border-edge bg-paper hover:border-care hover:bg-care-soft/40`;
const groupLabel = "text-sm font-medium text-ink-soft";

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

  const likely = LIKELY_NEXT[currentStatus] ?? [];
  const busy = choice !== null || pending;

  // Big button for "Likely next". The first likely step is the one filled button. A bed step uses the
  // patient's current bed type (it usually stays the same), with a small "Different bed" choice under it.
  function bigButton(status: string, first: boolean) {
    const style = `min-h-14 w-full text-left text-lg ${first ? filled : outline}`;
    if (NEEDS_BED_TYPE.includes(status)) {
      if (!currentBedType) {
        return (
          <div key={status} className="flex flex-col gap-2">
            <span className="font-semibold">{word(status)}: pick the bed type</span>
            <div className="grid grid-cols-3 gap-2">
              {BED_TYPES.map((b) => (
                <button key={b} type="button" disabled={busy} onClick={() => pick({ status, bed: b })}
                  className={`min-h-14 text-lg ${outline}`}>
                  {bedWord(b)}
                </button>
              ))}
            </div>
          </div>
        );
      }
      const otherBeds = BED_TYPES.filter((b) => b !== currentBedType);
      return (
        <div key={status} className="flex flex-col gap-2">
          <button type="button" disabled={busy} onClick={() => pick({ status, bed: currentBedType })} className={style}>
            {word(status)} <span className={first ? "text-paper/80" : "text-ink-soft"}>· {bedWord(currentBedType)}</span>
          </button>
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
            Different bed:
            {otherBeds.map((b) => (
              <button key={b} type="button" disabled={busy} onClick={() => pick({ status, bed: b })}
                aria-label={`${word(status)}, ${bedWord(b)} instead`}
                className={`min-h-11 min-w-16 text-sm ${outline}`}>
                {bedWord(b)}
              </button>
            ))}
          </div>
        </div>
      );
    }
    return (
      <button key={status} type="button" disabled={busy} onClick={() => pick({ status, bed: null })} className={style}>
        {word(status)}
      </button>
    );
  }

  // Compact row for "All statuses": the label, then one button, or Ward / HCU / ICU for bed steps.
  function row(status: string) {
    const now = status === currentStatus;
    const label = (
      <span className="flex items-center gap-2">
        {now && <span className="size-2 rounded-full bg-care" aria-hidden="true" />}
        {word(status)}
        {now && <span className="text-sm text-ink-soft">now</span>}
      </span>
    );
    if (NEEDS_BED_TYPE.includes(status)) {
      return (
        <li key={status} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
          {label}
          <span className="grid grid-cols-3 gap-2">
            {BED_TYPES.map((b) => (
              <button key={b} type="button" disabled={busy} onClick={() => pick({ status, bed: b })}
                aria-label={`${word(status)}, ${bedWord(b)}`}
                className={`min-h-11 min-w-16 text-base ${outline} ${now && b === currentBedType ? "border-care bg-care-soft" : ""}`}>
                {bedWord(b)}
              </button>
            ))}
          </span>
        </li>
      );
    }
    return (
      <li key={status}>
        <button type="button" disabled={busy} onClick={() => pick({ status, bed: null })}
          className={`flex min-h-11 w-full items-center text-left ${outline} ${now ? "border-care bg-care-soft" : ""}`}>
          {label}
        </button>
      </li>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <span className={groupLabel}>Location (kept for the update you tap)</span>
        <select value={location} onChange={(e) => setLocation(e.target.value)} disabled={busy}
          className="min-h-12 rounded-xl border border-edge bg-paper px-3">
          <option value="">-</option>
          {LOCATIONS.map((l) => (
            <option key={l} value={l}>{word(l)}</option>
          ))}
        </select>
      </label>

      {choice && (
        <div className="flex items-center justify-between gap-3 rounded-xl bg-warn p-3 text-warn-ink" role="status">
          <span>
            {pending
              ? "Saving…"
              : `Saving "${word(choice.status)}${choice.bed ? ` (${bedWord(choice.bed)})` : ""}" in 5 seconds`}
          </span>
          {!pending && (
            <button type="button" onClick={undo}
              className="min-h-12 rounded-xl bg-warn-ink px-5 font-semibold text-paper transition-transform active:scale-98">
              Undo
            </button>
          )}
        </div>
      )}
      {state?.error && <p className="rounded-xl bg-alert-soft p-3 text-alert" role="alert">{state.error}</p>}

      {likely.length > 0 && (
        <div className="flex flex-col gap-2">
          <h2 className={groupLabel}>Likely next</h2>
          {likely.map((s, i) => bigButton(s, i === 0))}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h2 className={groupLabel}>No change</h2>
        <button type="button" disabled={busy}
          onClick={() => pick({ status: currentStatus, bed: NEEDS_BED_TYPE.includes(currentStatus) ? currentBedType : null })}
          className={`min-h-12 text-left ${outline}`}>
          Still {word(currentStatus).toLowerCase()}
          {NEEDS_BED_TYPE.includes(currentStatus) && currentBedType && ` (${bedWord(currentBedType)})`}{" "}
          <span className="text-ink-soft">· update the time</span>
        </button>
      </div>

      <details className="group rounded-2xl border border-line bg-paper">
        <summary className="flex min-h-12 cursor-pointer items-center justify-between px-4 font-semibold">
          All statuses
          <span className="text-sm font-normal text-ink-soft group-open:hidden">Show</span>
          <span className="hidden text-sm font-normal text-ink-soft group-open:inline">Hide</span>
        </summary>
        <div className="flex flex-col gap-4 border-t border-line p-4">
          {STATUS_GROUPS.map((g) => (
            <div key={g.label} className="flex flex-col gap-2">
              <h3 className={groupLabel}>{g.label}</h3>
              <ul className={g.label === "Bed" ? "flex flex-col divide-y divide-line" : "grid gap-2 sm:grid-cols-2"}>
                {g.statuses.map(row)}
              </ul>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}
