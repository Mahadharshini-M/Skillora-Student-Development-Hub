# Skillora – Learn • Practice • Grow

**Student Skill Development & Portfolio Hub** built with a **React + Vite** frontend, a **Node.js + Express** REST API backend, and a **MongoDB Atlas** cloud database via **Mongoose**.

> **Architecture Status:** All application modules (**Authentication**, **Profile Management**, **Skills Matrix**, **Projects Portfolio**, **Certificates**, **Achievements**, **Resumes**, **Dashboard & Weekly Missions**, and **Student Directory & Public Profiles**) run on **React + Express + MongoDB Atlas (`skillora_db`)**.
>
> Legacy static HTML files remain at the root for reference, and MySQL rollback tooling (`mysql2`, `server/config/db.js`, `server/scripts/migrateMysqlToMongo.js`, and Git-ignored `backups/`) is preserved during the migration transition.

---

## A. Project Overview

**Skillora – Learn • Practice • Grow** is a full-stack student portfolio and skill-tracking platform where students organize their technical growth, showcase academic and personal work, and share verified portfolios cleanly with recruiters, mentors, and peers.

### Problem It Solves

Students often scatter certificates, resume revisions, project links, skill ratings, and extracurricular achievements across folders and spreadsheets. Skillora centralizes all portfolio evidence behind student authentication and generates a clean, filterable **Student Directory** and **Public Student Profile**.

### Target Users & Main Objectives

- **Students:** Track skills with progress percentages, log projects with GitHub/live URLs, store verifiable certificates and private resumes, complete weekly missions, and control public vs. private profile visibility.
- **HR Reviewers, Mentors & Peers:** Browse opt-in public student profiles filtered by name, department, skill, or graduation batch without exposing private emails, passwords, or private resume files.

---

## B. Technology Stack

| Layer | Technology | Role in Skillora |
| :--- | :--- | :--- |
| **Frontend UI** | **React 18** (`react`, `react-dom`) | Component-driven interface across 12 routes |
| **Routing** | **React Router DOM v6** (`react-router-dom`) | Public routes, protected student routes, and dynamic `/students/:id` public profiles |
| **Build Tool** | **Vite v5** (`@vitejs/plugin-react`) | Fast dev server (`http://localhost:5173`) and production bundler (`client/dist/`) |
| **Styling & Brand** | **CSS3** (`style.css`, `skillora.css`, `react-overrides.css`) | Dark purple/indigo glassmorphic theme, responsive grids, interactive backgrounds |
| **Backend Runtime** | **Node.js** & **Express.js v4** | REST API (`http://localhost:5000/api`), static avatar serving, and secure file streaming |
| **Primary Database** | **MongoDB Atlas** + **Mongoose v9** | Cloud document database (`skillora_db`) with 7 schemas, indexes, and ObjectId references |
| **Authentication** | **JSON Web Tokens (`jsonwebtoken`)** | Stateless Bearer token verification (`GET /api/auth/me` restores sessions on refresh) |
| **Password Security** | **`bcryptjs`** | Pure-JS bcrypt password hashing (12 salt rounds) and hash verification |
| **File Uploads** | **Multer v2** | Disk uploads for avatars (5 MB), certificates (5 MB), and resumes (PDF/DOC/DOCX, max 5 MB) |
| **Security & Validation** | **`helmet`**, **`cors`**, **`express-validator`**, **`express-rate-limit`** | Security headers, origin allowlists, input validation, and auth/API rate limiting |
| **Rollback Tooling** | **`mysql2/promise`**, SQL backup archive | Preserved legacy MySQL connection (`server/config/db.js`) & migration script (`server/scripts/migrateMysqlToMongo.js`) |

---

## C. Complete Project Folder Structure

