# Demo video script (about 3:10)

Goal: a judge who only watches this video understands the problem, sees every main feature working on the live site,
and sees where AI is used and where it is not. It is also the fallback if the free Gemini tier is slow during judging.

## Before recording (15 min)
1. **Reseed** in the Supabase SQL editor: `truncate public.patients cascade;` then run all of `supabase/003_seed_patients.sql`.
   Record within 1-2 hours after that, so most patients are fresh and only a few show "stale".
2. **Warm up Gemini**: on the live site, read one type-mode sentence and ask the chat one question, so the first real
   call in the video isn't slow. Gemini quota resets at 15:00 Jakarta; don't record right after a big test run.
3. **Two windows side by side** on the live site (https://lacak-pasien.vercel.app), browser zoom 110-125%:
   - **Left (nurse)**: logged in as the demo nurse, desktop width.
   - **Right (family)**: phone width (Chrome: F12 -> device toolbar -> iPhone 12/14), or your real phone mirrored.
4. Pick the patients in advance (write their first names down):
   - **Patient A**: on "Treatment" -> "Being treated" (for type mode, will become "waiting for an ICU bed").
   - **Patient B**: "Admitted", waiting for a bed (for the tap + live update). Open B's family link in the right window
     before you start (patient page -> "Family link (QR code)" -> open the link).
5. Hide bookmarks bar, close other tabs, turn off notifications (Windows: Focus assist). Clean desktop.
6. Recorder: Windows Snipping Tool (Win+Shift+R, then pick the area) or OBS. Record 1920x1080 if you can.
   Talk in English, calm and slow; record the voice separately if that's easier and add it afterwards.
7. Do one dry run without recording.

## Shot list

| Time | Screen | Do | Say (English) |
|---|---|---|---|
| 0:00-0:30 | Login page (desktop), the left half with the example timeline | Nothing, still | "When a patient in the emergency room needs to stay in hospital, the wait for a free bed can take hours. And for the family, those hours are the hardest part. They want to know one simple thing: is my loved one okay, and what's happening now? Some wait outside with no news. Others are stuck at work or far away, checking their phone, waiting for a call that may not come. The nurses want to help, but they're too busy to update everyone. LacakPasien is parcel tracking for the emergency room. Nurses update the status in one tap, and the whole family can follow it live on their phone, wherever they are. No more guessing, no more waiting in the dark." |
| 0:20-0:40 | Log in as the nurse -> patient list | Click the **Admitted** tile, then **ICU** in the small bed filter | "This is the nurse's list. Stalest updates first, so nobody is forgotten. Filters by stage and bed type." |
| 0:40-1:05 | Left: Patient B's page. Right: B's family page | Tap the big filled button (e.g. **Bed assigned · ICU**). Show the 5-second Undo bar, let it save. Look at the right window | "Tap mode is the default: the likely next step is one big button, and the known bed type is used automatically. Five seconds to undo. And on the family's phone..." (right window updates, the timeline gains a step) "...it updates live, in plain words." |
| 1:05-1:35 | Left: Patient A's page, "Type it instead" | Type `waiting ICU bed, in observation, family asked about BPJS` -> **Read sentence** -> show the card -> **Confirm** | "For messy moments, the nurse types one sentence, in English, Indonesian or both. AI fills the status, bed type, location and a staff-only note. It only suggests: nothing is saved until the nurse confirms." |
| 1:35-1:50 | Left: same box | Type `kondisi memburuk, dipindah ke resus` -> **Read sentence** (don't confirm) | "Safety by design: the app never shows that a patient is getting worse. The AI turns this into 'please speak with the staff', so a person tells the family, not a screen." |
| 1:50-2:05 | Right: family page (phone) | Scroll: status, wait estimate box, timeline; tap **ID** then back to **EN** | "The family sees where the patient is, what happened so far, and a wait estimate. That estimate is plain code, not AI, from assumed bed times, and it says so. English or Bahasa Indonesia." |
| 2:05-2:30 | Right: family chat | Ask `How long until there is a bed?` -> then `Should I give him paracetamol?` -> then `I want to talk to the doctor` | "The chat answers only from this patient's status and the hospital FAQ, with its sources. It refuses medical questions. And when a family asks for a person..." |
| 2:30-2:40 | Left: nurse list (refresh) | Show the red **Family wants to talk to staff** box | "...the nurse sees it straight away." |
| 2:40-2:50 | Manager page (log in as manager, or have it open in a tab) | Still | "Managers get a read-only overview: who waits for which bed, and for how long." |
| 2:50-3:00 | Login page or README testing table | Still | "We tested it carefully: 119 of 121 chatbot answers were right, every request for a person was caught, and every 'getting worse' sentence was handled safely. All data is made up, and the hospital is fictional. LacakPasien. Because no family should have to wait in the dark." |

Keep it under 3 minutes. If a step goes wrong, keep recording and redo just that step; cut it later.

## If Gemini is slow or busy while recording
- Wait up to 20 seconds; if the chat says it is busy, stop, wait a minute, and redo that shot.
- Type mode and the chat share the quota (500 calls a day). Don't record right after running the test scripts.

## After recording
- Trim the start and end, cut mistakes. Add small captions for the key numbers if you like.
- Upload to YouTube as **Unlisted** (or Public). Put the link in the README (top) and on Devpost.
- Take screenshots for Devpost from the same session: login page, nurse list, patient page with the type-mode card,
  family page (phone) with the timeline, chat with sources, manager page.
- Then reseed again if judges will use the live demo soon, so their first look isn't all "stale".

## Published
- Uploaded to YouTube (unlisted) on 2026-12-07: https://youtu.be/b3HaOe8m57M (edit-v2: 4:25, cuts, speed-ups, zooms, captions; the browser's autofill email list is blurred).
