"use client";

import { useActionState, useState } from "react";
import { readSentence, saveStatus, type ExtractResult } from "@/app/nurse/action";
import { STATUSES, LOCATIONS, BED_TYPES, NEEDS_BED_TYPE, word } from "@/lib/option";

// Type mode: the nurse types one sentence, the AI fills the fields,
// the nurse checks them and taps Confirm. Nothing is saved before that tap.
export function TypeForm({ patientId }: { patientId: string }) {
  const [sentence, setSentence] = useState("");
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<ExtractResult | null>(null);
  // The sentence the card was made from (the box may be edited afterwards)
  const [readText, setReadText] = useState("");

  async function read(e: React.FormEvent) {
    e.preventDefault();
    if (!sentence.trim() || reading) return;
    setReading(true);
    setResult(null);
    const text = sentence.trim();
    setResult(await readSentence(patientId, text));
    setReadText(text);
    setReading(false);
  }

  return (
    <section className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-4">
      <h2 className="text-lg font-semibold">Type it instead</h2>
      <form onSubmit={read} className="flex flex-col gap-2">
        <label htmlFor="sentence" className="text-sm font-medium text-ink-soft">
          What happened, in one sentence (English or Indonesian)
        </label>
        <textarea
          id="sentence"
          autoComplete="off"
          value={sentence}
          onChange={(e) => setSentence(e.target.value)}
          maxLength={500}
          rows={2}
          placeholder="e.g. waiting ICU bed, in observation, family asked about BPJS"
          className="rounded-xl border border-edge bg-paper p-3"
        />
        <button type="submit" disabled={reading || !sentence.trim()} className="min-h-12 rounded-xl border border-edge bg-paper font-semibold transition-[transform,background-color,border-color] hover:border-care hover:bg-care-soft/40 active:scale-98 disabled:opacity-40 disabled:active:scale-100">
          {reading ? "Reading..." : "Read sentence"}
        </button>
      </form>

      {result && !result.ok && <p className="rounded-xl bg-warn p-3 text-warn-ink">{result.error}</p>}
      {result?.ok && (
        // key: a new reading resets the card's fields
        <ConfirmCard key={JSON.stringify(result.raw) + readText} patientId={patientId} sentence={readText} result={result} />
      )}
    </section>
  );
}

function ConfirmCard({
  patientId,
  sentence,
  result,
}: {
  patientId: string;
  sentence: string;
  result: Extract<ExtractResult, { ok: true }>;
}) {
  const [state, formAction, pending] = useActionState(saveStatus, null);
  const { card, raw } = result;
  const [status, setStatus] = useState(card.status ?? "");
  const check = (f: string) => (card.unsure.includes(f) ? " (check this)" : "");

  return (
    <form action={formAction} className="flex flex-col gap-3 rounded-xl bg-care-soft/50 p-3 [&_label]:flex [&_label]:flex-col [&_label]:gap-1 [&_label]:font-semibold [&_select]:min-h-12 [&_select]:rounded-xl [&_select]:border [&_select]:border-edge [&_select]:bg-paper [&_select]:px-3 [&_select]:font-normal [&_input]:min-h-12 [&_input]:rounded-xl [&_input]:border [&_input]:border-edge [&_input]:bg-paper [&_input]:px-3 [&_input]:font-normal">
      <p className="text-ink-soft">Check before saving. Nothing is saved until you tap Confirm.</p>
      <input type="hidden" name="patient_id" value={patientId} />
      <input type="hidden" name="source" value="typed" />
      <input type="hidden" name="raw_transcript" value={sentence} />
      <input type="hidden" name="llm_output" value={JSON.stringify(raw)} />

      <label>
        Status{check("status")}
        <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} required>
          <option value="">- pick one -</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>{word(s)}</option>
          ))}
        </select>
      </label>

      {NEEDS_BED_TYPE.includes(status) && (
        <label>
          Bed type{check("bed_type")}
          <select name="bed_type" defaultValue={card.bed_type ?? ""} required>
            <option value="">- pick one -</option>
            {BED_TYPES.map((b) => (
              <option key={b} value={b}>{b === "ward" ? "Ward" : b.toUpperCase()}</option>
            ))}
          </select>
        </label>
      )}

      <label>
        Location{check("location")}
        <select name="location" defaultValue={card.location ?? ""}>
          <option value="">-</option>
          {LOCATIONS.map((l) => (
            <option key={l} value={l}>{word(l)}</option>
          ))}
        </select>
      </label>

      <label>
        Note (staff only){check("note")}
        {/* autoComplete off: the browser must never offer another patient's old note here */}
        <input name="notes" defaultValue={card.note ?? ""} maxLength={500} autoComplete="off" />
      </label>

      {state?.error && <p className="rounded-xl bg-alert-soft p-3 text-alert" role="alert">{state.error}</p>}
      <button type="submit" disabled={pending || !status} className="min-h-14 rounded-xl bg-care text-lg font-semibold text-paper transition-[transform,background-color] hover:bg-care-deep active:scale-98 disabled:opacity-40 disabled:active:scale-100">
        {pending ? "Saving..." : "Confirm"}
      </button>
    </form>
  );
}
