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
- **Assistant** - a chat sheet that answers from the backend.

## Recitation check

Everything runs in the browser on the Web Speech API (`SpeechRecognition`, `ar-SA`); no audio is uploaded. `src/hooks/useSmartRecitationEngine.js` owns recognition restarts and the similarity threshold, `src/hooks/useVoiceCorrection.js` does the normalisation, word-level diff and mastery score, and `src/hooks/useVoiceRecognition.js` wraps the raw API. Chrome or Safari on a device with a microphone is required for the check; everything else works without it.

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

The screens were checked with a contrast audit at 390 wide in both themes: dashboard, recite, listen, progress, community and profile. Text that belongs to a permanently dark panel is the exception, because it is designed for one mode only.

Known open item: the green family in `src/index.css` maps to `--theme-accent`, which is bright in dark mode, so a filled button using `bg-emerald-500 text-white` sits at about 1.9:1 in dark. The fix is one `--theme-accent-fill` token (a darker green that carries white text in both modes) plus the call sites that pair an emerald fill with white text.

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
