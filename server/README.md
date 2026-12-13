# Skillora Backend API (Node.js + Express + MongoDB Atlas)

REST API backend service for **Skillora – Learn • Practice • Grow (Student Skill Development & Portfolio Hub)**, powered by **Node.js**, **Express.js**, and **MongoDB Atlas** via **Mongoose**.

- **API Base URL:** `http://localhost:5000/api`
- **Primary Database:** MongoDB Atlas (`skillora_db`)
- **Frontend Origin (Default):** `http://localhost:5173` (React + Vite)

---

## 📁 Architecture & Directory Structure

```text
server/
├── config/
│   ├── mongodb.js                # Mongoose connection manager for MongoDB Atlas + DNS SRV fallback
│   └── db.js                     # Legacy MySQL pool configuration (preserved for rollback/migration)
├── controllers/
│   ├── authController.js         # Registration, login, session verification (/me) & logout
│   ├── profileController.js      # Authenticated profile retrieval/updates & avatar uploads
│   ├── skillsController.js       # Skills Matrix CRUD & progress metrics
│   ├── projectsController.js     # Projects CRUD & public student project showcase
│   ├── certificatesController.js # Certificates CRUD, upload & authorized document streaming
│   ├── achievementsController.js # Achievements CRUD & public student showcase
│   ├── resumesController.js      # Resume upload, primary selection & authorized file download
│   ├── missionsController.js     # Weekly Missions CRUD & deduplicated batch migration
│   └── studentsController.js     # Public student directory search/filters/pagination & public profiles
├── middleware/
│   ├── authMiddleware.js         # JWT verification & MongoDB ObjectId validation
│   ├── errorMiddleware.js        # 404 handler & global error JSON formatter
│   └── uploadMiddleware.js       # Multer disk storage, MIME/extension & 5 MB size enforcement
├── models/
│   ├── mongoose/                 # Seven Mongoose collection schemas + helpers
│   │   ├── index.js              # Exports User, Skill, Project, Certificate, Achievement, Resume, Mission
│   │   ├── schemaHelpers.js      # Converts ObjectId _id to string id and strips internal fields
│   │   ├── User.js               # users collection
│   │   ├── Skill.js              # skills collection
│   │   ├── Project.js            # projects collection
│   │   ├── Certificate.js        # certificates collection
│   │   ├── Achievement.js        # achievements collection
│   │   ├── Resume.js             # resumes collection (partial unique index on primary resume)
│   │   └── Mission.js            # missions collection
│   ├── userModel.js              # User document queries & profile visibility updates
│   ├── skillModel.js             # Skill queries, uniqueness checks & average progress
│   ├── projectModel.js           # Project queries & public portfolio reads
│   ├── certificateModel.js       # Certificate queries & public portfolio reads
│   ├── achievementModel.js       # Achievement queries & category statistics
│   ├── resumeModel.js            # Resume queries & atomic primary-resume toggle
│   ├── missionModel.js           # Weekly Mission queries & batch import
│   └── studentModel.js           # Public directory aggregation, Escaped RegEx search & profile fetch
├── routes/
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
│   └── migrateMysqlToMongo.js    # Preserved MySQL -> MongoDB Atlas migration script
├── uploads/                      # Uploaded runtime files (Git-ignored)
│   ├── avatars/
│   ├── certificates/
│   └── resumes/
├── utils/
│   └── controllerHelpers.js      # Shared ObjectId parsing, validation & HTTP status helpers
├── .env                          # Local environment configuration & secrets (Git-ignored)
├── .env.example                  # Safe environment template
├── .gitignore                    # Ignores node_modules/, .env, uploads/, and logs
├── package.json                  # Dependencies and start scripts
├── package-lock.json             # Locked dependency graph
├── README.md                     # Backend API documentation
└── server.js                     # Express initialization, security middleware & route mounting
```

---

## 🛠️ Tech Stack

