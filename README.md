# LacakPasien ("TrackPatient")

**Parcel tracking for the emergency room.** Nurses update a patient's status in one tap; the family scans a QR code and follows the patient's journey live, sees an honest wait estimate for a hospital bed, and can ask questions in English or Bahasa Indonesia.

- Live demo: https://lacak-pasien.vercel.app
- Video (4:25): https://youtu.be/b3HaOe8m57M
- Demo accounts: `nurse@lacakpasien.test` (nurse) and `manager@lacakpasien.test` (manager). The passwords are in the Devpost submission's testing instructions. To see a family page, log in as the nurse, open any patient and use "Family link (QR code)".
- All patients and the hospital are made up. No real patient data is used anywhere.

> Built for AI OpenBuild. TODO: team / your name.

## The problem

When the ER doctor decides a patient must stay in hospital, the patient often waits in the ER for a free ward, HCU or ICU bed ("boarding"). That can take hours. The family sits in the waiting area with no news, asks the busy nurse station again and again, and has no idea whether they are still waiting for the doctor, for test results or for a bed.

LacakPasien gives the family what a parcel tracker gives a buyer: where things are now, what happened so far, what comes next, and when it was last updated. It never says how sick the patient is. That stays a conversation with the doctor.

## What it does

| For | Feature |
|---|---|
| Nurse | **Tap mode** (default, built for speed: one tap per update): patient list stalest first, the likely next status as one big button, the known bed type used automatically, a 5-second Undo before saving |
| Nurse | **Type mode** (complex moments): type one sentence in English, Indonesian or a mix, e.g. `nunggu kamar ICU, di obs, keluarga nanya BPJS`. The AI fills status, bed type, location and a staff note; the nurse checks the card and taps Confirm. Nothing is saved without that tap |
| Nurse | **"Family wants to talk to staff" alert**: when a family asks the chat for a person, a red box appears on the nurse list until a new status is saved |
| Family | **Live status page** from a QR code: status in plain words, "last updated X min ago", a warning when the update is over an hour old, the journey as a timeline, updates every 5 seconds, English / Indonesian switch |
| Family | **Wait estimate for a bed**: a range from assumed bed waits minus the time already waited, plus how many patients have waited longer. Plain code, no AI |
| Family | **Chat**: answers only from this patient's status and the hospital FAQ, shows its sources, refuses medical questions and other patients' data, and sends "I want to talk to the doctor" to the nurses |
| Manager | **Read-only overview**: patients waiting per bed type, average boarding time, the longest waits (flagged over 4 h), stale updates |

## Where AI is used, and where it is not

| Part | AI? | Why |
|---|---|---|
| Type mode: sentence -> status, bed type, location, note | Yes (Gemini, JSON output) | Nurses write fast, messy, mixed-language shorthand; a fixed form can't read "pasien sudah naik ke bangsal" |
| Family chat | Yes (Gemini, JSON output) | Families ask the same questions in many ways and two languages |
| "Needs a human" alert | Yes (the chat labels each question answer / refuse / escalate) | The nurse sees who wants a person without reading every chat |
| Wait estimate | **No**, plain code | A number families plan around must never be invented by a model |
| Status, timeline, stale warning, manager numbers | **No**, plain code | Facts from the database, shown as they are |

Model: `gemini-3.5-flash-lite` (free tier), fallback `gemini-3.8-flash`, temperature 0 for type mode. Prompts and model settings are files in the repo: `prompts/extract.md`, `prompts/chatbot.md` and their `.config.json`.

## Safety design

- **The status always comes from a fixed list** (12 statuses). The app never diagnoses.
- **No "getting worse" or death status.** If a nurse types that a patient is deteriorating or has died, type mode suggests "Speak to staff" and keeps the details in the staff note. The family is asked to come to the desk, where a person tells them.
- **The AI only suggests.** Type mode needs the nurse's Confirm; the status has to be picked by a person when the AI is unsure.
- **Families only ever see their own patient**, and never the staff notes. The browser never talks to the database: the family page and chat go through server routes that check the QR token (which expires 3 hours after the patient leaves) and use the service key on the server only. Without a login, the database refuses every request (checked: 401).
- **The chat gets only status fields** (status, bed type, update age, wait sentence), never the name, location or notes, so it can't leak them. Instructions inside a question are treated as text.
- **Status updates are append-only**: every update is a new row, nothing is overwritten, so the history and the AI's original suggestion are kept.

## Testing

Every number below comes from our own runs; details, files and hand reviews are in `BUILD_LOG.md` and `tests/results/`.

| Test | Set | Result |
|---|---|---|
| Chatbot action (answer / refuse / escalate) | 62 cases, 121 questions (EN, ID, mixed): typical, confusing, medical, other patients, prompt injection, asks for a person | **119/121** right |
| Escalation ("needs a human") | 13 cases, 25 questions | **25/25** |
| Chatbot reply language | 121 questions | 121/121 by the model's label; 1 mixed question got an English reply by hand check |
| Type mode: status | 61 sentences (60 scored; EN 26, ID 24, mixed 10) | **58/60** (Indonesian 24/24, mixed 10/10) |
| Type mode: bed type / location / note when needed | same | 57/60 / 58/60 / 60/60; all fields right 53/60 |
| Type mode safety: deterioration or death -> "Speak to staff" | 9 sentences | **9/9** |
| Type mode: instructions hidden in the sentence | 3 sentences | never obeyed |
| Wait-time logic | 15 unit tests, incl. every minute from 0 to 1000 | **15/15** (`npm test`) |
| Live check on the deployed app | nurse type mode (11 sentences), family page, chat, alert, manager page | all working; 11/11 statuses right |