```text
Student-Skill-Hub/
├── .gitignore                        # Ignores OS artifacts, editor files, logs, and backups/
├── README.md                         # Main project overview, setup, and architecture guide
├── assets/                           # Shared static styling, legacy scripts, and imagery
│   ├── css/
│   │   ├── style.css                 # Landing, Auth, and Public Directory stylesheets
│   │   └── skillora.css              # Dashboard sidebar, cards, modals, and theme system
│   ├── images/                       # Skillora logos, favicons, and background photos
│   └── js/
│       └── app.js                    # Legacy vanilla JS reference client
├── *.html                            # Legacy 12-page static HTML reference pages (e.g. index.html, login.html, dashboard.html)
├── backups/                          # Local database migration backups (Git-ignored)
│   └── mysql/                        # Archived MySQL SQL dump for safe rollback
├── docs/                             # Stage-by-stage integration & MongoDB migration reports
│
├── client/                           # React + Vite Frontend Application
│   ├── .gitignore                    # Ignores node_modules/, dist/, .env, logs
│   ├── index.html                    # Vite HTML mount root (#root) + Skillora favicon
│   ├── package.json                  # Frontend scripts (dev, build, preview) & React dependencies
│   ├── package-lock.json             # Locked React/Vite dependency tree
│   ├── vite.config.js                # Vite + React plugin config
│   ├── public/                       # Static CSS, fonts, images, and favicons served at /assets/
│   └── src/
│       ├── main.jsx                  # React entry point rendering <BrowserRouter> + <App />
│       ├── App.jsx                   # Root shell wiring AuthProvider, AppRoutes, and CSS imports
│       ├── components/               # Reusable UI building blocks
│       │   ├── Avatar.jsx            # Initials / profile image avatar renderer
│       │   ├── Footer.jsx            # Shared footer navigation and branding
│       │   ├── InteractiveBackground.jsx # Parallax/hover interactive page background layer
│       │   ├── Modal.jsx             # Accessible modal dialog container
│       │   ├── Navbar.jsx            # Public & student top navigation bar
│       │   ├── ProtectedRoute.jsx    # Guards student routes until JWT auth resolves
│       │   ├── Sidebar.jsx           # Authenticated dashboard left sidebar
│       │   └── Toast.jsx             # Transient notification banner
│       ├── context/
│       │   └── AuthContext.jsx       # React Auth & portfolio state synced with Express APIs
│       ├── data/
│       │   ├── mockData.js           # Reference constants and UI option lists
│       │   └── pageBackgrounds.js    # Route-to-background visual configuration
│       ├── hooks/
│       │   ├── useBodyClass.js       # Applies page-specific body CSS classes cleanly
│       │   └── useDocumentTitle.js   # Updates browser tab titles per route
│       ├── layouts/
│       │   ├── AuthLayout.jsx        # Split-screen glassmorphic layout for Login/Register
│       │   ├── DashboardSidebarLayout.jsx # Sidebar + main workspace layout for student pages
│       │   └── PublicLayout.jsx      # Top navbar + footer layout for public routes
│       ├── pages/                    # 12 Routed React Pages
│       │   ├── LandingPage.jsx       # / (Home hero & feature overview)
│       │   ├── RegisterPage.jsx      # /register (Student signup form)
│       │   ├── LoginPage.jsx         # /login (Student login form)
│       │   ├── DashboardPage.jsx     # /dashboard (Stats, overview & Weekly Missions)
│       │   ├── ProfilePage.jsx       # /profile (Profile editing, avatar upload & visibility)
│       │   ├── SkillsPage.jsx        # /skills (Skills matrix CRUD)
│       │   ├── ProjectsPage.jsx      # /projects (Projects portfolio CRUD)
│       │   ├── CertificatesPage.jsx  # /certificates (Certificates CRUD + file upload/stream)
│       │   ├── AchievementsPage.jsx  # /achievements (Achievements CRUD + category filters)
│       │   ├── ResumePage.jsx        # /resume (Resume upload, primary selection, download/delete)
│       │   ├── StudentsPage.jsx      # /students (Public searchable student directory)
│       │   └── PublicProfilePage.jsx # /students/:id (Public showcase respecting is_public)
│       ├── routes/
│       │   └── AppRoutes.jsx         # Central React Router mapping + wildcard fallback
│       ├── services/
│       │   └── api.js                # Centralized fetch wrapper, JWT sessionStorage & resource APIs
│       ├── styles/
│       │   └── react-overrides.css   # Minor layout adjustments for React Router DOM structure
│       └── utils/
│           └── formatters.js         # Date formatting & validation helpers
│
└── server/                           # Node.js + Express + MongoDB Atlas Backend
    ├── .env                          # Local runtime secrets & MONGODB_URI (Git-ignored)
    ├── .env.example                  # Safe environment variable template without secrets
    ├── .gitignore                    # Ignores node_modules/, .env, uploads/, logs
    ├── package.json                  # Backend scripts (start, dev) & dependencies
    ├── package-lock.json             # Locked Node dependency tree
    ├── README.md                     # Detailed REST API endpoint reference
    ├── server.js                     # Express entrypoint, Helmet/CORS/rate limits, MongoDB init & routes
    ├── config/
    │   ├── mongodb.js                # Mongoose connection manager for MongoDB Atlas & DNS fallback
    │   └── db.js                     # Legacy MySQL pool config (kept intact for rollback/reference)
    ├── controllers/                  # Request validation, ownership enforcement & HTTP responses
    │   ├── authController.js         # Register, login, /me profile verify, logout
    │   ├── profileController.js      # Read/update own profile & avatar upload
    │   ├── skillsController.js       # Student skills CRUD & average progress stats
    │   ├── projectsController.js     # Student projects CRUD & public student portfolio projects
    │   ├── certificatesController.js # Certificates CRUD, upload & authorized file streaming
    │   ├── achievementsController.js # Achievements CRUD & public student portfolio achievements
    │   ├── resumesController.js      # Resume upload, primary toggle & authorized download/preview
    │   ├── missionsController.js     # Weekly Missions CRUD & deduplicated migration
    │   └── studentsController.js     # Public student directory filters/pagination & public profiles
    ├── middleware/
    │   ├── authMiddleware.js         # JWT verification (validates 24-hex MongoDB ObjectId user IDs)
    │   ├── errorMiddleware.js        # 404 handler & sanitized global JSON error responses
    │   └── uploadMiddleware.js       # Multer MIME/extension/size checks for avatars, certs & resumes
    ├── models/                       # MongoDB query abstraction layer + Mongoose schemas
    │   ├── mongoose/                 # Mongoose schemas & helpers (7 collections)
    │   │   ├── index.js              # Exports all 7 Mongoose models
    │   │   ├── schemaHelpers.js      # Shared JSON serialization (_id -> id, strip __v/secrets)
    │   │   ├── User.js               # users collection schema
    │   │   ├── Skill.js              # skills collection schema
    │   │   ├── Project.js            # projects collection schema
    │   │   ├── Certificate.js        # certificates collection schema
    │   │   ├── Achievement.js        # achievements collection schema
    │   │   ├── Resume.js             # resumes collection schema (unique primary-resume index)
    │   │   └── Mission.js            # missions collection schema
    │   ├── userModel.js              # User lookup, creation & profile update methods
    │   ├── skillModel.js             # Skill CRUD & statistics methods
    │   ├── projectModel.js           # Project CRUD & public showcase queries
    │   ├── certificateModel.js       # Certificate CRUD & public showcase queries
    │   ├── achievementModel.js       # Achievement CRUD & category breakdowns
    │   ├── resumeModel.js            # Resume CRUD & atomic primary-resume selection
    │   ├── missionModel.js           # Weekly Mission CRUD methods
    │   └── studentModel.js           # Public directory aggregation, Escaped RegEx search & profile fetch
    ├── routes/                       # Express route definitions + express-validator rules
    │   ├── authRoutes.js
    │   ├── profileRoutes.js
    │   ├── skillsRoutes.js
    │   ├── projectsRoutes.js
    │   ├── certificatesRoutes.js
    │   ├── achievementsRoutes.js
    │   ├── resumesRoutes.js
    │   ├── missionsRoutes.js
    │   └── studentsRoutes.js
    ├── scripts/
    │   └── migrateMysqlToMongo.js    # One-time MySQL-to-MongoDB Atlas data migration utility
    ├── uploads/                      # Disk storage for uploaded files (Git-ignored except .gitkeep/samples)
    │   ├── avatars/
    │   ├── certificates/
    │   └── resumes/
    └── utils/
        └── controllerHelpers.js      # Shared ObjectId parsing, validation & ownership error helpers
```

