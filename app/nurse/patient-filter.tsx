"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ago } from "@/lib/label";
import { word, FILTER_COOKIE } from "@/lib/option";

// One row, worked out on the server (times there, so the lint purity rule is happy).
export type NurseRow = {
  id: string;
  name: string;
  status: string;
  bedType: string | null;
  mins: number;
  stale: boolean;
  familyAsking: boolean;
};

// "Admitted": the doctor decided to admit, and the patient is still in the ER until they reach the ward
// (waiting for a bed, bed assigned, moving). They leave this group at "Moved to ward".
const BED_STATUSES = ["waiting_bed", "bed_assigned", "transferring"];
const BEDS = [
  { key: "ward", label: "Ward" },
  { key: "hcu", label: "HCU" },
  { key: "icu", label: "ICU" },
] as const;

type Stage = "all" | "treatment" | "bed" | "stale";
const STAGES: { key: Stage; label: string; test: (r: NurseRow) => boolean }[] = [
  { key: "all", label: "All", test: () => true },
  { key: "treatment", label: "Treatment", test: (r) => !BED_STATUSES.includes(r.status) },
  { key: "bed", label: "Admitted", test: (r) => BED_STATUSES.includes(r.status) },
  { key: "stale", label: "Stale", test: (r) => r.stale },
];

// The chosen tile is kept in a cookie, so it survives opening a patient and saving
// (saving sends the nurse back to /nurse). The server reads it and passes it in as `saved`.
export function parseFilter(value: string | undefined): { stage: Stage; bed: string | null } {
  const [s, b] = (value ?? "").split("|");
  const stage = (["all", "treatment", "bed", "stale"] as const).find((x) => x === s) ?? "all";
  const bed = stage === "bed" && ["ward", "hcu", "icu"].includes(b) ? b : null;
  return { stage, bed };
}
function remember(stage: Stage, bed: string | null) {
  document.cookie = `${FILTER_COOKIE}=${stage}|${bed ?? ""}; path=/; max-age=43200; samesite=lax`;
}

export function PatientFilter({ rows, saved, children }: { rows: NurseRow[]; saved?: string; children?: ReactNode }) {
  const start = parseFilter(saved);
  const [stage, setStage] = useState<Stage>(start.stage);
  const [bed, setBed] = useState<string | null>(start.bed);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const inStage = rows.filter(STAGES.find((s) => s.key === stage)!.test);
  // A name search looks through everyone, so a filter never hides the patient you typed.
  const shown = q
    ? rows.filter((r) => r.name.toLowerCase().includes(q))
    : inStage.filter((r) => stage !== "bed" || !bed || r.bedType === bed);

  // Phone: one column. Wide screen: alert full width, then search and tiles in one bar, patients in a grid.
  return (
    <div className="flex flex-col gap-4">
      {children}

      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-4">
        <div className="flex flex-col gap-2 lg:flex-1">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name"
            aria-label="Search patients by name"
            className="min-h-12 rounded-xl border border-edge bg-paper px-3 placeholder:text-ink-soft"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-ink-soft" aria-live="polite">
              {q ? `${shown.length} found in all patients` : `${shown.length} patients, stalest update first`}
            </p>
            {!q && stage === "bed" && (
              // Second-level filter: small and inline, so it never looks like another row of tiles.
              <div role="group" aria-label="Bed type" className="flex items-center gap-1 text-sm">
                <span className="mr-1 text-ink-soft">Bed</span>
                {[{ key: "", label: "All" }, ...BEDS].map((b) => {
                  const on = (bed ?? "") === b.key;
                  const n = b.key ? inStage.filter((r) => r.bedType === b.key).length : inStage.length;
                  return (
                    <button key={b.key} type="button" aria-pressed={on} onClick={() => { setBed(b.key || null); remember(stage, b.key || null); }}
                      className={`min-h-11 rounded-lg px-2.5 font-medium transition-colors ${
                        on ? "bg-ink text-paper" : "text-ink hover:bg-care-soft"
                      }`}>
                      {b.label} <span className={`tabular-nums ${on ? "text-paper/80" : "text-ink-soft"}`}>{n}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {!q && (
          <div className="flex flex-col gap-2 lg:w-120">
            <Chips
              label="Filter patients"
              items={STAGES.map((s) => ({ key: s.key, label: s.label, count: rows.filter(s.test).length }))}
              value={stage}
              onPick={(k) => {
                remember(k as Stage, null);
                setStage(k as Stage);
                setBed(null);
              }}
            />
          </div>
        )}
      </div>

      <ul className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <li key={p.id}>
            <Link
              href={`/nurse/${p.id}`}
              className="flex h-full flex-col gap-1 rounded-2xl border border-line bg-paper p-4 transition-colors hover:border-care"
            >
              <span className="flex items-baseline justify-between gap-2">
                <span className="text-lg font-semibold">{p.name}</span>
                {p.familyAsking && (
                  <b className="shrink-0 rounded-md bg-alert px-1.5 text-sm font-medium text-paper">family asking</b>
                )}
              </span>
              <span className="flex flex-wrap items-center gap-x-2 text-ink-soft">
                {word(p.status)}
                {p.bedType && BED_STATUSES.includes(p.status) && ` (${p.bedType === "ward" ? "ward" : p.bedType.toUpperCase()})`}
              </span>
              <span className={`flex items-center gap-1.5 text-sm ${p.stale ? "font-medium text-warn-ink" : "text-ink-soft"}`}>
                {p.stale && <span className="size-1.5 rounded-full bg-warn-ink" aria-hidden="true" />}
                {ago(p.mins, "en")}
                {p.stale && " · stale"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length === 0 && (
        <p className="rounded-2xl border border-line bg-paper p-5 text-ink-soft">
          {q ? "No patient with that name in the ER" : "No patients here right now"}
        </p>
      )}
    </div>
  );
}

function Chips({
  label,
  items,
  value,
  onPick,
  small = false,
}: {
  label: string;
  items: { key: string; label: string; count: number }[];
  value: string;
  onPick: (key: string) => void;
  small?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-4 gap-2">
      {items.map((it) => {
        const on = it.key === value;
        return (
          <button
            key={it.key}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(it.key)}
            className={`flex flex-col items-center justify-center rounded-xl border px-1 leading-tight transition-colors ${small ? "min-h-12" : "min-h-16"} ${
              on ? "border-care bg-care text-paper" : "border-edge bg-paper text-ink"
            }`}
          >
            <span className={`font-semibold tabular-nums ${small ? "text-lg" : "text-2xl"}`}>{it.count}</span>
            <span className={`text-sm ${on ? "text-paper" : "text-ink-soft"}`}>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
