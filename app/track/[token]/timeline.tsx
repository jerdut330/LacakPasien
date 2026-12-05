import { type Lang, STATUS_LABEL, clockTime, shortDate } from "@/lib/label";

// Once a bed is needed the next steps are certain, so they are shown ahead.
// Earlier on the path can fork (admitted or sent home), so nothing is guessed.
const BED_PATH = ["waiting_bed", "bed_assigned", "transferring", "moved_inpatient"];

const T = {
  title: { en: "Journey so far", id: "Perjalanan sejauh ini" },
  now: { en: "Now", id: "Sekarang" },
  next: { en: "not yet", id: "belum" },
};

type Step = { status: string; at: string | null; state: "done" | "now" | "next" };

export function Timeline({ history, lang }: { history: { status: string; at: string }[]; lang: Lang }) {
  if (history.length === 0) return null;

  const current = history.at(-1)!.status;
  const ahead = BED_PATH.includes(current) ? BED_PATH.slice(BED_PATH.indexOf(current) + 1) : [];
  const steps: Step[] = [
    ...history.map((h, i): Step => ({ ...h, state: i === history.length - 1 ? "now" : "done" })),
    ...ahead.map((status): Step => ({ status, at: null, state: "next" })),
  ];

  return (
    <section className="rounded-2xl border border-line bg-paper p-5" aria-labelledby="timeline-title">
      <h2 id="timeline-title" className="font-semibold">{T.title[lang]}</h2>
      <ol className="mt-4">
        {steps.map((s, i) => {
          const prev = steps[i - 1];
          const newDay = s.at && (!prev?.at || shortDate(prev.at, lang) !== shortDate(s.at, lang));
          const last = i === steps.length - 1;
          return (
            <li key={`${s.status}-${i}`} className="grid grid-cols-[3.25rem_1.5rem_1fr] gap-x-2" aria-current={s.state === "now" ? "step" : undefined}>
              {/* time column */}
              <div className="pt-0.5 text-right text-base leading-tight text-ink-soft">
                {s.at && (
                  <>
                    <time dateTime={s.at} className={s.state === "now" ? "font-semibold text-ink" : ""}>
                      {clockTime(s.at)}
                    </time>
                    {newDay && <span className="block text-sm">{shortDate(s.at, lang)}</span>}
                  </>
                )}
              </div>
              {/* dot and line */}
              <div className="flex flex-col items-center" aria-hidden="true">
                <span
                  className={`mt-1 size-3.5 shrink-0 rounded-full border-2 ${
                    s.state === "next" ? "border-edge bg-paper" : "border-care bg-care"
                  } ${s.state === "now" ? "halo" : ""}`}
                />
                {!last && (
                  <span
                    className={`my-1 w-0.5 grow ${
                      steps[i + 1].state === "next" ? "border-l-2 border-dashed border-line" : "bg-care"
                    }`}
                  />
                )}
              </div>
              {/* label */}
              <div className={last ? "" : "pb-5"}>
                <p
                  className={`leading-snug ${
                    s.state === "now" ? "text-[1.125rem] font-semibold text-care-deep" : s.state === "next" ? "text-ink-soft" : ""
                  }`}
                >
                  {STATUS_LABEL[s.status]?.title[lang] ?? s.status}
                  {s.state === "now" && <span className="sr-only"> ({T.now[lang]})</span>}
                  {s.state === "next" && <span className="sr-only"> ({T.next[lang]})</span>}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
