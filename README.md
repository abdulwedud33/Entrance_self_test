# Dalocha Secondary and Preparatory School — Grade 12 Exam Preparation

A full-stack web application, in English and Amharic, that allows students of Dalocha Secondary and Preparatory School to practice multiple-choice entrance examination questions online in preparation for the Grade 12 entrance exam.

---

## 📋 Project Structure

```
Entrance_Self_Test/
├── backend/                  # Express.js + TypeScript + Prisma
│   ├── prisma/
│   │   ├── schema.prisma     # Database schema (PostgreSQL)
│   │   └── seed.ts           # Seed script (admin + sample data)
│   ├── src/
│   │   ├── controllers/      # Business logic
│   │   ├── middleware/       # JWT auth + role guards
│   │   ├── routes/           # API route definitions
│   │   ├── utils/            # Prisma client + JWT helpers
│   │   └── index.ts          # Express server entry point
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
└── frontend/                 # Next.js 15 + TypeScript + Tailwind
    ├── src/
    │   ├── app/
    │   │   ├── login/        # Login page
    │   │   ├── admin/        # Admin dashboard + all sub-pages
    │   │   └── student/      # Student dashboard + exam flow
    │   ├── components/ui/    # shadcn/ui components
    │   ├── hooks/            # useAuth context hook
    │   └── lib/
    │       ├── api.ts        # Typed API client
    │       └── utils.ts      # cn() tailwind helper
    ├── .env.local.example
    └── package.json
```

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 15 (App Router), TypeScript, Tailwind CSS, shadcn/ui |
| Backend | Express.js, TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT + httpOnly Cookies (role-based: ADMIN / STUDENT) |
| Validation | Zod |
| Passwords | bcryptjs |
| Dates | dayjs |

---

## 🚀 Setup & Installation

### Prerequisites

- Node.js 18+
- PostgreSQL (local or remote)
- npm or yarn

---

### 1. Backend Setup

```bash
cd backend

# Install dependencies
npm install

# Copy environment file and fill in your values
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/ftvti_db"
JWT_SECRET="your-super-secret-jwt-key"
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
```

```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init

# Seed the database (creates admin user + sample data)
npm run db:seed

# Start development server
npm run dev
```

The backend API will run on **http://localhost:5000**

---

### 2. Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create environment file
cp .env.local.example .env.local
```

`.env.local` contents:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

```bash
# Start development server
npm run dev
```

The frontend will run on **http://localhost:3000**

---

## Production Deployment

### 1. Database migration to Neon

The backend uses Prisma with PostgreSQL, so no schema provider change is required for Neon. The production `DATABASE_URL` uses Neon SSL and the Neon pooler. `DIRECT_URL` is not used.

From `backend/`, install dependencies and verify the connection:

```bash
npm install
npx prisma generate
npx prisma migrate deploy
```

Run `npm run db:seed` only when the production database should receive the initial seed data. Never commit `backend/.env`; store the connection string in the hosting provider's environment variables.

### 2. Frontend deployment on Vercel

1. In Vercel, choose **Add New Project**, import the GitHub repository, and select `frontend` as the root directory.
2. Set the production environment variable `NEXT_PUBLIC_API_URL` to `https://<render-service>.onrender.com/api`. The browser only calls `/api` on the site itself; `next.config.ts` forwards those requests to this address, so the sign-in cookie also works on iPhones.
3. Use `npm run build` as the build command. The output directory is `.next` and should be left as Vercel's default for Next.js.
4. Use Node.js 20.x or newer. Redeploy after changing environment variables.

The Vercel project does not need `DATABASE_URL`, `JWT_SECRET`, or `PORT`.

### 3. Backend deployment on Render

1. Create **New > Web Service** in Render and connect the GitHub repository.
2. Set the root directory to `backend`.
3. Use Node.js 20.x or newer, `npm install --include=dev && npm run build` as the build command, and `npm start` as the start command. The backend includes an `.npmrc` that also preserves dev dependencies when `NODE_ENV=production` is set.
4. The build script runs `prisma migrate deploy`, `prisma generate`, and TypeScript compilation before `npm start` launches the compiled server.
5. Add the backend environment variables listed below. Render provides `PORT` automatically; leave it unset unless you have a specific reason to set it to Render's assigned port.
6. Deploy and verify `https://<render-service>.onrender.com/api/health` returns a successful health response.

Set `FRONTEND_URL` to the exact Vercel origin, such as `https://ftvti-self-test.vercel.app`, without a trailing slash. The Express CORS configuration uses this value and enables credentials for the JWT cookie. If a custom Vercel domain is used, update `FRONTEND_URL` to that domain.

### 4. Environment variables checklist

Vercel (`frontend`):

```env
NEXT_PUBLIC_API_URL=https://<render-service>.onrender.com/api
```

Render (`backend`):

