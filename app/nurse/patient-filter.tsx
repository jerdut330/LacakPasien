"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ago } from "@/lib/label";
import { word } from "@/lib/option";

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
  { key: "bed", label: "Needs bed", test: (r) => BED_STATUSES.includes(r.status) },
  { key: "stale", label: "Stale", test: (r) => r.stale },
];

export function PatientFilter({ rows, children }: { rows: NurseRow[]; children?: ReactNode }) {
  const [stage, setStage] = useState<Stage>("all");
  const [bed, setBed] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const inStage = rows.filter(STAGES.find((s) => s.key === stage)!.test);
  // A name search looks through everyone, so a filter never hides the patient you typed.
  const shown = q
    ? rows.filter((r) => r.name.toLowerCase().includes(q))
    : inStage.filter((r) => stage !== "bed" || !bed || r.bedType === bed);

  // Phone: one column. Wide screen: alert + search + tiles stay in a left column, patients fill the right.
  return (
    <div className="flex flex-col gap-3 lg:grid lg:grid-cols-[22rem_1fr] lg:items-start lg:gap-6">
      <div className="flex flex-col gap-3 lg:sticky lg:top-6">
      {children}
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search by name"
        aria-label="Search patients by name"
        className="min-h-12 rounded-xl border border-edge bg-paper px-3 placeholder:text-ink-soft"
      />

      {!q && (
        <>
          <Chips
            label="Filter patients"
            items={STAGES.map((s) => ({ key: s.key, label: s.label, count: rows.filter(s.test).length }))}
            value={stage}
            onPick={(k) => {
              setStage(k as Stage);
              setBed(null);
            }}
          />
          {stage === "bed" && (
            <Chips
              label="Bed type"
              small
              items={[
                { key: "", label: "Any", count: inStage.length },
                ...BEDS.map((b) => ({ key: b.key, label: b.label, count: inStage.filter((r) => r.bedType === b.key).length })),
              ]}
              value={bed ?? ""}
              onPick={(k) => setBed(k || null)}
            />
          )}
        </>
      )}

      <p className="text-sm text-ink-soft" aria-live="polite">
        {q ? `${shown.length} found in all patients` : `${shown.length} patients, stalest update first`}
      </p>

      </div>

      <div className="flex flex-col gap-2">
      <ul className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
        {shown.map((p) => (
          <li key={p.id}>
            <Link href={`/nurse/${p.id}`} className="flex h-full flex-col gap-0.5 rounded-2xl border border-line bg-paper p-4 hover:border-care">
              <span className="text-lg font-semibold">{p.name}</span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-soft">
                {word(p.status)}
                {p.bedType && BED_STATUSES.includes(p.status) && ` (${p.bedType === "ward" ? "ward" : p.bedType.toUpperCase()})`} ·{" "}
                {ago(p.mins, "en")}
                {p.stale && <b className="rounded-md bg-warn px-1.5 text-sm text-warn-ink">stale</b>}
                {p.familyAsking && <b className="rounded-md bg-alert px-1.5 text-sm text-paper">family asking</b>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length === 0 && (
        <p className="rounded-2xl border border-line bg-paper p-5 text-ink-soft">
          {q ? "No patient with that name in the ER." : "No patients here right now."}
        </p>
      )}
      </div>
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
            className={`flex flex-col items-center justify-center rounded-xl border px-1 leading-tight ${small ? "min-h-12" : "min-h-16"} ${
              on ? "border-care bg-care text-paper" : "border-edge bg-paper text-ink"
            }`}
          >
            <span className={`font-bold tabular-nums ${small ? "text-lg" : "text-2xl"}`}>{it.count}</span>
            <span className={`text-sm ${on ? "text-paper" : "text-ink-soft"}`}>{it.label}</span>
          </button>
        );
      })}
    </div>
  );
}
