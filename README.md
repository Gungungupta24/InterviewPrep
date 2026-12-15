# InterviewPrep: AI Interview Plans

**[Live Project Link](https://interviewprep-gg.vercel.app/)**

A full-stack web app that turns a job description and your resume into a personalised interview preparation plan, then lets you practise with an AI-graded mock interview.

Paste a job description, upload your resume (or describe yourself in a few lines), and Google Gemini generates:

- a **match score** showing how well your profile fits the role
- **technical and behavioral questions** with the interviewer's intention and a model answer for each
- **skill gaps** ranked by severity
- a **7-day preparation roadmap**
- a **tailored resume** for the job, downloadable as a PDF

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

## Project structure

```
.
├── backend
│   ├── server.js                 # entry point: loads .env, connects to MongoDB, starts on :3000
│   └── src
│       ├── app.js                # Express app, CORS, routes, JSON error handler
│       ├── config/database.js
│       ├── controllers/          # auth + interview (reports, resume, progress, mock interview)
│       ├── middlewares/          # auth, file upload, rate limiting
│       ├── models/               # user, interviewReport, token blacklist
│       ├── routes/
│       └── services/ai.service.js  # all Gemini prompts + Puppeteer PDF rendering
└── frontend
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
git clone https://github.com/Gungungupta24/interview-ai.git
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
NODE_ENV=development            # set to "production" to send the auth cookie over HTTPS only
```

### 3. Run

In two terminals:

```bash
# backend → http://localhost:3000
cd backend
node server.js
```

```bash
# frontend → http://localhost:5173
cd frontend
npm run dev
```

Open http://localhost:5173, create an account and generate your first plan.

The frontend calls the API at `http://localhost:3000`, and the backend only accepts requests from `http://localhost:5173`. To use other hosts or ports, change `baseURL` in `frontend/src/features/*/services/*.api.js` and the CORS `origin` in `backend/src/app.js`.

## API

All `/api/interview` routes require a logged-in user, through the `token` cookie.

| Method | Route | Description |
|---|---|---|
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
- Rate-limit counts are kept in server memory. They reset when the backend restarts and aren't shared between several server instances.
