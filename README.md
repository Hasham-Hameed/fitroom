# Fitroom – AI Virtual Try-On (React + FastAPI + Neon)
- frontend/  React + Vite -> Netlify
- backend/   FastAPI -> Vercel (serverless), database on Neon Postgres
- AI try-on: browser calls a free Hugging Face Space (yisol/IDM-VTON), so Vercel's request time limit never cuts a 30-90s generation.

## Deploy
1. Neon: create a project, copy the connection string (DATABASE_URL).
2. Vercel: import the repo, Root Directory = backend. Add env vars DATABASE_URL, ADMIN_KEY, FRONTEND_ORIGIN (set after step 3). Deploy, then open /api/health.
3. Netlify: import the repo, Base directory = frontend, add env var VITE_API_URL = your Vercel URL. Deploy.
4. Put the Netlify URL into FRONTEND_ORIGIN on Vercel and redeploy.

## Run locally
backend:  cd backend && pip install -r requirements.txt && uvicorn api.index:app --reload   (uses SQLite if DATABASE_URL is unset)
frontend: cd frontend && cp .env.example .env (VITE_API_URL=http://localhost:8000) && npm install && npm run dev