- **Runtime:** Node.js (v20+)
- **Framework:** Express.js 4 (`express`)
- **Primary Database & ODM:** MongoDB Atlas (`skillora_db`) with Mongoose 9 (`mongoose`)
- **Authentication:** JSON Web Tokens (`jsonwebtoken`)
- **Password Hashing:** `bcryptjs` (12 salt rounds, pure JavaScript — no native build steps)
- **File Uploads:** Multer 2 (`multer`)
- **Validation & Security:** `express-validator`, `helmet`, `cors`, `express-rate-limit`
- **Legacy Rollback Utility:** `mysql2` preserved alongside `server/config/db.js` and `server/scripts/migrateMysqlToMongo.js`

---

## ⚙️ Environment Configuration

Copy `.env.example` to `.env` inside `server/` and configure your values (never commit `server/.env` or paste real credentials into documentation):

```env
# Server Configuration
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# MongoDB Atlas Configuration (Primary Database)
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster-host>/?appName=Cluster0
MONGODB_DB_NAME=skillora_db

# JWT Authentication
JWT_SECRET=<replace_with_strong_secret_at_least_16_chars>
JWT_EXPIRES_IN=24h

# Legacy MySQL Configuration (Preserved for rollback / migration script)
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=skillora_db
```

---

## 🚀 Installing & Running the Server

```powershell
# 1. Navigate to the backend directory
cd server

# 2. Install dependencies
npm install

# 3. Start in development mode (auto-restart if nodemon is available)
npm run dev

# Or start normally
npm start
```

Verify the server is running and connected to MongoDB Atlas by opening:

`GET http://localhost:5000/api/health`

---

## 🗄️ MongoDB Atlas Collections (`skillora_db`)

| Collection | Mongoose Model | Ownership Field | Notes |
| :--- | :--- | :--- | :--- |
| `users` | `User` | `_id` (ObjectId) | Unique lowercase `email`, hidden `password` (`select: false`), `is_public`, `graduation_year` |
| `skills` | `Skill` | `user_id` -> `User` | Case-insensitive unique `(user_id, name)` index, `progress` (`0–100`) |
| `projects` | `Project` | `user_id` -> `User` | Project title, description, technologies, `github_url`, `project_url`, `status` |
| `certificates` | `Certificate` | `user_id` -> `User` | Issuing org, `issue_date`, `credential_id`, `credential_url`, `certificate_file` |
| `achievements` | `Achievement` | `user_id` -> `User` | Enum-validated `category`, `achievement_date`, optional org & URL |
| `resumes` | `Resume` | `user_id` -> `User` | Metadata + partial unique index allowing at most one `is_primary: true` per student |
| `missions` | `Mission` | `user_id` -> `User` | Weekly mission `title` and boolean `is_completed` |

### How to Inspect Collections in MongoDB Atlas

1. Log in to **MongoDB Atlas** and select your cluster.
2. Open **Browse Collections** (Data Explorer).
3. Choose the **`skillora_db`** database to inspect live documents across `users`, `skills`, `projects`, `certificates`, `achievements`, `resumes`, and `missions`.
4. To view collections locally, connect **MongoDB Compass** with your Atlas cluster URI and select `skillora_db`.

---

## 🔐 How Registration, Login & Session Verification Work

1. **Registration (`POST /api/auth/register`):** Validates request fields with `express-validator`, checks for an existing lowercase `email` in `users`, hashes the password using `bcryptjs` (12 salt rounds), inserts the new MongoDB document, and returns a signed JWT plus the user object (`id` as a 24-character hex ObjectId string).
2. **Login (`POST /api/auth/login`):** Queries `users` with `.select('+password')`, compares the plaintext password against the stored bcrypt hash via `bcryptjs.compare()`, and returns a JWT token (`JWT_EXPIRES_IN`, default `24h`) plus user metadata.
3. **Session Verification (`GET /api/auth/me`):** Protected by `authenticateToken` (`server/middleware/authMiddleware.js`). Validates the Bearer JWT, ensures `decoded.id` matches a 24-character MongoDB ObjectId (`^[a-fA-F0-9]{24}$`), fetches the student document, and returns the sanitized profile. Legacy pre-migration numeric JWT IDs are rejected with `401` so users cleanly re-authenticate against MongoDB.
4. **Logout (`POST /api/auth/logout`):** Returns confirmation JSON while the React client clears `skillora_auth_token` from `sessionStorage`.

