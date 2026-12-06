import { connection } from "next/server";
import { admin } from "@/lib/supabase/admin";

// Called once a day by the Vercel cron job in vercel.json. The free Supabase project pauses after
// 7 days without database activity (it did on 2026-12-05), so this makes one tiny read: a count of
// the 3 wait_assumptions rows. It returns no data, only ok / not ok, so it is safe to leave public.
export async function GET() {
  await connection(); // run on every request, never at build time
  const { count, error } = await admin.from("wait_assumptions").select("bed_type", { count: "exact", head: true });
  if (error) return Response.json({ ok: false }, { status: 503 });
  return Response.json({ ok: true, rows: count });
}
