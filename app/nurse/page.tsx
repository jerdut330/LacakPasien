import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/action";
import { minutesSince } from "@/lib/time";
import { ago, STALE_MINUTES } from "@/lib/label";
import Link from "next/link";
import { PatientFilter, type NurseRow } from "./patient-filter";
import { FILTER_COOKIE } from "@/lib/option";
import { Logo } from "@/app/logo";

type PatientRow = {
  patient_id: string;
  status: string;
  bed_type: string | null;
  last_updated: string;
  patients: { name: string } | null;
};

export default function NursePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4 lg:max-w-6xl lg:p-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <Logo className="mb-2" />
          <h1 className="text-2xl font-semibold">Patients in the ER</h1>
          <Suspense fallback={<p className="text-ink-soft">Loading...</p>}>
            <Greeting />
          </Suspense>
        </div>
        <form action={logout}>
          <button type="submit" className="min-h-10 whitespace-nowrap rounded-xl px-2 text-ink-soft underline underline-offset-4">
            Log out
          </button>
        </form>
      </header>

      <Suspense fallback={<ListSkeleton />}>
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

  return <p className="text-ink-soft">Signed in as {worker?.name}</p>;
}

async function PatientList() {
  await connection();
  const supabase = await createClient();

  const { data: patients } = await supabase
    .from("patient_current")
    .select("patient_id, status, bed_type, last_updated, patients(name)")
    .not("status", "in", "(moved_inpatient,discharged,referred)")
    .order("last_updated", { ascending: true })
    .overrideTypes<PatientRow[], { merge: false }>();

  if (!patients || patients.length === 0) {
    return <p className="rounded-2xl border border-line bg-paper p-5">No patients in the ER right now</p>;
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

  const rows: NurseRow[] = patients.map((p) => {
    const mins = minutesSince(p.last_updated) ?? 0;
    return {
      id: p.patient_id,
      name: p.patients?.name ?? "",
      status: p.status,
      bedType: p.bed_type,
      mins,
      stale: mins > STALE_MINUTES,
      familyAsking: hasAlert.has(p.patient_id),
    };
  });

  // On a wide screen the alert sits in the left column above the filter (PatientFilter places it).
  return (
    <PatientFilter rows={rows} saved={(await cookies()).get(FILTER_COOKIE)?.value}>
      {open.length > 0 && (
        <section className="flex flex-col gap-3 rounded-2xl border-2 border-alert bg-alert-soft p-4 text-ink" role="alert">
          <h2 className="font-semibold text-alert">Family wants to talk to staff ({open.length})</h2>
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
    </PatientFilter>
  );
}

// Stable placeholder in the list's own shape while patients load (no layout jump, no pulsing).
function ListSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-4">
      <span className="sr-only">Loading patients</span>
      <div className="flex flex-col gap-3 lg:flex-row lg:gap-4">
        <div className="h-12 rounded-xl border border-line bg-paper lg:flex-1" />
        <div className="grid grid-cols-4 gap-2 lg:w-120">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-16 rounded-xl border border-line bg-paper" />
          ))}
        </div>
      </div>
      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-24 rounded-2xl border border-line bg-paper" />
        ))}
      </div>
    </div>
  );
}
