# InterviewPrep: AI Interview Plans

**[Live Demo](https://interviewprep-gg.vercel.app/)**

A full-stack web app that turns a job description and your resume into a personalised interview preparation plan, then lets you practise with an AI-graded mock interview.

Paste a job description, upload your resume (or describe yourself in a few lines), and Google Gemini generates:

- a **match score** showing how well your profile fits the role
- **technical and behavioral questions** with the interviewer's intention and a model answer for each
- **skill gaps** ranked by severity
- a **7-day preparation roadmap**
- a **tailored resume** for the job, downloadable as a PDF

## Screenshots

**Your interview plan**: match score, questions with the interviewer's intention and a model answer, and skill gaps ranked by severity

![Interview plan with technical questions, match score and skill gaps](docs/screenshots/report.png)

| Create a plan | 7-day roadmap |
|---|---|
| ![Home page with job description and resume upload](docs/screenshots/home.png) | ![Preparation roadmap with daily tasks to tick off](docs/screenshots/roadmap.png) |

| Mock interview |
|---|
| ![Mock interview setup with question type and count](docs/screenshots/mock-setup.png) |

## Features

**Interview plans**
- Upload a resume as PDF or DOCX (drag and drop supported), or write a short self-description instead
- All your plans are saved, with search, delete and relative dates ("3 days ago")
- Progress tracking: tick roadmap tasks and mark questions as practiced, with a progress bar on each plan

**Tailored resume**
- Preview the AI-written resume before downloading, and regenerate it if you want another version
- The resume is cached, so the PDF you download matches the preview exactly
- Rendered safely: the AI-written HTML is shown in a sandboxed frame and turned into a PDF with JavaScript disabled

**Mock interview**
- Answer one question at a time, by typing or by voice (Web Speech API, in Chrome, Edge and Safari)
- Gemini scores each answer out of 10 and lists what worked and what to improve; behavioral answers are also checked for a situation, task, action, result structure
- Ends with a summary and your average score
- **Question bank**: new questions are generated in batches of 15–20 and stored in MongoDB. Practiced questions are tracked, and the AI is only called when you run out of unpracticed questions or click **New Questions**, limited to 5 batches per hour per user.

**Experience**
- Dark UI with toast notifications, loading skeletons and a step-by-step progress screen while a plan is generated
- Responsive layout for desktop, tablet and mobile
- Cookie-based authentication (register, login, logout)

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 19, React Router, Vite, Sass, Axios |
| Backend | Node.js, Express 5, Mongoose (MongoDB) |
| AI | Google Gemini (`@google/genai`), Zod for structured JSON output |
| Files and PDF | Multer, pdf-parse, Mammoth (DOCX), Puppeteer |
| Auth and security | JWT in an httpOnly cookie, bcrypt, token blacklist on logout, express-rate-limit |
| Hosting | Vercel (frontend), Render (backend), MongoDB Atlas |

## Project structure

```
.
├── backend
│   ├── server.js                 # entry point: loads .env, connects to MongoDB, listens on PORT (default 3000)
│   └── src
│       ├── app.js                # Express app, CORS allow-list, routes, health check, JSON error handler
│       ├── config/database.js
│       ├── controllers/          # auth + interview (reports, resume, progress, mock interview)
│       ├── middlewares/          # auth, file upload, rate limiting
│       ├── models/               # user, interviewReport, token blacklist
│       ├── routes/
│       └── services/ai.service.js  # all Gemini prompts + Puppeteer PDF rendering
└── frontend
    ├── vercel.json               # SPA rewrite so React Router routes work on refresh
    └── src
        ├── components/           # navbar, layout, toasts, 404
        ├── features/auth/        # login, register, auth context and hooks
        ├── features/interview/   # home, report page, mock interview, hooks, API calls
        └── style/                # shared theme and global styles
```

## Getting started

### Prerequisites

- Node.js 20 or newer
- A MongoDB database (local or [MongoDB Atlas](https://www.mongodb.com/atlas))
- A Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### 1. Clone and install

```bash
git clone https://github.com/Gungungupta24/InterviewPrep.git
cd interview-ai

cd backend && npm install
cd ../frontend && npm install
```

Puppeteer uses its own Chromium to create the resume PDFs. It's normally downloaded during `npm install` in `backend`. If npm skipped Puppeteer's install script, or PDF downloads fail with "Could not find Chrome", install it manually:

```bash
cd backend
npx puppeteer browsers install chrome
```

### 2. Configure the backend

Copy the example file and fill in your values:

```bash
cd backend
cp .env.example .env
```

`backend/.env` needs:

```env
MONGO_URI=mongodb+srv://<user>:<password>@<cluster>/<database>
JWT_SECRET=<a long random string>
GOOGLE_GENAI_API_KEY=<your Gemini API key>

# Optional
GEMINI_MODEL=gemini-3.5-flash   # Gemini model used for every AI call
NODE_ENV=development            # "production" makes the auth cookie Secure + SameSite=None (needed cross-site)
PORT=3000                       # port the API listens on (hosts like Render set this for you)
CLIENT_URL=                     # extra allowed frontend origins for CORS, comma-separated
```

### 3. Configure the frontend (optional)

By default the frontend calls the backend at `http://localhost:3000`. To point it somewhere else, create `frontend/.env` with the backend's base URL, **without** `/api` (the request paths already start with `/api/...`):

```env
VITE_API_URL=https://your-backend.example.com
```

### 4. Run

In two terminals:

```bash
# backend → http://localhost:3000
cd backend
npm start
```

```bash
# frontend → http://localhost:5173
cd frontend
npm run dev
```

Open http://localhost:5173, create an account and generate your first plan.

The backend accepts requests from `http://localhost:5173` and the deployed site `https://interviewprep-gg.vercel.app`. To allow another frontend origin, add it to `CLIENT_URL` instead of editing the code.

## Deployment

The live demo runs as two services:

**Backend on Render** (Web Service)
- Root directory: `backend`
- Build command: `npm install` (Puppeteer downloads Chromium here)
- Start command: `npm start`
- Environment: `MONGO_URI`, `JWT_SECRET`, `GOOGLE_GENAI_API_KEY`, `NODE_ENV=production`, and `CLIENT_URL` if your frontend URL isn't already in the allow-list
- `GET /` returns a plain-text health check you can point Render at

**Frontend on Vercel**
- Root directory: `frontend` (framework preset: Vite)
- Environment: `VITE_API_URL=https://<your-render-service>.onrender.com` (no `/api` suffix)
- `frontend/vercel.json` rewrites every path to `index.html`, so deep links such as `/interview/:id` work on reload

Because the frontend and backend live on different domains, the auth cookie is sent with `SameSite=None; Secure` when `NODE_ENV=production`, and the backend trusts Render's proxy (`trust proxy`) so secure cookies are set correctly. Browsers that block third-party cookies entirely may still refuse to send it.

## API

All `/api/interview` routes require a logged-in user, through the `token` cookie.

| Method | Route | Description |
|---|---|---|
| GET | `/` | Health check |
| POST | `/api/auth/register` | Create an account |
| POST | `/api/auth/login` | Log in (sets the auth cookie) |
| GET | `/api/auth/logout` | Log out and blacklist the token |
| GET | `/api/auth/get-me` | Current user |
| POST | `/api/interview` | Generate a report (`multipart/form-data`: `jobDescription`, `selfDescription`, `resume` file) |
| GET | `/api/interview` | List your reports, including progress percentage |
| GET | `/api/interview/report/:id` | Get one report |
| DELETE | `/api/interview/report/:id` | Delete a report |
| PATCH | `/api/interview/report/:id/progress` | Tick or untick a task or question: `{ type: "task" \| "question", key, done }` |
| POST | `/api/interview/report/:id/evaluate` | Grade a mock answer: `{ questionType, index, answer }` or `{ mockQuestionId, answer }` |
| GET | `/api/interview/report/:id/mock-questions` | Stored mock question bank (no AI call) |
| POST | `/api/interview/report/:id/mock-questions` | Generate 15–20 new mock questions (5 per hour per user) |
| POST | `/api/interview/resume/preview/:id` | Tailored resume as HTML (cached; `{ regenerate: true }` writes a new one) |
| POST | `/api/interview/resume/pdf/:id` | Tailored resume as a PDF download |

## Notes

- AI output can be wrong. Check the tailored resume carefully before sending it; the prompt tells the model to use only facts from your resume, but it can still make mistakes.
- On Render's free tier the backend sleeps when idle, so the first request after a while can take up to a minute.
- Rate-limit counts are kept in server memory. They reset when the backend restarts and aren't shared between several server instances.