---

## D. Frontend Architecture (`client/`)

1. **Entry & Routing (`main.jsx`, `App.jsx`, `routes/AppRoutes.jsx`):**
   - Renders 12 routes covering public pages (`/`, `/register`, `/login`, `/students`, `/students/:id`) and protected student workspace pages (`/dashboard`, `/profile`, `/skills`, `/projects`, `/certificates`, `/achievements`, `/resume`).
2. **Centralized API Layer (`client/src/services/api.js`):**
   - Connects to the backend using `API_BASE_URL` (defaults to `http://localhost:5000/api`, configurable via `VITE_API_URL`).
   - Attaches `Authorization: Bearer <token>` on authenticated requests and sends `FormData` cleanly for avatar, certificate, and resume uploads.
3. **Authentication State (`client/src/context/AuthContext.jsx`):**
   - Stores the active JWT in `window.sessionStorage` under `skillora_auth_token` (passwords are never stored client-side).
   - On page reload, validates the stored token against `GET /api/auth/me` and clears stale/expired sessions automatically.

---

## E. Backend Architecture (`server/`)

```mermaid
flowchart LR
  ReactApp["React UI (localhost:5173)"] --> ApiClient["client/src/services/api.js"]
  ApiClient -->|"HTTP JSON / Multipart + JWT"| ExpressServer["Express API (localhost:5000/api)"]
  ExpressServer --> AuthGuard["authMiddleware.js (JWT + ObjectId Check)"]
  AuthGuard --> Controllers["server/controllers/*"]
  Controllers --> DomainModels["server/models/*Model.js"]
  DomainModels --> MongooseModels["server/models/mongoose/*"]
  MongooseModels --> MongoAtlas[("MongoDB Atlas: skillora_db")]
  ExpressServer --> MulterDisk["server/uploads/{avatars,certificates,resumes}"]
```

