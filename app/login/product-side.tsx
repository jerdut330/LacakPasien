import { Timeline } from "@/app/track/[token]/timeline";

// Desktop-only left half of the login page: what LacakPasien is, for anyone who lands here first
// (judges included). The timeline is the real family-page component fed with a made-up example,
// not patient data.
const EXAMPLE = [
  { status: "registered", at: "2026-12-06T02:12:00Z" },
  { status: "in_triage", at: "2026-12-06T02:20:00Z" },
  { status: "waiting_doctor", at: "2026-12-06T02:48:00Z" },
  { status: "being_treated", at: "2026-12-06T03:15:00Z" },
  { status: "waiting_results", at: "2026-12-06T04:02:00Z" },
  { status: "waiting_bed", at: "2026-12-06T04:40:00Z" },
];

export function ProductSide() {
  return (
    <aside className="hidden flex-col gap-6 lg:flex">
      <p className="text-lg font-semibold text-care-deep">LacakPasien</p>
      <div className="flex max-w-lg flex-col gap-3">
        <h2 className="text-3xl font-semibold leading-tight text-balance">
          Live ER status for families, kept current by nurses in one tap
        </h2>
        <p className="leading-relaxed text-ink-soft">
          Families scan a QR code at the ER desk and follow their patient&apos;s journey, see an estimated bed wait, and
          ask questions in English or Bahasa Indonesia. Nurses and managers sign in here.
        </p>
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <p className="text-sm text-ink-soft">Example of what a family sees (made-up data)</p>
        <Timeline history={EXAMPLE} lang="en" />
      </div>
    </aside>
  );
}
