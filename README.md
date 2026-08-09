# AI Fitness Coach — MVP

Full-stack MVP: Next.js (frontend) + Node/Express (backend) + MongoDB, with Gemini-powered
diet/workout plan generation, client-side MediaPipe body/posture analysis, daily habit tracking
with streaks, weekly progress check-ins, and an AI coach chatbot. Admin panel is **not** included
in this build (scoped out per your choice) — happy to add it as a follow-up.

> **Note:** this code was generated in a sandbox with no internet access, so it hasn't been
> `npm install`-ed or run. Follow the steps below on your machine — if anything doesn't compile,
> send me the error and I'll fix it.

## 1. Prerequisites
- Node.js 18+
- A MongoDB instance (local `mongod`, or a free MongoDB Atlas cluster)
- A Gemini API key from https://aistudio.google.com/app/apikey

## 2. Backend setup
```bash
cd backend
npm install
cp .env.example .env
# edit .env: set MONGO_URI, JWT_SECRET, GEMINI_API_KEY
npm run dev
```
Backend runs on `http://localhost:5000`. Uploaded images are stored in `backend/uploads/`
and served statically at `/uploads/...`.

## 3. Frontend setup
```bash
cd frontend
npm install
cp .env.local.example .env.local
# NEXT_PUBLIC_API_URL defaults to http://localhost:5000/api — adjust if needed
npm run dev
```
Frontend runs on `http://localhost:3000`.

## 4. Flow
1. Sign up → redirected to onboarding
2. Onboarding step 1: upload front/back/left/right photos + height/weight. "Run posture
   analysis" loads MediaPipe's pose landmarker in the browser (downloads its model from Google's
   CDN the first time — needs internet) and derives a basic BMI + simple posture notes.
3. Onboarding step 2: pick goal, dietary preference, allergies, workout location
4. Redirected to Plans → "Generate my plans" calls Gemini to create a diet + workout plan
5. Dashboard shows fitness score, streak, today's habits, active plans
6. Tracking page logs daily meals/water/workout/sleep and updates the streak + fitness score
7. Progress page logs a weekly photo + weight check-in and gets a short AI insight
8. Chat page is a Gemini-powered coach that has the user's goal/streak/allergies as context

## 5. What's stubbed / simplified for MVP
- **Posture analysis** runs pose detection in the browser (not a Python MediaPipe backend) and
  only derives two simple heuristics (shoulder/hip tilt) — good enough for an MVP signal, not a
  clinical assessment.
- **Fitness score** is a simple weighted formula (meals + water + workout + sleep), not ML-based.
- **RAG chatbot** currently passes the user's profile fields + recent chat history as context
  directly in the prompt (not a vector store) — swap in embeddings/a vector DB later if you want
  true retrieval over long history or documents.
- **Admin panel, image moderation, chat moderation, RBAC beyond user/admin field** are not built
  yet — the `role` field and `checkRole` middleware are already in place to build on top of.
- **Real-time (Socket.IO)** isn't wired in — chat and tracking use plain REST/polling for the MVP.

## 6. Project structure
```
backend/
  config/db.js          Mongo connection
  models/                User, Plan, DailyLog/WeeklyProgress, ChatMessage
  middleware/auth.js      verifyJWT, checkRole
  routes/                 auth, onboarding, plans, tracking, progress, chat
  utils/gemini.js         Gemini prompt wrappers (diet, workout, chat, insight)
  server.js
frontend/
  app/                    Next.js App Router pages (signup, login, onboarding, dashboard,
                           plans, tracking, progress, chat)
  components/              Navbar, PulseDivider
  lib/                     api client, auth context
```
