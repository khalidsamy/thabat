# Thabat | ثبات

Thabat is a Quran memorisation (hifz) companion. It tracks what you have memorised, plans your revision, and listens to you recite to check your recall. Arabic and English, dark and light, built mobile-first for a 390px phone.

Live: https://thabat-app-eight.vercel.app
API: https://thabat-backend-ifhu.onrender.com/api (separate repo: [thabat-backend](https://github.com/khalidsamy/thabat-backend))

## What the app does

- **Dashboard** - today's mission, memorised-page gauge, streak and heart, catch-up card, daily verse, achievement badges.
- **Recite** - the recitation check. You pick a surah and range and recite aloud; the browser's Arabic speech recognition transcribes you, the transcript is normalised (diacritics and hamza variants folded) and diffed word by word against the target ayahs with a Levenshtein similarity score. You get a mastery score, the words you missed, and correction reps for the ones you stumbled on. The result screen shows the accuracy percentage and the correct/wrong word counts right under the recitation, in Arabic and English. Finishing a session logs the pages and updates your progress.
- **Listen** - surah library with a reciter picker and a docked audio player, so you can hear a passage before reciting it.
- **Progress** - pages memorised over time (chart), mastery heatmap per juz, exam history and results, weak areas.
- **Review** - spaced revision queue, review sessions, error log (mistakes with their type and ayah), mutashabihat log (similar-sounding passages you confuse, with a dedicated review mode).
- **Community** - shared progress, leaderboard.
- **Profile / Settings** - goal, daily capacity, revision intensity, review pace, language, theme, account.
- **Assistant** - a chat sheet that answers from the backend and remembers. Past conversations are listed so you can reopen one with its turns intact, start a clean one, or delete one.

## Recitation check

The real check runs on the server: the browser records the ayah and posts it to `POST /api/ai/recite`, which transcribes it (Cloudflare Workers AI, `@cf/openai/whisper-large-v3-turbo`), aligns it word by word against the Uthmani text of the range and answers with a verdict per word (`correct`, `unsure`, `wrong`), a score and counts. The recording does leave the device, so nothing on screen claims otherwise: the About page and the recitation screen say where it goes and what is kept. A browser-only fallback on the Web Speech API (`SpeechRecognition`, `ar-SA`) stays available when the server cannot be reached, and the screen says which engine is running. `src/hooks/useVoiceCorrection.js` holds the browser normalisation and diff, `src/hooks/useRecitationCheck.js` owns the recording and upload, and the aligner itself is in the backend (`src/utils/reciteAlign.js`).

## Assistant and chat history

The assistant lives in `src/components/ChatAssistant.jsx`. The account snapshot it shows the model travels in its own `context` field beside the question, so what gets stored, titled and shown back is the question alone. Each answer is stored by the backend against the signed-in user (`GET /api/ai/chat/conversations`, `GET /api/ai/chat/conversations/:id`, `DELETE /api/ai/chat/conversations/:id`), and a conversation keeps its newest 200 turns. Opening the sheet shows the recent conversations; picking one redraws its turns, and the next question continues it. Starting a new conversation clears the sheet and the next answer opens a fresh record. The list carries a title and a timestamp only, never message bodies, and the date uses Latin digits in both languages like the rest of the app.

## Stack