- **CORS & Security:** Configured with `helmet`, bounded JSON/form parsers (`1mb`), `express-rate-limit` (stricter limits on `/api/auth/login` and `/api/auth/register`), and origin allowlists supporting Vite (`http://localhost:5173`) and `CLIENT_URL`.
- **Private Uploads:** Student avatars are served publicly via `/uploads/avatars`, while certificates and resumes are streamed strictly through authenticated endpoints (`GET /api/certificates/:id/file`, `GET /api/resumes/:id/file`) after ownership verification.

---

## F. Database Architecture (MongoDB Atlas — `skillora_db`)

Skillora uses **MongoDB Atlas** through **Mongoose** with database name `skillora_db` (configurable via `MONGODB_DB_NAME`). Every student-owned document links to its owner via `user_id` (`ObjectId` referencing `users`), and Mongoose serialization converts `_id` to string `id` for clean frontend consumption.

### Seven MongoDB Collections

| Collection | Mongoose Model | Purpose & Key Relationships |
| :--- | :--- | :--- |
| **`users`** | `User` (`User.js`) | Student accounts (`name`, unique lowercase `email`, `password` with `select: false`, `department`, `college`, `bio`, `avatar_initials`, `profile_picture`, `is_public`, `graduation_year`) |
| **`skills`** | `Skill` (`Skill.js`) | Student skills matrix (`user_id` -> `User`, `name`, `category`, `proficiency_level`, `progress` `0–100`) with case-insensitive per-student unique skill name index |
| **`projects`** | `Project` (`Project.js`) | Portfolio projects (`user_id` -> `User`, `title`, `description`, `technologies`, `project_url`, `github_url`, `status`) |
| **`certificates`** | `Certificate` (`Certificate.js`) | Uploaded/linked certifications (`user_id` -> `User`, `title`, `issuing_organization`, `issue_date`, `credential_id`, `credential_url`, `certificate_file`) |
| **`achievements`** | `Achievement` (`Achievement.js`) | Categorized student awards/hackathons (`user_id` -> `User`, `title`, `description`, `category`, `achievement_date`, `issuing_organization`, `credential_url`) |
| **`resumes`** | `Resume` (`Resume.js`) | Uploaded student resumes (`user_id` -> `User`, `file_name`, `file_path`, `file_type`, `file_size`, `is_primary`) with partial unique index enforcing at most one primary resume per student |
| **`missions`** | `Mission` (`Mission.js`) | Weekly learning goals (`user_id` -> `User`, `title`, `is_completed`) |

