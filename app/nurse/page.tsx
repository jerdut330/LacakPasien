import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/action";
import { minutesSince } from "@/lib/time";
import { ago, STALE_MINUTES } from "@/lib/label";
import { word } from "@/lib/option";
import Link from "next/link";

type PatientRow = {
  patient_id: string;
  status: string;
  location: string | null;
  last_updated: string;
  patients: { name: string } | null;
};

export default function NursePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Patients in the ER</h1>
          <Suspense fallback={<p className="text-ink-soft">Loading...</p>}>
            <Greeting />
          </Suspense>
        </div>
        <form action={logout}>
          <button type="submit" className="min-h-10 whitespace-nowrap rounded-lg px-2 text-ink-soft underline underline-offset-4">
            Log out
          </button>
        </form>
      </header>

      <Suspense fallback={<p className="text-ink-soft">Loading patients...</p>}>
        <PatientList />
      </Suspense>
    </main>
  );
}

async function Greeting() {
    await connection();
  const supabase = await createClient();

  // 1. Who is logged in?
  const { data } = await supabase.auth.getUser();
  if (!data.user) redirect("/login");

  // 2. Get their name
  const { data: worker } = await supabase
    .from("workers")
    .select("name")
    .eq("id", data.user.id)
    .single();

  return <p className="text-ink-soft">Hello, {worker?.name}. Stalest updates first.</p>;
}

async function PatientList() {
  await connection();
  const supabase = await createClient();

  const { data: patients } = await supabase
    .from("patient_current")
    .select("patient_id, status, location, last_updated, patients(name)")
    .not("status", "in", "(moved_inpatient,discharged,referred)")
    .order("last_updated", { ascending: true })
    .overrideTypes<PatientRow[], { merge: false }>();

  if (!patients || patients.length === 0) {
    return <p className="rounded-2xl border border-line bg-paper p-5">No patients in the ER right now.</p>;
  }

  // "Needs a human" alerts: family questions the chatbot escalated. One stays open
  // until a nurse saves a newer status for that patient (the table is append-only).
  const { data: escalations } = await supabase
    .from("escalations")
    .select("id, patient_id, question, created_at")
    .in("patient_id", patients.map((p) => p.patient_id))
    .order("created_at", { ascending: false });

  const byId = new Map(patients.map((p) => [p.patient_id, p]));
  const open = (escalations ?? []).filter((e) => {
    const p = byId.get(e.patient_id);
    return p && new Date(e.created_at) > new Date(p.last_updated);
  });
  const hasAlert = new Set(open.map((e) => e.patient_id));

  return (
    <>
      {open.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border-2 border-alert bg-alert-soft p-4 text-ink" role="alert">
          <h2 className="font-bold text-alert">Family wants to talk to staff ({open.length})</h2>
          <ul className="flex flex-col gap-2">
            {open.map((e) => (
              <li key={e.id}>
                <Link href={`/nurse/${e.patient_id}`} className="flex flex-col rounded-xl bg-paper p-3">
                  <span className="font-semibold">
                    {byId.get(e.patient_id)?.patients?.name} · {ago(minutesSince(e.created_at) ?? 0, "en")}
                  </span>
                  <span className="text-ink-soft">&ldquo;{e.question}&rdquo;</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-sm text-ink-soft">Clears when you save a new status for the patient (&ldquo;still …&rdquo; works too).</p>
        </section>
      )}
      <PatientRows patients={patients} hasAlert={hasAlert} />
    </>
  );
}

function PatientRows({ patients, hasAlert }: { patients: PatientRow[]; hasAlert: Set<string> }) {
  return (
    <ul className="flex flex-col gap-2">
      {patients.map((p) => {
        const mins = minutesSince(p.last_updated) ?? 0;
        return (
          <li key={p.patient_id}>
            <Link href={`/nurse/${p.patient_id}`} className="flex flex-col gap-0.5 rounded-2xl border border-line bg-paper p-4 hover:border-care">
              <span className="text-lg font-semibold">{p.patients?.name}</span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-soft">
                {word(p.status)} · {ago(mins, "en")}
                {mins > STALE_MINUTES && <b className="rounded-md bg-warn px-1.5 text-sm text-warn-ink">stale</b>}
                {hasAlert.has(p.patient_id) && <b className="rounded-md bg-alert px-1.5 text-sm text-paper">family asking</b>}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}