---

## 📡 API Endpoints (`http://localhost:5000/api`)

All ID parameters (`:id`, `:studentId`) accept valid 24-character MongoDB ObjectId strings (e.g. `675b9e2c4a1d2f001234abcd`).

### 1. Health Check
- **Route:** `GET /api/health`
- **Response (200 OK in development):**
  ```json
  {
    "status": "ok",
    "service": "Skillora - Student Development Hub REST API",
    "environment": "development",
    "timestamp": "2026-12-12T14:00:00.000Z",
    "uptimeSeconds": 42,
    "storage": {
      "persistentUploadDirConfigured": false
    },
    "database": {
      "connected": true,
      "engine": "mongodb",
      "name": "skillora_db",
      "message": "Connected successfully to MongoDB Atlas"
    },
    "mongodb": {
      "connected": true,
      "database": "skillora_db",
      "message": "Connected successfully to MongoDB Atlas"
    }
  }
  ```

### 2. Authentication (`/api/auth`)
- `POST /api/auth/register` — Register student (`name`, `email`, `password`, optional `department`, `college`) -> returns `201`, `token`, and `user`.
- `POST /api/auth/login` — Authenticate student (`email`, `password`) -> returns `200`, `token`, and `user`.
- `GET /api/auth/me` — **JWT Required.** Returns authenticated student `user` profile.
- `POST /api/auth/logout` — Stateless logout confirmation.

### 3. Student Profile (`/api/profile`) — *JWT Required*
- `GET /api/profile` — Retrieve logged-in student profile (`id`, `name`, `email`, `department`, `college`, `bio`, `avatar_initials`, `profile_picture`, `is_public`, `graduation_year`, `created_at`, `updated_at`).
- `PUT /api/profile` — Update `name`, `department`, `college`, `bio`, `is_public`, and/or `graduation_year` (`1990–2100`).
- `POST /api/profile/avatar` — Upload multipart image (`avatar` field, PNG/JPEG/WebP up to 5 MB) or set `{ "avatarUrl": "https://..." }`.

### 4. Skills Matrix (`/api/skills`) — *JWT Required*
- `GET /api/skills` — List student skills + `{ stats: { total, averageProgress, categories } }`.
- `POST /api/skills` — Add skill (`name`, `category`, `proficiency_level` [`Beginner` | `Intermediate` | `Advanced`], `progress` `0–100`).
- `PUT /api/skills/:id` — Update skill owned by authenticated student.
- `DELETE /api/skills/:id` — Delete skill owned by authenticated student.

### 5. Projects (`/api/projects`)
- `GET /api/projects` (**JWT**) — List logged-in student's projects (`stats` included).
- `POST /api/projects` (**JWT**) — Add project (`title`, optional `description`, `technologies`, `project_url`, `github_url`, `status` [`In Progress` | `Completed` | `Planned`]).
- `PUT /api/projects/:id` (**JWT**) — Update owned project.
- `DELETE /api/projects/:id` (**JWT**) — Delete owned project.
- `GET /api/projects/public/:studentId` (Public if `user.is_public === true`) — List student's public projects.

