# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands
- `npm run dev`: dev server on http://localhost:3000 (Turbopack)
- `npm run build`: production build (also the type check)
- `npm run lint`: ESLint (flat config, `eslint-config-next`)
- `npm test` (= `node --test tests/`): unit tests for the wait-time maths (`lib/wait-math.ts`) and its family sentence (`waitText`), no database, no AI; Node 22.6+ runs the .ts imports directly (a harmless MODULE_TYPELESS warning shows; do not add "type": "module" to package.json for it). The AI tests are the two experiment scripts below (results in `tests/results/`, each hand check in a `-review.md` next to its JSON).
- `node --env-file=.env.local scripts/chatbot-experiment.mjs [T01 F04 ...]`: runs the chatbot test cases (all, or the given ids) through Gemini with `prompts/chatbot.md` + `prompts/chatbot.config.json`, saves `tests/results/chatbot-<time>.json`. `pass` checks only the action; 503/timeouts are counted as errors, not fails; `must_include` / `must_not` are checked by hand. A full run is 121 calls (~15 min): mind the free-tier daily limit and don't pipe it through `tail` (hides progress).
- `tests/chatbot-questions.*`: chatbot test cases, 62 since Dec 5 (same cases in `.md`, `.txt` and `.json`; the script reads the JSON). Per case: `expected` answer/refuse/escalate, `must_include`, `must_not`, `question` with `en`/`id` keys or one `mixed` key, optional `updatedMinutesAgo` (default from config), and `author: "claude-draft"` on the 32 cases Claude Code drafted. Id letters: T typical, C confusing, F refuse/failure, E asks for a person (escalate), M mixed EN/ID.
- `node --env-file=.env.local scripts/extract-experiment.mjs [E01 E13 ...]`: runs type-mode sentences from `tests/extraction-sentences.json` through `prompts/extract.md` + `prompts/extract.config.json`, scores status/bed_type/location by exact match (null = not stated) and note only as present/absent; saves `tests/results/extract-<time>.json`.
- Model settings (model, fallbackModel, temperature, timeouts, delays) live in `prompts/*.config.json`, never in code.

