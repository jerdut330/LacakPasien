import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatusForm } from "./status-form";
import { TypeForm } from "./type-form";
import { word } from "@/lib/option";

type PatientDetailRow = {
  patient_id: string;
  status: string;
  location: string | null;
  bed_type: string | null;
  patients: { name: string; qr_token: string } | null;
};

export default function PatientPage({ params }: { params: Promise<{ patientId: string }> }) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-4 lg:max-w-5xl lg:p-6">
      <Link href="/nurse" className="flex min-h-10 items-center self-start text-ink-soft underline underline-offset-4">
        ← Back to list
      </Link>
      <Suspense fallback={<p className="text-ink-soft">Loading...</p>}>
        <PatientDetail params={params} />
      </Suspense>
    </main>
  );
}

async function PatientDetail({ params }: { params: Promise<{ patientId: string }> }) {
  await connection();
  const { patientId } = await params;
  const supabase = await createClient();

  const { data: patient } = await supabase
    .from("patient_current")
    .select("patient_id, status, location, bed_type, patients(name, qr_token)")
    .eq("patient_id", patientId)
    .maybeSingle()
    .overrideTypes<PatientDetailRow, { merge: false }>();

  if (!patient) notFound();

  // Family link from the address this page was opened on, so it works on localhost and when deployed.
  const h = await headers();
  const familyUrl = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}/track/${patient.patients?.qr_token}`;
  const qrSvg = await QRCode.toString(familyUrl, { type: "svg", margin: 1 });

  return (
    // Wide screen: name + tap buttons left, type mode + QR right.
    <section className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
      <div className="flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold">{patient.patients?.name}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-ink-soft">
          <span className="size-2 rounded-full bg-care" aria-hidden="true" />
          Now: <b className="font-semibold text-ink">{word(patient.status)}</b>
          {patient.bed_type && ` · ${patient.bed_type === "ward" ? "Ward" : patient.bed_type.toUpperCase()} bed`}
          {patient.location && ` · ${word(patient.location)}`}
        </p>
      </div>
      <StatusForm
        patientId={patient.patient_id}
        currentStatus={patient.status}
        currentLocation={patient.location}
        currentBedType={patient.bed_type}
      />
      </div>
      <div className="flex flex-col gap-4">
      <TypeForm patientId={patient.patient_id} />
      <details className="rounded-2xl border border-line bg-paper p-4">
        <summary className="cursor-pointer font-semibold">Family link (QR code)</summary>
        {/* SVG made by the qrcode package from our own URL, not from user input */}
        <div
          className="mt-3 w-48 bg-white"
          role="img"
          aria-label="QR code for the family page"
          dangerouslySetInnerHTML={{ __html: qrSvg }}
        />
        <p className="mt-2 break-all text-sm text-ink-soft">{familyUrl}</p>
      </details>
      </div>
    </section>
  );
}