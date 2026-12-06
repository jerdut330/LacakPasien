# Frontend handoff

For the friend helping with the frontend design (from 2026-12-06). Read this before changing anything.

## Setup
1. Get access to the GitHub repo (ask to be added as a collaborator) and clone it.
2. `npm install`
3. Get the 4 values for `.env.local` **privately** from the developer (never commit this file, never paste it in a group chat). `cp .env.example .env.local` and fill them in.
4. `npm run dev` -> http://localhost:3000. Demo logins: ask the developer.
5. Work on your own branch: `git checkout -b frontend`. Push that branch; the developer merges it. **Don't push to `main`**: every push to `main` redeploys the live site judges may be looking at.
6. **Freeze: 2026-12-07 evening.** After that, no design changes, so the video and screenshots match the live site.

## What you can change
The look of these pages and their components:

| Page | Files |
|---|---|
| Staff login | `app/login/page.tsx`, `app/login/product-side.tsx` |
| Nurse patient list | `app/nurse/page.tsx`, `app/nurse/patient-filter.tsx` |
| Nurse update page | `app/nurse/[patientId]/page.tsx`, `status-form.tsx`, `type-form.tsx` |
| Family page | `app/track/[token]/page.tsx`, `track-view.tsx`, `timeline.tsx`, `chat-box.tsx` |
| Manager overview | `app/manage/page.tsx` |
| Colours, font | `app/globals.css` (colour tokens at the top), `app/layout.tsx` |
| Logo, tab icon | `app/logo.tsx` (used on login, family, nurse, manager pages), `app/icon.svg` |

Styling is Tailwind v4 classes in the `className`s, with the colour names from `app/globals.css` (`ink`, `care`, `paper`, `line`, `warn`, `alert`, ...).

## Do not touch
These hold the security rules and the AI logic that was tested. Changing them means the test numbers no longer match the app.
- `lib/` (data access, labels the family sees, wait-time maths, Gemini calls)
- `app/**/action.ts`, `app/**/route.ts`, `proxy.ts`
- `prompts/`, `supabase/`, `scripts/`, `tests/`
- `next.config.ts`, `vercel.json`, `package.json`

In the page files, change **markup and classes**, not the data logic: keep the `await connection()`, the `<Suspense>` wrappers, the server/client split, and which fields are shown. The family page must never show staff notes or other patients.

If you need different words on the family page, they live in `lib/label.ts`: ask the developer.

## Keep these (they were tested)
- Works on a phone first (375 px wide) and on desktop (two columns from 1024 px). No sideways scrolling.
- Buttons and tap targets at least 44 px tall.
- One filled (teal) button per screen for the main action; others outlined.
- Visible focus outline for keyboard users; text contrast at least 4.5:1.
- The EN / ID switch on the family page, and the hidden screen-reader line that announces a new status.
- The yellow stale warning and the red "Family wants to talk to staff" box stay easy to spot.
- No emoji icons, no purple gradients or glows (an "unslop" pass removed those on purpose).

## Before you hand it back
- `npm run lint` and `npx tsc --noEmit` pass.
- Click through: login, nurse list (tiles + bed filter), a patient (tap a status, then Undo), the family page (switch EN / ID), the manager page. Check at phone and desktop width.
- Tell the developer what you changed, so it can be credited in the README and on Devpost.