- React 19, Vite, JavaScript
- React Router
- Tailwind CSS v4 (tokens in `src/index.css` and `src/styles/theme.css`)
- Framer Motion, Recharts, lucide-react
- i18next / react-i18next (Arabic + English)
- axios, jsPDF, html2canvas (progress export), canvas-confetti
- vite-plugin-pwa (installable, offline shell)
- Backend: Express API in [thabat-backend](https://github.com/khalidsamy/thabat-backend), deployed on Render

## Design system

The UI follows one direction: a quiet mushaf margin. Paper surfaces, hairline rules, one green ink for anything active, amber kept for the heart and streak only. No glass, no glow, no gradients, flat cards, one radius scale, one type scale. Colour, radius, spacing and shadow come from CSS variables in `src/index.css` (with dark and light mappings in `src/styles/theme.css`) so screens never hardcode palette values. Navigation on a phone is a single docked tab bar (Home, Recite, Listen, Progress, More); there are no floating action buttons.

## Contrast and theming rules

Every colour comes from a token, and every token has a light and a dark value, so text never sits on a surface that cannot carry it. Two rules follow from that:

- Text on a themed surface uses `text-foreground`, `text-[color:var(--theme-text-muted)]` or `text-[color:var(--theme-text-soft)]`. Never a fixed `text-white` or `text-slate-500`, which only work in one mode.
- Fills use `bg-[color:var(--theme-surface-muted)]`, `bg-[color:var(--theme-inset)]` or `bg-[color:var(--theme-accent-soft)]` instead of `bg-white/5` and friends.

The screens were checked with a contrast audit at 390 wide in both themes: dashboard, recite, listen, progress, community, profile and the mutashabihat review. Text that belongs to a permanently dark panel is the exception, because it is designed for one mode only.

The green family in `src/index.css` maps to `--theme-accent`, which is the ink colour and is bright in dark mode. Anything that fills a button and puts white text on it uses `--theme-accent-fill` instead, a green dark enough to carry white in both modes. The same idea covers the secondary accents: `--theme-amber-ink`, `--theme-teal-ink` and `--theme-rose-ink` are the readable versions of amber, teal and rose on each theme's surface, and `--theme-teal-fill` is the teal equivalent of the fill.

### Pre-deploy contrast check

`npm run audit:contrast` signs in, walks every themed route in both themes at 390 wide and fails on any text below WCAG AA. It needs Playwright, which is not a project dependency so it never lands in a Vercel build: install it with `npm i --no-save playwright && npx playwright install chromium`, build and preview first, then point it at that build with `BASE_URL=http://127.0.0.1:4173`. Run it before any deploy that touches styling; it exits non-zero when something fails.

## Headers

`vercel.json` sends `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY` and a `Permissions-Policy` that keeps the microphone available for the recitation screen and turns everything else off. Vercel adds HSTS itself.

## Loading state

The dashboard shows a syncing screen while `/progress` and `/profile` answer. Because the free backend sleeps, the screen explains the wait after eight seconds and, after twenty-five, offers a retry and a way back to the login page, so it can never leave someone watching a spinner. A request that has already waited out the 90-second timeout is not retried, which used to be able to stretch that wait to about three minutes.

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

The API base defaults to `http://localhost:3001/api`. Point it elsewhere with `VITE_API_BASE_URL` in a `.env` file. The backend allows requests from the local dev origin; if you run the frontend on another port, proxy it.

```bash
npm run build     # production build
npm run preview   # serve the build
npm run lint
```

Deploys go out from Vercel on push. The five heaviest routes are imported eagerly on purpose - lazy-loading them hangs the app on the splash screen, so do not convert them.

## Repository

- Frontend: [khalidsamy/thabat](https://github.com/khalidsamy/thabat)
- Backend: [khalidsamy/thabat-backend](https://github.com/khalidsamy/thabat-backend)

## 11 Dec 2026 - About page and the builder credit

`/about` was already public; it now answers the four things a stranger asks: what Thabat is, who
it is for, what it does, and why it costs nothing. It also carries a language switch and a credit
block linking to github.com/khalidsamy. The sign-in screen, which is where a signed-out visitor
lands, has a footer with the same two links. No auth, API or signed-in screen changed.

## 12 Dec 2026 - inputs keep their padding when a caller passes a className

`Input` spread the caller's props after its own `className`, so any caller that passed a
className replaced the whole class list and lost `ps-11`/`pe-11`. On the settings screen that put
the lock and the eye over the text. The component now merges the caller's className, and the two
search fields in the recite screens use logical `start`/`ps`/`pe` instead of physical left/right.

## 14 Dec 2026 - reminders tied to prayer times

A reminder can now be anchored to a prayer instead of a fixed hour. It is off
until someone turns it on in Settings, and when it is on it arrives a chosen
number of minutes after a prayer they picked (Fajr and Maghrib, 15 minutes, by
default), never before the prayer, and it stays quiet once the day's wird is
logged.

- **Times are computed on the device** (`src/utils/prayerTimes.js`), not fetched
  from an API: the standard solar equations, defaulting to the Egyptian General
  Authority method, so it works offline and the coordinates never leave the
  phone. `npm run verify:prayer-times` checks the result against Aladhan's
  published timings for 55 city-dates; every Egyptian and Riyadh value is within
  a minute, except Asr around the equinoxes, which is within two: that time
  depends on how each table evaluates the sun's declination at the hour Asr
  falls. High latitude is reported, not solved: London's June Fajr and Isha
  do not exist there.
- **The instant never depends on the phone's timezone.** Each time is built from
  UTC midnight plus the solar hour minus longitude/15, and both the clock shown
  and the civil day come from the place's own IANA zone through `Intl`, so
  Egypt's DST is handled by the browser's timezone data.
- **A missed reminder is not fired late.** Inside a 60-minute grace window it
  arrives once as a catch-up when the app reopens; older ones are recorded as
  missed and stay silent, so a phone that was off across a prayer gets no stale
  burst.
- **Location is asked for only when the person turns reminders on**, with a
  27-city Egyptian list and regional cities as the fallback when the browser
  refuses it.
- **What it cannot do:** deliver anything while Thabat is closed. There is no
  push service, so a reminder arrives only while the app is open, or installed
  and still running. The Settings card says this in plain Arabic.

## 12 Dec 2026 - the memorisation path is a setting, not just a setup step

Settings now carries the two paths (من البداية / من الآخر), shows which one is set, and says
plainly when none is. It writes through `PATCH /user/profile`, which stores `hifzDirection`, so a
person whose assistant reads the wrong plan can fix it themselves instead of being stuck.

## 28 Dec 2026 - ready for the 1 Jan package: the wird, the report, the drill

Three of the gaps the competitor study named, all frontend only, no backend change.

**ورد اليوم (the wird).** `src/components/WirdCard.jsx` shows the day as three tiers drawn from the one scheduler the app already had: سبق (the new lesson, one page, stopped when the revision backlog passes twice the daily capacity), سبقي (the pages the consolidation ladder says are due) and منزل (the older memorised portion, rotating, sized by what is memorised: nothing under a juz, then memorised / cycle pages a day with a cycle of 20 to 30 days). The plan is computed in `src/utils/wirdPlan.js`. A tier is done when today's passing sessions covered its pages, whichever screen the session started from.

**Session record.** `src/utils/sessionRecord.js` writes every finished session (tier, surah, range, mushaf pages, score, verdict, counts, the words that were wrong or unsure) to the browser, per account, as soon as the check answers. It is the data the wird completion and the sheikh report both read. The free backend has no session endpoint yet, so this is the local half of a record that belongs on the server later; the shape is already the one a server record would have.

**A report for the sheikh.** `src/utils/sheikhReport.js` builds a short Arabic message: the date, whether the session was new or review, the surah and ayah range, the words the check stumbled on quoted from the verified text (never the speech engine's own transcription), the words it could not verify, and one line saying it is an automated check that does not replace the sheikh's hearing. `src/components/SheikhReportSheet.jsx` shows it with a WhatsApp share, a copy and the phone's share sheet, and it is a portal capped at 92vh so it clears the tab bar on a phone. It is available the moment a result lands, before the session is saved.

**Page links work.** A `?page=` link, which the consolidation card already produced and the recitation screen ignored, now prefills the surah and ayah range from the mushaf page (`fetchPage` in `src/services/quranApi.js`), so "start the check" opens the passage it named.

**تدريب المتشابهات (the drill).** `src/pages/MutashabihatDrill.jsx`, reached from a "تدرّب" button on the Mutashabihat page, asks which verse is the other half of a pair. Verses are referenced by surah and ayah and every option is compared with the verified text when the question opens; a verse that does not match is dropped rather than shown. The location is always pinned, the answer reveals both verses with the differing words marked, and the screen says plainly that multiple choice trains recognition, not recall.

The numerals check (`npm run audit:numerals`) carries one documented exemption for `src/utils/sheikhReport.js`, which is message text rather than UI: ayah numbers in the forwarded message are Arabic-Indic on purpose. Every screen file is still checked.
