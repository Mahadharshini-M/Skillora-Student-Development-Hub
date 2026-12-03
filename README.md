# Skillora – Learn, Practice, Grow

### Student Development Hub (Full-Stack Web Application)

Skillora is a full-stack **Student Development Hub** built to help students organize, track, and showcase their skills, projects, certificates, achievements, and career documents in one unified platform.

---

## Architecture Overview

Skillora uses a decoupled frontend + REST API backend architecture:

- **Frontend:** HTML5, CSS3 (`assets/css/style.css`, `assets/css/skillora.css`), and Vanilla JavaScript (`assets/js/app.js`). Preserves a purple-indigo glassmorphism theme with responsive desktop, tablet, and mobile layouts.
- **Backend:** Node.js + Express.js REST API (`server/server.js`) structured into `config/`, `models/`, `controllers/`, `routes/`, and `middleware/`.
- **Database:** MySQL (`mysql2/promise` connection pool) with foreign-key relationships (`ON DELETE CASCADE`) and backward-compatible schema initialization in `server/config/db.js`.
- **Authentication:** `bcrypt` password hashing (12 rounds) and JSON Web Tokens (`jsonwebtoken`) passed via `Authorization: Bearer <token>`.

---

## Project Structure

```text
Student-Skill-Hub/
├── index.html                  # Landing page
├── register.html               # Student registration
├── login.html                  # Student login
├── dashboard.html              # Authenticated student overview & stats
├── profile.html                # Profile details, avatar upload, graduation year & visibility toggle
├── skills.html                 # Skills matrix CRUD & proficiency progress sliders
├── projects.html               # Student projects CRUD & status filters
├── certificates.html           # Certificates CRUD & private PDF/image upload
├── achievements.html           # Achievements timeline CRUD & category filters
├── resume.html                 # Private resume upload (PDF/DOC/DOCX) & primary selection
├── students.html               # Public Student Directory (search, filters, pagination)
├── public-profile.html         # Public portfolio showcase (?studentId=<id> or curated ?student=<slug>)
├── assets/
│   ├── css/
│   │   ├── style.css
│   │   └── skillora.css
│   ├── images/
│   └── js/
│       └── app.js
├── docs/
├── netlify.toml                  # Netlify static hosting, security headers & API proxy redirects
├── render.yaml                   # Render Node.js web service blueprint
└── server/
    ├── config/db.js
    ├── controllers/            # auth, profile, skills, projects, certificates, achievements, resumes, students, missions
    ├── middleware/             # authMiddleware, uploadMiddleware, errorMiddleware
    ├── models/                 # userModel, skillModel, projectModel, certificateModel, achievementModel, resumeModel, studentModel, missionModel
    ├── routes/                 # API route modules
    ├── uploads/                # default local upload root (overridable via UPLOAD_DIR in production)
    ├── .env.example
    ├── .env.production.example # Production environment variable template (Cloud MySQL, TLS, UPLOAD_DIR, JWT)
    ├── package.json
    ├── README.md               # Detailed API, database & deployment documentation
    └── server.js
```

---

## Implemented Modules (Stages 1–12)

1. **Landing Page (`index.html`)** — Platform overview and navigation entry point.
2. **Registration (`register.html`)** — Validated account creation (`POST /api/auth/register`) with duplicate email checks.
3. **Login (`login.html`)** — Authenticated login (`POST /api/auth/login`), expired-session detection, and protected route redirects.
4. **Dashboard (`dashboard.html`)** — Live MySQL stats for tracked skills, average progress, weekly missions, earned achievements, and primary resume status.
5. **Profile Management (`profile.html`)** — Edit name, department, college, bio, optional graduation year, profile avatar upload, and directory visibility (`is_public`).
6. **Skills Matrix (`skills.html`)** — Add, edit, update progress, and delete student skills with duplicate-name prevention.
7. **Projects (`projects.html`)** — Add, edit, filter (`Completed`, `In Progress`, `Planned`), and delete projects with demo/GitHub links.
8. **Certificates (`certificates.html`)** — Manage credentials and securely upload/view/replace PDF or image certificates.
9. **Achievements (`achievements.html`)** — Timeline CRUD across Academic, Hackathon, Competition, Leadership, Certification, Sports, Extracurricular, and Other categories.
10. **Resume Management (`resume.html`)** — Private multi-resume upload (`PDF`, `DOC`, `DOCX`, max 5 MB), primary resume selection, PDF preview, and authenticated download.
11. **Student Directory (`students.html`)** — Live search (name, department, college, skills, graduation year), filters (`Computer Science`, `Information Technology`, `AI & Data Science`, `2027 Batch`), pagination, and curated sample cards.
12. **Public Profile (`public-profile.html`)** — Scoped showcase displaying permitted public fields for real accounts (`?studentId=<id>`) and curated showcase profiles (`?student=<slug>`).

---

## Database Tables & Relationships

All tables live in MySQL (`skillora_db` by default) and use `ON DELETE CASCADE` on `user_id` referencing `users(id)`:

