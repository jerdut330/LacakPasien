import { Suspense } from "react";
import { connection } from "next/server";
import { getTrackInfo } from "@/lib/track";
import { TrackView } from "./track-view";

export default function TrackPage({ params }: { params: Promise<{ token: string }> }) {
  return (
    <main className="mx-auto w-full max-w-md px-4 pb-10 pt-5 text-[1.125rem] lg:max-w-5xl lg:px-6">
      <Suspense fallback={<FamilySkeleton />}>
        <PatientStatus params={params} />
      </Suspense>
    </main>
  );
}

async function PatientStatus({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const { token } = await params;
  const info = await getTrackInfo(token);

  if (!info) {
    return (
      <p className="rounded-2xl border border-line bg-paper p-5 leading-relaxed">
        This link isn’t working. Please ask the ER front desk for a new QR code.
        <br />
        Tautan ini tidak berfungsi. Silakan minta QR code baru di meja depan IGD.
      </p>
    );
  }

  // Server renders the first status; the client view then keeps it live.
  return <TrackView token={token} initial={info} />;
}

// Stable placeholder in the page's own shape while the status loads (no layout jump, no pulsing).
function FamilySkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-5">
      <span className="sr-only">Loading / Memuat</span>
      <div className="flex h-11 items-center justify-between">
        <div className="h-5 w-28 rounded-md bg-line" />
        <div className="h-11 w-24 rounded-full bg-line" />
      </div>
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:gap-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-paper p-5">
          <div className="h-4 w-32 rounded-md bg-line" />
          <div className="h-8 w-3/4 rounded-md bg-line" />
          <div className="h-4 w-full rounded-md bg-line" />
          <div className="h-4 w-5/6 rounded-md bg-line" />
          <div className="mt-2 h-24 rounded-xl bg-mist" />
        </div>
        <div className="h-48 rounded-2xl border border-line bg-paper" />
      </div>
    </div>
  );
}
