# Thabat | ثبات

Thabat is a Quran memorisation and revision-tracking application concept focused on helping learners organise memorisation and revision.

## Project structure

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, and supporting UI/data libraries.
- **Backend:** maintained in a separate repository: [thabat-backend](https://github.com/khalidsamy/thabat-backend).

## Current status

The frontend is deployed and working: registration, sign-in, the dashboard, progress, review, listening, community and the assistant all load, and the assistant answers through the separate backend. It runs on Vercel at https://thabat-app-eight.vercel.app and talks to the API in the backend repository.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

To create a production build:

```bash
npm run build
```

## Tech stack

- React 19
- Vite
- JavaScript
- Tailwind CSS
- React Router
- Axios
- Framer Motion
- Recharts

## Repository

- Frontend: [khalidsamy/thabat](https://github.com/khalidsamy/thabat)
- Backend: [khalidsamy/thabat-backend](https://github.com/khalidsamy/thabat-backend)
