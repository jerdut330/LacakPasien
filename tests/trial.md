# User trial: tap mode vs type mode

Goal: measure how long a status update takes and how often it is saved right, in tap mode and in type mode.
Small trial (3-5 people), reported as such. Planned for 2026-12-07.

## Before you start
- Reseed is not needed, but do the trial on the **live site** logged in as the demo nurse, on a phone if possible.
- One phone stopwatch. Start when the person has read the card and looks at the screen; stop when the
  yellow "Saving ... in 5 seconds" bar appears (tap mode) or when they tap **Confirm** (type mode).
- Don't help or hint. If they are stuck for 60 s, stop the clock and write "gave up".
- Each person does all 5 cards **twice**: once in tap mode, once in type mode.
  Person 1, 3, 5 start with tap; person 2 and 4 start with type (so practice doesn't favour one mode).
- Use a **different patient** for each attempt. Pick one in the right state with the tiles
  (Treatment / Admitted, and the bed filter).
- After each person, Undo is fine to use; all data is made up and gets reseeded before the video.

## Scenario cards (read one card aloud, or show it)
| # | Card | Pick a patient who is now | Right result |
|---|---|---|---|
| 1 | "Triage is done. The patient is waiting to see the doctor." | In triage | Waiting for doctor |
| 2 | "The doctor wants to admit the patient. They need an HCU bed." | Being treated | Waiting for bed, HCU |
| 3 | "The ICU bed is ready for this patient." | Waiting for bed (ICU) | Bed assigned, ICU |
| 4 | "The patient can go home. The family already collected the medicine at the pharmacy." | Being treated | Discharged (type mode: plus a note about the pharmacy) |
| 5 | "Still waiting for lab results. The family asked about BPJS." | Waiting for results | Still waiting for results (type mode: plus a BPJS note; tap mode can't add a note) |

## Results (one row per attempt)
| Person | Card | Mode | Seconds | Saved right? (y/n) | Note right? (type only) | Remarks |
|---|---|---|---|---|---|---|
| P1 | 1 | tap | | | | |
| P1 | 1 | type | | | | |
| P1 | 2 | tap | | | | |
| P1 | 2 | type | | | | |
| P1 | 3 | tap | | | | |
| P1 | 3 | type | | | | |
| P1 | 4 | tap | | | | |
| P1 | 4 | type | | | | |
| P1 | 5 | tap | | | | |
| P1 | 5 | type | | | | |

(Copy the 10 rows for each person.)

## After each person: 3 questions
1. How easy was tap mode? 1 (hard) to 5 (easy): __
2. How easy was type mode? 1 to 5: __
3. When would you use which? (one sentence): ______________________

Also note who they are, without names: e.g. "P2: nursing student", "P3: no medical background".

## What to report (README + BUILD_LOG)
- Median seconds per update: tap __, type __ (and per card if one stands out).
- Saved right: tap __/__, type __/__; note right in type mode: __/__.
- Ease (median): tap __, type __.
- What people said, one line each, and anything that confused them.
- Say plainly: n = __ people, not nurses (or how many were), one session each.