- `users`: `id`, `name`, `email` (UNIQUE), `password` (bcrypt hash), `department`, `college`, `bio`, `avatar_initials`, `profile_picture`, `is_public`, `graduation_year`, timestamps.
- `skills`: `id`, `user_id` (FK, indexed), `name`, `category`, `proficiency_level`, `progress`, timestamps (`UNIQUE(user_id, name)`).
- `projects`: `id`, `user_id` (FK, indexed), `title`, `description`, `technologies`, `project_url`, `github_url`, `status`, timestamps.
- `certificates`: `id`, `user_id` (FK, indexed), `title`, `issuing_organization`, `issue_date`, `credential_id`, `credential_url`, `certificate_file`, timestamps.
- `achievements`: `id`, `user_id` (FK, indexed), `title`, `description`, `category`, `achievement_date`, `issuing_organization`, `credential_url`, timestamps.
- `resumes`: `id`, `user_id` (FK, indexed), `file_name`, `file_path`, `file_type`, `file_size`, `is_primary`, timestamps.
- `missions`: `id`, `user_id` (FK, indexed), `title`, `is_completed`, timestamps.

---

## API Endpoint Summary

| Group | Endpoints | Access |
|---|---|---|
| **Health** | `GET /api/health` | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | Public / JWT |
| **Profile** | `GET /api/profile`, `PUT /api/profile`, `POST /api/profile/avatar` | JWT Required |
| **Skills** | `GET /api/skills`, `POST /api/skills`, `PUT /api/skills/:id`, `DELETE /api/skills/:id` | JWT Required |
| **Projects** | `GET /api/projects`, `POST /api/projects`, `PUT /api/projects/:id`, `DELETE /api/projects/:id`, `GET /api/projects/public/:studentId` | JWT / Scoped Public |
| **Certificates** | `GET /api/certificates`, `POST /api/certificates`, `PUT /api/certificates/:id`, `DELETE /api/certificates/:id`, `GET /api/certificates/:id/file`, `GET /api/certificates/public/:studentId` | JWT / Scoped Public |
| **Achievements** | `GET /api/achievements`, `POST /api/achievements`, `PUT /api/achievements/:id`, `DELETE /api/achievements/:id`, `GET /api/achievements/public/:studentId` | JWT / Scoped Public |
| **Resumes** | `GET /api/resumes`, `POST /api/resumes`, `PUT /api/resumes/:id/primary`, `DELETE /api/resumes/:id`, `GET /api/resumes/:id/file` | JWT Required (Private) |
| **Weekly Missions** | `GET /api/missions`, `POST /api/missions`, `POST /api/missions/migrate`, `PUT /api/missions/:id`, `DELETE /api/missions/:id` | JWT Required |
| **Directory & Profiles** | `GET /api/students`, `GET /api/students/:id` | Scoped Public (`is_public = TRUE`) |

For detailed request/response payloads and security controls, see [server/README.md](server/README.md).

---

## Authentication, File Upload & Privacy Architecture

- **Authentication Workflow:** Registration and login return a signed JWT stored in `sessionStorage` (`skillora_auth_token`). Protected HTML pages verify sessions via `GET /api/auth/me` on load and redirect expired/unauthenticated sessions to `login.html`.
- **Upload Security:** Multer enforces MIME + file-extension allowlists and a 5 MB size cap, generates isolated filenames (`avatar-student-...`, `cert-student-...`, `resume-student-...`), and sanitizes filenames with `path.basename()`.
- **Private File Isolation:** Only `uploads/avatars/` is served statically (`Cross-Origin-Resource-Policy: cross-origin`). `uploads/certificates/` and `uploads/resumes/` are **not** publicly served; downloads go exclusively through owner-verified authenticated endpoints (`GET /api/certificates/:id/file` and `GET /api/resumes/:id/file`).
- **Directory & Public Profile Privacy:** Private emails, password hashes, resume metadata/files, and hidden accounts (`is_public = FALSE`) are never returned on directory or public showcase endpoints.

---

## Local Setup & Testing Instructions

### 1. Prerequisites
- Node.js v20+
- MySQL Server (running locally on port `3306` or configured via `.env`)

### 2. Configure & Start Backend
```bash
cd server
npm install
# Copy .env.example to .env and verify DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET
npm start
```
The backend initializes the `skillora_db` database and tables non-destructively on startup and listens on `http://localhost:5000`.

### 3. Serve Frontend
Serve the repository root (for example via VS Code Live Server or `npx http-server -p 5500`) and open `http://localhost:5500/index.html`.

### 4. Syntax Checks
```bash
node -c assets/js/app.js
node -c server/server.js
```

---

## Known Limitations & Production Notes

- **File Storage on Free Containers:** `UPLOAD_DIR` supports mounting a persistent disk (for example `/var/data/uploads`) so uploaded avatars, certificates, and resumes persist across deploys. Free container tiers without persistent disks clear ephemeral `./uploads` on redeploy until a persistent disk or external object storage is attached.
- **Inline Resume Preview:** `.doc` and `.docx` resumes download via authenticated fetch rather than rendering inline inside `<iframe>` previews (browser limitation).
- **Legacy Account Graduation Year:** Existing students created before adding `graduation_year` retain `graduation_year = NULL` until updated on `profile.html`, so batch filters only match accounts with that graduation year saved (plus curated demo profiles).
- **Manual Cloud Provisioning:** `render.yaml`, `netlify.toml`, and `server/.env.production.example` prepare full production deployment; update the backend target URL placeholder in `netlify.toml` and supply managed MySQL credentials (`DATABASE_URL` or `DB_*`) in your hosting provider dashboard.
