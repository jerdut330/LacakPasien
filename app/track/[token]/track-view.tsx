"use client";

import { useEffect, useRef, useState } from "react";
import type { TrackInfo } from "@/lib/track";
import {
  type Lang,
  STATUS_LABEL,
  BED_LABEL,
  LOCATION_LABEL,
  FINAL_STATUSES,
  STALE_MINUTES,
  waitText,
  ago,
} from "@/lib/label";
import { ChatBox } from "./chat-box";
import { Timeline } from "./timeline";

const POLL_MS = 5000;

const T = {
  title: { en: "Patient status", id: "Status pasien" },
  patient: { en: "Patient", id: "Pasien" },
  noUpdate: { en: "No update yet", id: "Belum ada pembaruan" },
  where: { en: "Where", id: "Lokasi" },
  bed: { en: "Bed needed", id: "Tempat tidur" },
  updated: { en: "Last updated", id: "Terakhir diperbarui" },
  wait: { en: "Estimated wait for a bed", id: "Perkiraan waktu tunggu tempat tidur" },
  noEstimate: { en: "No estimate available", id: "Belum ada perkiraan" },
  assumption: {
    en: "The hours come from assumptions, not measured data",
    id: "Angka jam berasal dari asumsi, bukan data yang diukur",
  },
  stale: {
    en: "This update is over an hour old. If you're worried, please ask at the ER nurse station.",
    id: "Pembaruan ini sudah lebih dari satu jam. Jika khawatir, silakan tanyakan di meja perawat IGD.",
  },
  final: {
    en: "This link stops working 3 hours after this status",
    id: "Tautan ini berhenti berfungsi 3 jam setelah status ini",
  },
  live: { en: "Updates automatically", id: "Diperbarui otomatis" },
  changed: { en: "Status updated", id: "Status diperbarui" },
  gone: {
    en: "This link isn't working any more. Please ask the ER front desk.",
    id: "Tautan ini sudah tidak berfungsi. Silakan tanyakan ke meja depan IGD.",
  },
} satisfies Record<string, Record<Lang, string>>;

export function TrackView({ token, initial }: { token: string; initial: TrackInfo }) {
  const [info, setInfo] = useState(initial);
  const [gone, setGone] = useState(false);
  // Screen readers hear one short message when a poll brings a NEW status (not on every poll).
  const [announced, setAnnounced] = useState<string | null>(null);
  const lastStatus = useRef(initial.status);
  const [lang, setLang] = useState<Lang>("en");

  // Live updates: ask the server every few seconds, only while the page is visible.
  useEffect(() => {
    if (gone) return;
    const id = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch(`/track/${token}/status`, { cache: "no-store" });
        if (res.status === 404) return setGone(true);
        if (res.ok) {
          const next: TrackInfo = await res.json();
          if (next.status !== lastStatus.current) {
            lastStatus.current = next.status;
            setAnnounced(next.status);
          }
          setInfo(next);
        }
      } catch {
        // offline for a moment: keep showing the last status
      }
    }, POLL_MS);
    return () => clearInterval(id);
  }, [token, gone]);

  const label = info.status ? STATUS_LABEL[info.status] : null;
  const stale = info.minutesSinceUpdate !== null && info.minutesSinceUpdate > STALE_MINUTES;

  return (
    <div className="flex flex-col gap-5" lang={lang}>
      <header className="flex items-center justify-between">
        <p className="text-lg font-semibold text-care-deep">LacakPasien</p>
        <div className="flex rounded-full border border-line bg-paper p-0.5 text-base" role="group" aria-label="Language">
          {(["en", "id"] as const).map((l) => (
            <button
              key={l}
              onClick={() => setLang(l)}
              aria-pressed={lang === l}
              aria-label={l === "en" ? "English" : "Bahasa Indonesia"}
              lang={l}
              className={`min-h-11 min-w-12 rounded-full px-3 font-semibold ${lang === l ? "bg-care text-paper" : "text-ink-soft"}`}
            >
              {l === "en" ? "EN" : "ID"}
            </button>
          ))}
        </div>
      </header>

      <p role="status" aria-atomic="true" className="sr-only">
        {announced ? `${T.changed[lang]}: ${STATUS_LABEL[announced]?.title[lang] ?? announced}` : ""}
      </p>

      {gone ? (
        <p className="rounded-2xl border border-line bg-paper p-5">{T.gone[lang]}</p>
      ) : (
        // Phone: status, wait, timeline, chat (reading order). Wide screen: status, wait and chat on the
        // left; the journey timeline beside them on the right, so the "parcel tracking" view sits next to the status.
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
          <section className="rounded-2xl border border-line bg-paper p-5 lg:col-start-1" aria-labelledby="status-title">
            <p className="text-ink-soft">
              {T.patient[lang]}: <span className="font-semibold text-ink">{info.firstName}</span>
            </p>
            <h1 id="status-title" className="mt-2 text-[1.75rem] font-semibold leading-tight text-balance">
              {label ? label.title[lang] : T.noUpdate[lang]}
            </h1>
            {label && <p className="mt-2 leading-relaxed">{label.help[lang]}</p>}

            <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 border-t border-line pt-4">
              {info.bedType && (
                <>
                  <dt className="text-ink-soft">{T.bed[lang]}</dt>
                  <dd>{BED_LABEL[info.bedType]?.[lang] ?? info.bedType}</dd>
                </>
              )}
              {info.location && !FINAL_STATUSES.includes(info.status ?? "") && (
                <>
                  <dt className="text-ink-soft">{T.where[lang]}</dt>
                  <dd>{LOCATION_LABEL[info.location]?.[lang] ?? info.location}</dd>
                </>
              )}
              <dt className="text-ink-soft">{T.updated[lang]}</dt>
              <dd className="font-semibold">
                {info.minutesSinceUpdate === null ? "-" : ago(info.minutesSinceUpdate, lang)}
              </dd>
            </dl>

            {stale && (
              <p className="mt-4 rounded-xl bg-warn p-3 leading-snug text-warn-ink" role="status">
                {T.stale[lang]}
              </p>
            )}
            {FINAL_STATUSES.includes(info.status ?? "") && (
              <p className="mt-4 text-ink-soft">{T.final[lang]}</p>
            )}
            <p className="mt-4 flex items-center gap-2 text-sm text-ink-soft">
              <span className="size-2 rounded-full bg-care" aria-hidden="true" />
              {T.live[lang]}
            </p>
          </section>

          {info.status === "waiting_bed" && (
            <section className="rounded-2xl border border-care/30 bg-care-soft/60 p-5 lg:col-start-1">
              <h2 className="font-semibold">{T.wait[lang]}</h2>
              <p className="mt-1 leading-relaxed">{waitText(info.wait, lang) ?? T.noEstimate[lang]}</p>
              <p className="mt-2 text-sm text-ink-soft">{T.assumption[lang]}</p>
            </section>
          )}

          <div className="lg:sticky lg:top-5 lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <Timeline history={info.history ?? []} lang={lang} />
          </div>

          <div className="lg:col-start-1">
            <ChatBox token={token} lang={lang} />
          </div>
        </div>
      )}
    </div>
  );
}