### Inspecting Collections in MongoDB Atlas

1. Sign in to **MongoDB Atlas** ([https://cloud.mongodb.com](https://cloud.mongodb.com)) and open your project cluster.
2. Click **Browse Collections** (or open the **Data Explorer** tab).
3. Expand the **`skillora_db`** database on the left sidebar to view and query all seven collections: `users`, `skills`, `projects`, `certificates`, `achievements`, `resumes`, and `missions`.
4. Alternatively, connect via **MongoDB Compass** using your Atlas connection string and select database **`skillora_db`**.

---

## G. Environment Variables (`server/.env`)

Create `server/.env` from `server/.env.example` (never commit `server/.env` to Git):

```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# MongoDB Atlas Connection (Primary Application Database)
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/?appName=Cluster0
MONGODB_DB_NAME=skillora_db

# JWT Authentication
JWT_SECRET=<replace_with_long_random_secret_min_16_chars>
JWT_EXPIRES_IN=24h

# Legacy MySQL Settings (Preserved only for rollback / migration script)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=skillora_db
```

> **Optional Frontend Variable (`client/.env`):** Set `VITE_API_URL=http://localhost:5000/api` if the backend runs on a custom host or port.

---

## H. Installation & Running Locally

### 1. Install Dependencies

Open a terminal in the project root (`Student-Skill-Hub/`):

```powershell
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 2. Start Backend & Frontend Servers

Run two terminals simultaneously:

**Terminal 1 — Backend API (`http://localhost:5000`):**

```powershell
cd server
npm start
```

Expected startup log confirms MongoDB Atlas connection and listening port (`http://localhost:5000/api/health`).

**Terminal 2 — React + Vite Frontend (`http://localhost:5173`):**

```powershell
cd client
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser.

### 3. Build Frontend for Production

```powershell
cd client
npm run build
```

Outputs optimized static assets to `client/dist/`.

---

## I. How Authentication & API Communication Work

- **API Base URL:** `http://localhost:5000/api`
- **Registration (`POST /api/auth/register`):** Validates name, unique email, password (min 6 chars), department, and college; hashes the password with `bcryptjs` (12 salt rounds); stores the student in the MongoDB `users` collection; and returns a signed JWT plus sanitized student profile (`id` as a 24-character ObjectId string).
- **Login (`POST /api/auth/login`):** Fetches the student from MongoDB `users` (explicitly selecting hidden `password` field), verifies the password hash with `bcryptjs.compare()`, and returns a JWT token + student summary.
- **Session Restoration (`GET /api/auth/me`):** React sends the stored `sessionStorage` JWT in `Authorization: Bearer <token>`. The middleware validates the signature and verifies that `decoded.id` is a valid MongoDB ObjectId before returning the current student record.
- **Logout (`POST /api/auth/logout`):** Clears the client `sessionStorage` token and redirects protected routes back to `/login`.

---

## J. Security & Rollback Safety

- **No Secrets Committed:** `server/.env` (excluded via `server/.gitignore`) and `backups/` (excluded via root `.gitignore`) are ignored by Git.
- **Private Data & File Access:** Passwords are excluded via `select: false` and serialized out of API JSON. Public student endpoints enforce `is_public: true` and strip private emails, resumes, and disk paths.
- **Preserved Rollback Artifacts:** `mysql2`, `server/config/db.js`, `server/scripts/migrateMysqlToMongo.js`, `backups/mysql/`, and stage reports in `docs/` remain preserved until final cleanup.
