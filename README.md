# EduPath — AI-Powered Career & Learning Preparation Platform

EduPath is a full-stack, cross-platform learning and career preparation app supporting **Web, Android, and iOS** from a single **React Native (Expo) + TypeScript** codebase, backed by **Node.js, Express, MongoDB Atlas, and Groq AI**.

---

## Features

- **Authentication** — JWT-based Login / Sign Up with `bcryptjs` password hashing, case-insensitive trimmed emails, inline validation, password visibility toggle, and automatic session-expiry handling (`401`).
- **Main Dashboard** — Personalized greeting banner, daily motivation quote, circular score ring, live KPI cards (completed quizzes, average score, learning streak, roadmap steps), quick actions, and recent activity.
- **AI-Powered Quizzes** — 7 subjects and 3 difficulty levels generated dynamically via **Groq AI (`openai/gpt-oss-20b`)**, saved to MongoDB with full answer review and explanations.
- **Career Guidance & Study Planner** — Interactive learning roadmaps with step-by-step timelines, completion checkmarks, curated resource links, weekly study schedule modal, and career tips.
- **Progress Analytics** — Overall average score, dynamically sized performance-over-time line chart, subject-wise mastery breakdown, strengths/weaknesses, growth comparison, and quiz history.
- **Interview Preparation** — HR & Technical expandable Q&A cards, coding challenge cards with difficulty badges, and interactive Resume Checklist.
- **AI Mock Interview Studio** — Separate HR, Technical, and Coding rounds with:
  - Live voice recording + **Groq Whisper (`whisper-large-v3-turbo`)** speech-to-text transcription
  - Typed answer fallback + text-to-speech playback (`expo-speech`)
  - Live timer, end-interview confirmation modal, and structured Final Feedback Report (`/10`)
  - Coding editor supporting **JavaScript, Python, and Java** (uses local dev runtimes in development, or RapidAPI Judge0 CE when `JUDGE0_API_KEY` is configured)
- **Profile** — Live account info from MongoDB, learning statistics, logout confirmation modal, and settings UI previews.
- **Responsive Cross-Platform Navigation** — Collapsible left sidebar + top bar on desktop/web; bottom tab bar on mobile/tablet.

---

## Tech Stack

### Frontend (`frontend/`)
- **React Native** `0.74.5` & **Expo SDK** `~51.0.8` (Web, Android, iOS)
- **TypeScript** (`strict: true`)
- **React Navigation v6** (Stack & Bottom Tabs)
- **Axios**, **AsyncStorage**, **expo-constants**
- **react-native-svg**, **react-native-chart-kit**, `@expo/vector-icons`
- **expo-av**, **expo-speech**, **expo-notifications**, **expo-status-bar**

### Backend (`backend/`)
- **Node.js**, **Express** `4`, **TypeScript** `5`
- **MongoDB Atlas** (or local MongoDB) + **Mongoose** `7`
- **JWT** (`jsonwebtoken`), **bcryptjs**, **Zod**, **express-validator**, **multer**, **CORS**

### AI Integrations
- **Groq AI** — `openai/gpt-oss-20b` (quiz generation & mock interview chat/reports)
- **Groq Whisper** — `whisper-large-v3-turbo` (voice transcription)
- Optional local **Ollama** fallback when `GROQ_API_KEY` is not set

---

## Project Structure

```text
EduPath/
├── backend/                    # Node.js + Express + TypeScript API
│   ├── src/
│   │   ├── config/             # MongoDB connection
│   │   ├── controllers/        # Auth, quiz, interviews, Groq/Whisper, code runner, study plan
│   │   ├── middlewares/        # JWT protect middleware
│   │   ├── models/             # Mongoose schemas
│   │   ├── routes/             # REST API routes
│   │   ├── schemas/            # Zod validation schemas
│   │   └── server.ts           # Entry point (listens on 0.0.0.0:5001)
│   ├── .env.example            # Environment variable template
│   └── package.json
├── frontend/                   # Single Expo codebase (Web + Android + iOS)
│   ├── assets/                 # App icon, adaptive icon, splash, favicon
│   ├── src/
│   │   ├── api/                # API service wrappers
│   │   ├── config/api.ts       # Platform-aware Axios client (web / Expo Go / emulator)
│   │   ├── components/         # Shared UI primitives & PageShell
│   │   ├── context/            # AuthContext (JWT + user state)
│   │   ├── navigation/         # Responsive sidebar + bottom tab navigator
│   │   ├── screens/            # Dashboard, Auth, Quiz, Guidance, Progress, Interviews, MockInterview, Profile
│   │   ├── theme/              # Unified design tokens
│   │   └── utils/              # Responsive breakpoints & helpers
│   ├── .env.example            # Optional API URL override template
│   ├── app.json                # Expo config (permissions, icons, splash, web Metro)
│   └── package.json
├── render.yaml                 # Render deployment configuration
└── README.md
```