Env vars: copy `.env.example` to `.env.local` (gitignored) and fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`.

`README.md`: first draft written Dec 6 from BUILD_LOG and the test reviews (TODOs: video link, team, what the developer did, friend credit; the user trial was skipped on Dec 7 and is listed as a limit). Every number in it must come from BUILD_LOG. `FRONTEND.md`: handoff for the friend doing frontend styling (allowed files, do-not-touch list, freeze Dec 7 evening). `tests/trial.md`: the tap-vs-type user trial sheet.

Live: https://lacak-pasien.vercel.app (Vercel Hobby, deploys from GitHub `main` on every push; 4 env vars set in the Vercel dashboard). `vercel.json` has a classic daily Vercel Cron Job (20:00 UTC = 03:00 Jakarta) that calls `app/api/keep-alive/route.ts` (one count of `wait_assumptions`, returns `{ok}` only) so the free Supabase project doesn't pause after 7 days without use (it did once, Dec 5: its address stops resolving and every page says "link isn't working"). It replaced a "schedules" entry (Dec 5) that could not be found or checked in the Hobby dashboard; Hobby keeps runtime logs only about an hour, there is no dashboard page for it on Hobby. Visible second net: `.github/workflows/keep-alive.yml` (GitHub Actions, daily 21:00 UTC, "Run workflow" button, fails unless the route answers ok). The Vercel CLI is not installed; the developer uses the dashboard.

## Code architecture
- Next.js 16 with `cacheComponents` and `partialPrefetching` on (`next.config.ts`; `experimental.agentFeedback` is also on, leave it). Tailwind v4 is loaded via a Turbopack CSS rule, not PostCSS. Import alias `@/*` = repo root. `/` redirects to `/login` (families only ever arrive via a QR link). `allowedDevOrigins` holds the dev PC's LAN IP for phone QR tests; update it if the IP changes.
- `proxy.ts` (Next 16's replacement for `middleware.ts`) refreshes the Supabase login cookie and redirects logged-out users from `/nurse/*` and `/manage/*` to `/login`. Its matcher covers only `/nurse`, `/manage` and `/login`; `/track` skips it on purpose.
- Three Supabase clients in `lib/supabase/`, pick by context:
  - `client.ts`: browser, anon key + user session (nurse/management UI).
  - `server.ts`: server components/actions/routes, anon key + cookie session, so RLS applies as the logged-in worker.
  - `admin.ts`: service role, `server-only`, bypasses RLS. Only for the family page and chatbot routes, after validating `qr_token`.
- Where things live (the developer uses singular file names; keep that style):
  - `app/login/action.ts`: `login` (useActionState; nurse -> `/nurse`, management -> `/manage`, anyone else is signed out) and `logout` server actions. One shared "Staff login" page.
  - `app/nurse/page.tsx`: greeting, red "Family wants to talk to staff" box (open escalations), then `patient-filter.tsx` (client): name search over all patients, tiles with counts (All / Treatment / Admitted / Stale; bed-type tiles under Admitted (waiting for bed, bed assigned, moving)), rows stalest first with "stale" and "family asking" tags. The server prepares the rows (minutes, stale, alert) so the client does no time maths. The chosen tile is kept in the `nurse_filter` cookie (written in the browser, read by the page on the server), so it survives opening a patient and saving. An escalation is open while it is newer than the patient's latest status update, so any new status (even "still <status>") clears it; no update policy, the table stays append-only.
  - `app/manage/page.tsx`: read-only overview (waiting per bed type, average boarding time = first `waiting_bed` -> `moved_inpatient`, 10 longest waits flagged > 4 h, stale updates). Nurses can open it too. Plain code, no AI. Reads up to Supabase's default 1000-row limit (165 rows on Nov 28).
  - `app/nurse/[patientId]/page.tsx` + `status-form.tsx` (client tap mode: `LIKELY_NEXT` from `lib/option.ts` first, one button per bed type for bed statuses, saves after a 5 s Undo window so rows are never deleted) + `app/nurse/action.ts` (`saveStatus`: inserts a new row, `source` manual or typed; `readSentence`: type-mode extraction, saves nothing). Type mode UI: `type-form.tsx` (sentence -> confirm card -> `saveStatus` with `raw_transcript` + `llm_output`).
  - `app/track/[token]/page.tsx` -> `lib/track.ts` (`getTrackInfo`): the only place family data is read with the admin client; returns first name + status fields + `history` (status and start time per step, repeats merged), never notes; null for unknown or expired tokens.
  - Family page: `page.tsx` renders the first status on the server, then `track-view.tsx` (client) polls `status/route.ts` (GET) every 5 s while visible, has the EN/ID switch (sets `lang` on the content) and the stale warning (`STALE_MINUTES`); `timeline.tsx` draws "Journey so far" from `history` (times in Asia/Jakarta via `clockTime`/`shortDate` so server and browser agree; on the bed path the remaining steps show as hollow dots). Family words live in `lib/label.ts` (status/bed/location labels, `waitText`); `resus` is shown as "Treatment area" on purpose.
  - `lib/wait.ts` (`getWaitEstimate`): reads the assumption and the queue from the database, then calls `estimateWait` in `lib/wait-math.ts` (plain code, tested by `npm test`): assumption range minus time waited, "longer than usual" within 60 min of the max, patients ahead as context. `getTrackInfo` includes it as `wait`.
  - Family chat: `app/track/[token]/chat-box.tsx` (client) -> `chat/route.ts` (POST, checks token via `getTrackInfo`, max 20 questions per token in memory: not reliable on Vercel's several short-lived instances; a README limit) -> `lib/chatbot.ts` (`askChatbot`; sends status fields only, keeps only FAQ ids that exist). When the action is `escalate`, the route calls `lib/escalation.ts` (`saveEscalation`: looks up the patient id by token server-side, so the id never enters `TrackInfo`, which goes to the browser).
  - `lib/gemini.ts` (`generateJson`): the one Gemini caller; loads `prompts/<name>.md` + `.config.json`, retries the main model once after a 503, then the fallback. `lib/extract.ts` (`extractStatus`) and `lib/chatbot.ts` use it. Keep `scripts/*-experiment.mjs` in sync with them (same prompt, schema, retry, and the same `ago()` text as `lib/label.ts`), since their results stand for the app.
  - `lib/option.ts`: STATUSES / LOCATIONS / BED_TYPES / NEEDS_BED_TYPE, mirroring the DB enums. Keep in sync with `001_lacakpasien_schema.sql`.
  - `lib/time.ts`: `minutesSince()`.
- Patterns that bite in this setup:
  - Anything that reads cookies, params or the current time renders inside `<Suspense>`, and the async component starts with `await connection()`. Without it, Supabase auth's internal `Date.now()` triggers a "blocking-prerender-current-time" error (partial prefetching resolves cookies during prerender).
  - Lint rule `react-hooks/purity` rejects `Date.now()` inside components: compute times in `lib/` (e.g. `minutesSince`).
  - A `"use server"` file may export only async functions (types are fine). Shared constants go in a normal module.
  - No generated DB types: embedded selects like `patients(name)` are mistyped as arrays, so add `.overrideTypes<Row[], { merge: false }>()` with a local row type.
- Tooling quirk: don't run `npm run build` while `npm run dev` is running: both use `.next`, and the dev server then serves stale code (seen 2026-11-26). Stop dev first, or type-check with `npx tsc --noEmit`.
- Tooling quirk: when the built-in browser pane is hidden, React 19 never swaps Suspense fallbacks (no animation frames), so pages look stuck on "Loading...". Verify with `curl` or ask the developer to show the pane.

# LacakPasien ("TrackPatient")

Hackathon entry for AI OpenBuild (Devpost). Deadline: submit by Dec 9 evening (hard deadline Dec 11 11:45 AM Jakarta time).

A package-tracking-style web app that shows families the live status of a patient in the ER.
- Nurse update, two modes (the nurse picks whichever fits the moment; voice was dropped as the main input because it is too slow in a hectic ER):
  - Tap mode (fast, default): patient list (stalest first) -> big status buttons, likely next status first. Ask bed_type only when needed, location defaults to the last one, note optional. One tap saves, with a ~5s Undo. `source = manual`.
  - Type mode (complex situations): nurse types one sentence (EN or ID), e.g. "waiting ICU bed, in observation, family asked about BPJS" -> LLM extracts 4 fields (status, bed_type, location, note) -> confirm card -> nurse edits if needed and taps Confirm. Nothing is saved without the tap. `source = typed`.
  - Voice (bonus, only if time after the feature freeze): speech-to-text feeding the same extractor. `source = voice`.
- Family scans a QR code -> opens /track/[token] -> sees status, wait-time range with explanation, "last updated X min ago". Updates live.
- Family chatbot answers ONLY from that patient's current status + the FAQ table. Refuses medical questions and other patients' data. Every answer shows its sources (which status update and how old it is, which FAQ entries).
- Stretch (BUILT Nov 28): "needs a human" alert. The chatbot classifies each question as answer / refuse / escalate; escalations are saved to `escalations` (006) by the chat route via the admin client and show on the nurse page. anon has no access.
- Wait-time estimate: plain code computes a RANGE from wait_assumptions + patients ahead for the same bed type; the LLM only writes the explanation. Show "no estimate available" when data is missing.
- Management page (build last): read-only. Patients waiting per bed type, longest waits (flag > 4 hours), stale updates, average boarding time.

## Stack
Next.js (App Router) + Supabase (Postgres, auth, realtime) + an LLM (free tier; check its rate limits) + QR codes. Speech-to-text only for the voice bonus.
Rules: no paid service required; the live demo must work without anyone's personal keys; no secrets in the repo.

## Database (already created in Supabase, do not recreate)
SQL files in `supabase/`: `001_lacakpasien_schema.sql`, `002_seed_faq.sql`, `003_seed_patients.sql`, `004_faq_fixes.sql` (FAQ edits from the chatbot hand check), `005_typed_source.sql`, `006_escalations.sql` (run Nov 28; escalations: patient_id, question, reply, created_at; workers read, no insert policy, anon revoked). New migrations take the next free number.

Enums:
- bed_type: ward, hcu, icu
- er_location: waiting_area, triage, resus, treatment, observation, radiology_ct, lab, moving
- patient_status: registered, in_triage, waiting_doctor, being_treated, waiting_results, waiting_bed, bed_assigned, transferring, moved_inpatient, discharged, referred, speak_to_staff
  - Final statuses: moved_inpatient, discharged, referred
- worker_role: nurse, management
- update_source: voice, manual, typed (`typed` added by `005_typed_source.sql`).

Tables:
- workers (id = auth.users.id, name, role)
- patients (id, name, qr_token unique, arrived_at, token_expires_at). One row = one ER visit (no admissions table, on purpose).
- status_updates (id, patient_id, status, bed_type, location, notes, source, raw_transcript, llm_output jsonb, updated_by -> workers, created_at). APPEND-ONLY: every update is a new row; never update old rows. Check constraint: bed_type required for waiting_bed, bed_assigned, moved_inpatient.
  - llm_output = what the LLM extracted BEFORE the nurse edited it. The columns hold the confirmed values. Comparing them = field accuracy metric. Always fill raw_transcript (typed text or speech transcript) + llm_output for typed and voice updates.
- faq (id, question, answer, language 'id'|'en', topic). 20 topics x 2 languages, 42 rows after 004 (bpjs has 2 questions per language). Fictional hospital.
- wait_assumptions (bed_type, min_minutes, max_minutes). PLACEHOLDER numbers: label as assumptions in the UI and README.
- View patient_current (security_invoker): latest status per patient + minutes_waiting_for_bed.
- Trigger: inserting a final status sets patients.token_expires_at = created_at + 3 hours.

Security (RLS is on):
- Logged-in workers (nurse or management) can read all tables.
- Only nurses can insert patients and status_updates, and updated_by must equal auth.uid().
- anon has NO access. The family page and chatbot must go through a Next.js server route that validates qr_token (and rejects expired tokens) and uses the service role key server-side only. Never expose the service role key to the client. Never open anon read policies.
- Family live updates: poll the server route (~5s) or use Supabase Broadcast on a channel named by the token. Do not use Postgres Changes with anon.

Demo accounts: nurse@lacakpasien.test (Sarah Cooper, nurse), manager@lacakpasien.test (Clark Kent, management).
Reseed patients: `truncate public.patients cascade;` then run 003 again (times are relative to now(); reseed before recording the demo).

## Safety rules (from the brief)
- Status always from the fixed enum; the app never diagnoses.
- The app never shows deterioration or death statuses; "speak_to_staff" covers anything that needs an in-person talk.
- Chatbot: no medical advice, no other patients' data, resist prompt injection.
- Show uncertainty; flag stale updates.
- Synthetic data only. Fictional hospital.

## International judges
English-first UI with a Bahasa Indonesia option. Type mode and the chatbot work in both languages (and mixed EN/ID). Explain BPJS as "Indonesia's national health insurance" and HCU as "high-care (step-down) bed, one level below ICU".

## Hackathon judging & rules
- Judging: AI Integration & Technical Execution 30%, Originality & Problem Framing 25%, Usefulness & UX 25%, Testing & Communication 20%. Ties go to AI first, then originality.
- AI must play a meaningful role. Keep LLM prompts and model settings in files in the repo, not buried in code.
- Never claim performance we have not measured: every number in the README comes from our own tests. State model limitations.
- Disclose AI-generated components (Claude Code was used as a guide/helper), credit all sources, and explain what the developer built.
- Keep `BUILD_LOG.md`: date, decision, why, prompts/model config, data sources, test results.
- Before submitting: demo link works, screenshots show the real prototype, credits complete, no secrets, fallback video (the free LLM tier may fail during judging).

## Plan
- DONE by Nov 28 (details in `BUILD_LOG.md`): every planned feature (tap mode, type mode, family page + chat with sources, wait-time estimate, QR link, "needs a human" alert, management page), then the design pass (calm teal theme, Atkinson font).
- DONE Dec 5: deployed to Vercel and checked live (family page, chat EN/ID/mixed/medical/injection/escalate, expired links, anon 401, no keys in browser JS, nurse login + alert); Supabase keep-alive schedule; family timeline + accessibility fixes; nurse page filter; reseeded (Dec 5 23:45); chatbot test set 30 -> 62, first run of the 32 new cases 57/58 action (50/58 clean by hand), prompt fix, re-run 26/26.
- NEXT Dec 6: live checks the developer still has to do (phone tap test on mobile data, type mode live, manager login, Vercel Schedules tab shows `supabase-keep-alive`); one full 62-case chatbot run (121 calls: the README number); extraction set 20 -> ~60 sentences (EN, ID, mixed) and a full run.
- Dec 7: wait-time logic test, 3-5 person trial (time per update, tap vs type), test results into BUILD_LOG.
- Dec 8: reseed, then record the video (doubles as fallback demo). Dec 9: README (limits: placeholder wait numbers, question cap, free Gemini tier, number-copy slips seen 3 times; "How AI was used": Claude Code as helper, the Co-Authored-By commits, what the developer built), Devpost page, submit (portal closes Dec 10 US Eastern).
- Developer's terminal is cmd, not PowerShell: give `cd /d D:\...` style commands.

## Working style
The developer prefers direct, quick, actionable answers and honest pushback over agreement.

## Workflow (the developer is learning: they write the code, Claude guides)
Do not write app code for them unless they ask for a specific piece. For each step:
1. Pick one small step from the plan.
2. Claude explains the goal in plain words and gives hints: which file, which function or API, and a short example or skeleton with gaps to fill. Not the full solution.
3. The developer writes it. Claude reviews it, points out bugs, and explains why (nudge first, give the answer only if they are stuck or ask).
4. Both test it: the developer in their own browser, Claude in the built-in browser (dev server config `dev` in `.claude/launch.json`). Then compare results; if they differ, find out why. Claude also runs `npm run lint` and `npm run build`.
5. The developer commits and pushes to `main` after each working step. Claude never runs `git commit` or `git push`; it gives a ready-made commit command instead.
If the deadline is at risk, say so and offer to write the boilerplate-heavy parts. Since late Nov the developer usually asks Claude to write the piece; then explain the logic behind it in plain words (they want to understand and explain it to judges), and log "Claude Code wrote, at the developer's request" in BUILD_LOG.
