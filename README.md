# KnitCash Admin Internal Dashboard

Internal admin dashboard for school operations, payments, reporting, portfolio monitoring, and AI-assisted decision support.

## Stack

- Frontend: React 19, Vite, TypeScript, Tailwind CSS
- Backend: Node.js, Express, TypeScript
- Data: Supabase-backed services and dashboard models
- AI: Google Gemini API through backend-only environment variables

## Repository Layout

```text
frontend/   React admin dashboard
backend/    Express API and data services
```

## Getting Started

### Prerequisites

- Node.js 20.19+
- npm

### 1. Install dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 2. Create local environment files

Backend:

```bash
cp backend/.env.example backend/.env
```

Frontend:

```bash
cp frontend/.env.example frontend/.env
```

Fill in your real values locally. Do not commit populated `.env` files.

### 3. Run the app

Backend:

```bash
cd backend
npm run dev
```

Frontend:

```bash
cd frontend
npm run dev
```

The frontend runs on `http://localhost:5173` and the backend runs on `http://localhost:3000` by default.

## Environment Variables

Backend values live in `backend/.env` and are documented in [backend/.env.example](backend/.env.example).

Frontend values live in `frontend/.env` and are documented in [frontend/.env.example](frontend/.env.example).

Important rule: keep all secrets server-side. The Gemini API key, Supabase service credentials, JWT secrets, and any admin tokens must never be committed or exposed in frontend code.

## Useful Scripts

Frontend:

```bash
cd frontend
npm run dev
npm run build
npm run lint
```

Backend:

```bash
cd backend
npm run dev
npm run build
npm test
```

## Security Notes

- `.env` files are ignored by git.
- Build artifacts, archives, logs, and local editor files are ignored.
- Use `backend/.env.example` and `frontend/.env.example` as the shareable setup contract.
- Rotate any secret that was ever pasted into chat, terminal history, or an old tracked file.

## Deployment Notes

- Set all secrets through your deployment platform’s environment-variable settings.
- If you deploy the frontend and backend separately, point the frontend API base URL at the deployed backend with `VITE_API_URL`.
- If you use the included single-service Cloud Run setup, the frontend defaults to `/api` and does not need `VITE_API_URL`.
- Keep the backend as the only layer that talks to Gemini and other secret-bearing services.

## GitHub Actions + GCP

This repository now includes:

- [CI workflow](.github/workflows/ci.yml) for backend tests/build plus frontend lint/build
- [Cloud Run deploy workflow](.github/workflows/deploy-cloud-run.yml) using GitHub OIDC instead of a long-lived GCP key
- A production [Dockerfile](Dockerfile) that builds the frontend and backend into one Cloud Run service

The full setup guide is in [GCP_CLOUD_RUN_SETUP.md](GCP_CLOUD_RUN_SETUP.md).