---

## Getting Started

### Prerequisites
- Node.js `v18+` (tested on `v22`)
- MongoDB Atlas cluster (or local MongoDB)
- [Groq API key](https://console.groq.com/) (for AI quizzes, interviews, and voice transcription)
- Optional: **Expo Go** on Android/iOS (SDK 51) for physical device testing
- Optional: Local `python` and `javac`/`java` if using the dev coding runner

### 1. Clone & Install

```bash
git clone <your-repo-url>
cd EduPath

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure Environment Variables

Copy the example templates (never commit real `.env` files):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env   # optional
```

Fill in `backend/.env`:
- `MONGODB_URI` — your MongoDB Atlas or local connection string
- `JWT_SECRET` — a strong random secret
- `GROQ_API_KEY` — your Groq API key
- `JUDGE0_API_KEY` — optional (needed for remote code execution in production)

### 3. Build & Run

```bash
# Terminal 1 — Backend API (http://localhost:5001)
cd backend
npm run build
npm run start        # or npm run dev for hot reload

# Terminal 2 — Frontend (Web + Android + iOS via Expo Go)
cd frontend
npx expo start --lan --port 8081
```

- Press **`w`** (or open `http://localhost:8081`) for Web.
- Scan the terminal **QR code** with **Expo Go** on Android/iOS (same Wi-Fi network as your PC).
- `frontend/src/config/api.ts` automatically detects your laptop's LAN IP from Metro for physical devices. You can override it anytime via `EXPO_PUBLIC_API_URL` in `frontend/.env`.

---

## Key API Endpoints

| Group | Method & Path | Description |
|---|---|---|
| Health | `GET /health` | Server health check |
| Auth | `POST /api/auth/register` | Register user (email lowercased & trimmed) |
| Auth | `POST /api/auth/login` | Login & receive JWT |
| Auth | `GET /api/auth/profile` | Get authenticated user profile |
| Quiz | `POST /api/quiz/start` | Generate AI quiz via Groq |
| Quiz | `POST /api/quiz/submit` | Validate & save quiz attempt to MongoDB |
| Quiz | `GET /api/quiz/progress` | Overall score, trend, strengths, weaknesses, history |
| Guidance | `GET /api/guidance/roadmaps` | Fetch roadmaps from MongoDB |
| Guidance | `GET /api/guidance/progress/:userId` | Get user's selected path & completed steps |
| Guidance | `POST /api/guidance/select-path` | Save selected roadmap |
| Guidance | `POST /api/guidance/complete-step` | Mark roadmap step complete |
| Study Plan | `GET / POST / PUT /api/study-plan` | Manage weekly study schedule |
| Interviews | `POST /api/interviews/mock-interview/chat` | AI HR / Technical / Coding round & final report |
| Interviews | `POST /api/interviews/transcribe` | Transcribe voice answer via Groq Whisper |
| Code Runner | `POST /api/code/run` | Run JS / Python / Java (Judge0 in prod, local in dev) |

---

## Notes on Sample Content & Security

- Keep `backend/.env` and `frontend/.env` out of Git (ignored by `.gitignore`).
- Roadmaps and interview question banks include built-in sample content when the corresponding MongoDB collections are empty.
- Profile settings rows (*Notifications, Privacy & Security, Help & Support*) are currently UI previews.
- Local code execution is restricted to non-production mode unless `ALLOW_LOCAL_CODE_EXEC=true` is explicitly set.

---

## License

MIT