### 6. Certificates (`/api/certificates`)
- `GET /api/certificates` (**JWT**) — List logged-in student's certificates.
- `POST /api/certificates` (**JWT**, JSON or Multipart `certificate_file`) — Add certificate (`title`, `issuing_organization`, `issue_date`, optional `credential_id`, `credential_url`, `certificate_file` PDF/JPG/PNG/WebP max 5 MB).
- `PUT /api/certificates/:id` (**JWT**, JSON or Multipart `certificate_file`) — Update owned certificate and optionally replace file.
- `DELETE /api/certificates/:id` (**JWT**) — Delete owned certificate and unlink stored file.
- `GET /api/certificates/:id/file` (**JWT**) — Stream private certificate file only to its owner (`?download=1` supported).
- `GET /api/certificates/public/:studentId` (Public if `user.is_public === true`) — Public certificate summary (omits internal `certificate_file` disk path).

### 7. Achievements (`/api/achievements`)
- `GET /api/achievements` (**JWT**) — List logged-in student's achievements + category stats.
- `POST /api/achievements` (**JWT**) — Create achievement (`title`, `category` [`Academic`, `Hackathon`, `Competition`, `Leadership`, `Certification`, `Sports`, `Extracurricular`, `Other`], `achievement_date`, optional `description`, `issuing_organization`, `credential_url`).
- `PUT /api/achievements/:id` (**JWT**) — Update owned achievement.
- `DELETE /api/achievements/:id` (**JWT**) — Delete owned achievement.
- `GET /api/achievements/public/:studentId` (Public if `user.is_public === true`) — Public achievement showcase.

### 8. Resumes (`/api/resumes`) — *JWT Required*
- `GET /api/resumes` — List logged-in student's uploaded resumes and primary selection.
- `POST /api/resumes` — Upload resume (`resume` multipart field: PDF, DOC, DOCX up to 5 MB; optional `is_primary`).
- `PUT /api/resumes/:id/primary` — Atomically mark one resume as primary and clear `is_primary` on all other resumes for that student.
- `DELETE /api/resumes/:id` — Delete resume metadata and unlink disk file.
- `GET /api/resumes/:id/file` — Preview inline or download (`?download=1`) owned resume file.

### 9. Weekly Missions (`/api/missions`) — *JWT Required*
- `GET /api/missions` — Retrieve logged-in student's weekly missions (`{ count, completedCount, missions }`).
- `POST /api/missions` — Create weekly mission (`title`, optional `is_completed`).
- `POST /api/missions/migrate` — Batch import legacy missions cleanly with case-insensitive deduplication.
- `PUT /api/missions/:id` — Toggle `is_completed` or update `title`.
- `DELETE /api/missions/:id` — Delete mission owned by student.

### 10. Student Directory & Public Profiles (`/api/students`)
- `GET /api/students` — Searchable, paginated public student directory (`search`, `department`, `skill`, `graduation_year`, `page`, `limit`). Regex search input is escaped safely. Returns only opted-in (`is_public: true`) students without private `email`, `password`, or `resumes`.
- `GET /api/students/:id` — Retrieve public student profile (`400` invalid ObjectId, `403` private profile, `404` non-existent student) along with public `skills`, `projects`, `certificates`, `achievements`, and `counts`.

---

## 🔒 Security Architecture

1. **JWT + Ownership Isolation:** Protected endpoints require `Authorization: Bearer <token>` and derive student identity solely from `req.user.id`.
2. **Private File Protection:** Certificates (`uploads/certificates/`) and Resumes (`uploads/resumes/`) are never exposed via public static paths; downloads enforce token verification and owner checks (`401`/`404`).
3. **Upload Sanitization & Path Safety:** Multer checks MIME + file extension + 5 MB limits and writes server-generated filenames; reads/unlinks sanitize filenames with `path.basename`.
4. **Password & Secret Hygiene:** Passwords are stored exclusively as `bcryptjs` hashes, excluded from queries (`select: false`), and stripped in JSON serialization. MongoDB connection strings are sanitized (`sanitizeMongoMessage`) before logging or returning health status.
5. **Production Hardening:** `helmet` security headers, reverse-proxy HTTPS enforcement (`trust proxy = 1`), `express-rate-limit` on `/api/*` and `/api/auth/{login,register}`, and `NODE_ENV=production` checks rejecting short `JWT_SECRET` values.