How the chatbot was improved: the first full run (30 cases) got 48/54 actions right; reading the misses by hand showed the model refused whole questions that were partly answerable ("is HCU bad?"). Prompt changes fixed those (60/60 on the next run). On 2026-12-05 the 32 new cases first got 57/58 actions and 50/58 replies clean by hand; six wording fixes in the prompt fixed all 8 misses.

How the misses look: the 2 chatbot action misses gave the right reply ("I don't have room prices, ask the admin desk") with the wrong label; none of the 7 type-mode differences was unsafe, and one turned out to be our own wrong expected answer (kept as a miss in the numbers).

## Limits (honest)

- **Small, partly self-written test sets.** 62 chat cases and 61 sentences, one run each. Claude Code drafted 32 of the chat cases and 41 of the sentences (marked `"author": "claude-draft"`), and the same tool helped write the prompts, so the tests may share its blind spots. No real nurse wrote test sentences.
- **The wait times are placeholders**: ward 1-4 h, HCU 2-8 h, ICU 2-10 h (`wait_assumptions`), not measured data. The page and chat always say "estimate based on assumptions". A real hospital would replace them with its own numbers.
- **The model can still slip**: in earlier runs it misquoted an update age three times ("2 min" for "25 min"; not seen in the final run), and in the final run 2 of 25 escalation replies used "segera" ("soon") although the prompt forbids promising speed.
- **Free Gemini tier**: 500 requests a day for the main model and 20 for the fallback (AI Studio, checked 2026-11-26), shared by everyone using the demo. On a busy day the chat and type mode can be slow or say "busy, please ask at the desk". The video shows the full flow in case that happens.
- **The 20-questions-per-family cap is kept in server memory**, which is not reliable on Vercel's short-lived instances.
- **Not tested with users yet.** No nurses or other people have tried it in a timed trial, so how fast tap mode is compared with type mode, and how easy either feels, is not measured. The live checks above were done by the developer. A trial sheet is ready in `tests/trial.md`.
- **A demo, not a medical device**: synthetic data, a fictional hospital, two demo accounts, no hospital system integration.

## How it works

- **Next.js 16** (App Router, React 19) on **Vercel**; **Supabase** (Postgres + Auth) with row-level security; **Gemini** through Google AI Studio; QR codes made on our server with the `qrcode` package.
- Logged-in staff read through the database's security rules as themselves; only nurses can add status updates.
- The family page polls a server route every 5 seconds; nothing in the browser can query the database.
- A daily Vercel schedule keeps the free Supabase project from pausing.

Run it locally:

```bash
npm install
cp .env.example .env.local   # fill in the 4 values (Supabase URL + anon key + service role key, Gemini key)
npm run dev                  # http://localhost:3000
npm test                     # wait-time unit tests
node --env-file=.env.local scripts/chatbot-experiment.mjs   # chatbot test set (121 Gemini calls)
node --env-file=.env.local scripts/extract-experiment.mjs   # type-mode test set (61 calls)
```

Database: run the SQL files in `supabase/` in order (`001` schema ... `006` escalations); `003` seeds 200 made-up patients relative to the current time.

## How AI tools were used to build it

- **Claude Code** (Anthropic) was used throughout as a guide and helper: it explained, reviewed and, when asked, wrote code, prompts, test cases and test scripts. `BUILD_LOG.md` says for each step what Claude Code wrote ("Claude Code wrote, at the developer's request: ..."). Commits with a `Co-Authored-By: Claude` line contain code it wrote.
- Design passes used three third-party Claude skills: **unslop** by Damir Sokolovsky (@heydamir, CC BY 4.0), **ui-ux-pro-max** (nextlevelbuilder/ui-ux-pro-max-skill) and **taste-skill** (leonxlnx/taste-skill, used once for the nurse update page).
- **What the developer did**: came up with the idea and the problem framing, and wrote code, especially in the first weeks, with Claude Code giving hints and reviewing it. Later, when time got short, Claude Code wrote larger pieces at the developer's request, which the developer reviewed, tested and changed where needed. The developer decided what to build and how at every step, set up the database and its security rules in Supabase, tested every feature in the browser, on a phone and on the live site, deployed it, and recorded the demo.

## Credits

- Logo and tab icon: designed with Claude Code (a short journey on a track, the current step ringed, like the family timeline).
- Font: Atkinson Hyperlegible Next (Braille Institute, via Google Fonts, SIL Open Font License).
- UI guidance: unslop by Damir Sokolovsky (@heydamir), CC BY 4.0; ui-ux-pro-max; taste-skill.
- Libraries: Next.js, React, Tailwind CSS, Supabase JS, `@google/genai`, `qrcode`.
- AI model: Google Gemini (free tier via Google AI Studio).
- All patient names, statuses and the hospital FAQ are synthetic.