```env
DATABASE_URL=postgresql://neondb_owner:<password>@<neon-host>/neondb?sslmode=require&channel_binding=require
JWT_SECRET=<long-random-production-secret>
FRONTEND_URL=https://<vercel-project>.vercel.app
NODE_ENV=production
# Optional locally; Render supplies PORT automatically
PORT=10000
```

Keep the full Neon connection string in `DATABASE_URL`, including `sslmode=require`. Do not add the old Supabase `DIRECT_URL`. Prisma Client is generated automatically during Render's `npm run build`; it can also be generated manually with `npx prisma generate` when troubleshooting.

---

## 🎤 Showing the App

`docs/demo-script.docx` is the script and `docs/presentation.pptx` the slides. From `backend/`, against the database in `.env`:

```bash
npm run demo:add -- --yes      # demo teacher and students with results; prints their password
npm run demo:remove -- --yes   # removes them and everything they did
```

The results use the questions already in the database. If no Natural Science subject has 5 questions yet, the accounts are added without results.

Without `-- --yes` the commands only say which database they would change.

To import students, fill in a file like `docs/students-example.csv`. The gender may stay empty: the student chooses it together with a new password at the first sign-in. Never commit a real student list; `.gitignore` keeps them out.

---

## 🔐 Default Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin123` |
| Exam Password | — | `exam2024` |

> ⚠️ Change these in production! Update via Admin → Exam Settings and your database.

---

## 📱 Features

### Admin Panel (`/admin`)
- **Dashboard** — Students, questions, attempts and average scores
- **Students / Instructors** — Add, edit, deactivate, delete; temporary passwords; CSV import of students; several subjects per instructor
- **Questions** — Topic, difficulty, explanation, source, picture and maths notation; CSV import; retire and restore
- **Scheduled Exams** — One-time exams with opening and closing times, random questions and total marks
- **Results** — Filter, open any attempt, export to CSV
- **Student performance / Reports** — Strengths and weaknesses, remarks, weakest topics, hardest questions; printable
- **Events / Feedback** — Announcements and student comments
- **Exam Settings** — Exam password per stream, duration, and whether practice needs the password
- **Administrators / System** — More administrators, system check, download of the data as JSON

### Instructor Panel (`/instructor`)
The instructor's own subjects only: questions, results, student performance with remarks, and reports.

### Student Portal (`/student`)
- **Dashboard** — Unfinished work, exam schedule, latest remarks, subjects
- **Take Exam** — Practice (instant feedback; choose topic, year and number of questions) or a timed past paper
- **My Results / My Progress** — Answer review with explanations, strong and weak subjects and topics
- **Events / Feedback**

### Exam Flow
1. The student chooses a subject and a mode, and enters the exam password when it is needed. Scheduled exams start from the dashboard without a password.
2. The server fixes the questions and the end time. Practice allows 1.5 minutes per question.
3. Every answer is saved at once, so the student can continue after a power or internet cut while time remains.
4. On submit, or when time runs out, the server scores the saved answers. Unanswered questions count as wrong.

---

## 🔌 API Endpoints

All paths start with `/api`. The route files in `backend/src/routes` are the full reference.

| Path | Who | Purpose |
|------|-----|---------|
| `/auth` | Everyone | `login`, `logout`, `me`, `profile` |
| `/admin/questions` | Admin, instructor (own subjects) | Question bank, `import`, `images` |
| `/admin/*` | Admin | Accounts, subjects, scheduled exams, events, settings, system check, data export |
| `/staff/*` | Admin, instructor (own subjects) | Results, attempts, student performance, remarks, reports |
| `/instructor/dashboard` | Instructor | Dashboard |
| `/student/*` | Student | Home, progress, results, events, feedback |
| `/exam/*` | Student | `setup`, `start`, `scheduled/:id/start`, `attempt/:id` with `session`, `answer`, `submit` |
| `/images/:id` | Signed-in users | Question pictures |

---

## 🗄 Database Schema

Key models: `User`, `Student`, `Instructor`, `Subject`, `Question`, `QuestionImage`, `ScheduledExam`, `ExamAttempt`, `ExamConfig`, `Remark`, `Event`, `Comment`

See `backend/prisma/schema.prisma` for the full schema.

---

## 🏗 Production Deployment

### Backend
```bash
npm run build
NODE_ENV=production node dist/index.js
```

### Frontend
```bash
npm run build
npm start
```

### Environment Variables (Production)
- Set `NODE_ENV=production`
- Use a strong random `JWT_SECRET` (32+ characters)
- Use a managed PostgreSQL instance
- Set `FRONTEND_URL` to your actual frontend domain
- Configure HTTPS (cookies use `secure: true` in production)

---

## 🧑‍💻 Adding Departments

Departments are seeded automatically. To add more:

```bash
# Via Prisma Studio
npm run db:studio

# Or via SQL
INSERT INTO "Department" (id, name) VALUES (gen_random_uuid(), 'Your Department Name');
```

---

## 📝 License

This project is developed for Dalocha Secondary and Preparatory School for Grade 12 Entrance Exam preparation. All rights reserved.
