# Skillora Backend API (Stage 12: Production Readiness & Release)

Node.js + Express + MySQL backend service for **Skillora – Learn, Practice, Grow (Student Development Hub)**.

---

## 📁 Architecture & Directory Structure

```text
Student-Skill-Hub/
├── assets/                     # Frontend styles, scripts, images
│   ├── css/
│   │   ├── style.css
│   │   └── skillora.css
│   └── js/
│       └── app.js              # Frontend client with directory, public profile, resume, achievement, certificate, project, skill, profile & auth integration
├── docs/                       # Project documentation
├── index.html, students.html, public-profile.html... # Frontend web pages
└── server/                     # Backend API Service
    ├── config/
    │   └── db.js               # MySQL pool & schema initialization with migrations
    ├── controllers/
    │   ├── achievementsController.js # Achievements CRUD, stats & public portfolio controllers
    │   ├── authController.js   # Registration, login, session & logout controllers
    │   ├── certificatesController.js # Certificates CRUD & secure document download controllers
    │   ├── missionsController.js # Weekly Missions CRUD & legacy migration controllers
    │   ├── profileController.js# View & update profile, avatar upload controllers
    │   ├── projectsController.js# Project CRUD & public portfolio controllers
    │   ├── resumesController.js# Resume upload, primary selection & secure file streaming controllers
    │   ├── skillsController.js # Skills Matrix CRUD & statistics controllers
    │   └── studentsController.js # Public student directory search/filter/pagination & public profile controllers
    ├── middleware/
    │   ├── authMiddleware.js   # JWT authentication & session verification
    │   ├── errorMiddleware.js  # 404 & global error handling
    │   └── uploadMiddleware.js # Multer file upload & avatar/certificate/resume validation
    ├── models/
    │   ├── achievementModel.js # Achievements table queries & operations
    │   ├── certificateModel.js # Certificates table queries & operations
    │   ├── missionModel.js     # Weekly Missions table queries & deduplicated batch migration
    │   ├── projectModel.js     # Projects table queries & operations
    │   ├── resumeModel.js      # Resumes table queries & atomic primary toggle transactions
    │   ├── skillModel.js       # Skills table queries & metrics
    │   ├── studentModel.js     # Scoped public directory & public profile queries
    │   └── userModel.js        # User database operations & profile visibility queries
    ├── routes/
    │   ├── achievementsRoutes.js # Student achievements route definitions
    │   ├── authRoutes.js       # Authentication route definitions
    │   ├── certificatesRoutes.js # Student certificates route definitions
    │   ├── missionsRoutes.js   # Weekly Missions route definitions
    │   ├── profileRoutes.js    # Student profile route definitions
    │   ├── projectsRoutes.js   # Student projects route definitions
    │   ├── resumesRoutes.js    # Student resume route definitions
    │   ├── skillsRoutes.js     # Skills Matrix route definitions
    │   └── studentsRoutes.js   # Public student directory & public profile routes
    ├── uploads/
    │   ├── avatars/            # Uploaded student avatar images (Git-ignored)
    │   ├── certificates/       # Uploaded certificate documents (Git-ignored)
    │   └── resumes/            # Uploaded private student resumes (Git-ignored)
    ├── .env                    # Environment variables (private)
    ├── .env.example            # Environment variables template
    ├── .gitignore              # Ignores node_modules, .env, uploads, and logs
    ├── package.json            # Node dependencies and scripts
    ├── README.md               # Backend documentation
    └── server.js               # Application entry point
```

---

## 🛠️ Tech Stack

- **Runtime:** Node.js (v20+)
- **Framework:** Express.js 4.x
- **Database:** MySQL with `mysql2/promise` connection pooling
- **Authentication:** JSON Web Tokens (`jsonwebtoken`)
- **Password Security:** `bcrypt` (12 salt rounds)
- **File Uploads:** `multer` (multipart/form-data with mime/size validation)
- **Validation:** `express-validator`
- **Environment:** `dotenv`
- **Cross-Origin:** `cors`

---

## ⚙️ Environment Configuration

Copy `.env.example` to `.env` and fill in your MySQL credentials:

```ini
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5500,http://127.0.0.1:5500,http://localhost:3000

# MySQL Database Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=skillora_db

# JWT Authentication
JWT_SECRET=skillora_jwt_secret_key_2026_super_secure_token_auth
JWT_EXPIRES_IN=24h
```

---

## 🚀 Running the Server

Inside the `server/` folder:

```bash
# Install dependencies
npm install

# Start in development mode (with auto-restart via nodemon)
npm run dev

# Start in production mode
npm start
```

---

## 📡 API Endpoints

### 1. Health Check
- **Route:** `GET /api/health`
- **Response:**
  ```json
  {
    "status": "ok",
    "service": "Skillora - Student Development Hub REST API",
    "environment": "development",
    "uptimeSeconds": 42,
    "database": {
      "connected": true,
      "name": "skillora_db",
      "host": "localhost",
      "port": 3306
    }
  }
  ```

### 2. Student Registration
- **Route:** `POST /api/auth/register`
- **Headers:** `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "name": "Aarav Sharma",
    "email": "aarav@skillora.edu",
    "password": "SecurePassword123",
    "department": "Computer Science",
    "college": "Skillora Engineering College"
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Student account registered successfully!",
    "token": "eyJhbGciOi...",
    "user": {
      "id": 1,
      "name": "Aarav Sharma",
      "email": "aarav@skillora.edu",
      "department": "Computer Science",
      "college": "Skillora Engineering College",
      "avatar_initials": "AS"
    }
  }
  ```

### 3. Student Login
- **Route:** `POST /api/auth/login`
- **Headers:** `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "email": "aarav@skillora.edu",
    "password": "SecurePassword123"
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Login successful. Welcome back to Skillora!",
    "token": "eyJhbGciOi...",
    "user": {
      "id": 1,
      "name": "Aarav Sharma",
      "email": "aarav@skillora.edu",
      "department": "Computer Science",
      "college": "Skillora Engineering College",
      "avatar_initials": "AS"
    }
  }
  ```

### 4. View Student Profile (Stage 4)
- **Route:** `GET /api/profile`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "profile": {
      "id": 1,
      "name": "Aarav Sharma",
      "email": "aarav@skillora.edu",
      "department": "Computer Science",
      "college": "Skillora Engineering College",
      "bio": "Building full-stack projects.",
      "avatar_initials": "AS",
      "profile_picture": "/uploads/avatars/avatar-student-1-1795781335.png",
      "created_at": "2026-11-27T12:00:00.000Z",
      "updated_at": "2026-11-27T12:10:00.000Z"
    }
  }
  ```

### 5. Update Student Profile (Stage 4)
- **Route:** `PUT /api/profile`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "name": "Aarav K. Sharma",
    "department": "Artificial Intelligence",
    "college": "Skillora Institute of Advanced Studies",
    "bio": "Focused on NLP and intelligent systems."
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Student profile updated successfully!",
    "profile": { ... }
  }
  ```

### 6. Upload or Update Profile Picture (Stage 4)
- **Route:** `POST /api/profile/avatar`
- **Headers:** `Authorization: Bearer <token>`
- **Body (Multipart):** `avatar` = `image/png` or `image/jpeg` (max 5 MB)
- **Or Body (JSON):** `{ "avatarUrl": "https://..." }`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Profile picture updated successfully!",
    "profile_picture": "/uploads/avatars/avatar-student-1-1795781335.png",
    "profile": { ... }
  }
  ```

### 7. Student Skills Matrix Management (Stage 5)

#### A. Retrieve Student Skills
- **Route:** `GET /api/skills`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 2,
    "skills": [
      {
        "id": 1,
        "user_id": 1,
        "name": "JavaScript",
        "category": "Programming",
        "proficiency_level": "Intermediate",
        "progress": 75,
        "created_at": "2026-11-27T12:00:00.000Z",
        "updated_at": "2026-11-27T12:15:00.000Z"
      }
    ],
    "stats": {
      "total": 1,
      "averageProgress": 75,
      "categories": { "Programming": 1 }
    }
  }
  ```

#### B. Add a New Skill
- **Route:** `POST /api/skills`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "name": "React",
    "category": "Web Development",
    "proficiency_level": "Intermediate",
    "progress": 50
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Skill added successfully!",
    "skill": { "id": 2, "name": "React", ... }
  }
  ```

#### C. Update an Existing Skill
- **Route:** `PUT /api/skills/:id`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "name": "React.js",
    "proficiency_level": "Advanced",
    "progress": 90
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Skill updated successfully!",
    "skill": { ... }
  }
  ```

#### D. Delete a Skill
- **Route:** `DELETE /api/skills/:id`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Skill \"React.js\" deleted successfully."
  }
  ```

### 8. Student Projects Management (Stage 6)

#### A. Retrieve Student Projects
- **Route:** `GET /api/projects`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "projects": [
      {
        "id": 1,
        "user_id": 1,
        "title": "Skillora Learning Hub",
        "description": "Comprehensive student skills tracking and showcase platform.",
        "technologies": "Node.js, Express, MySQL, Vanilla JS",
        "project_url": "https://skillora.example.com",
        "github_url": "https://github.com/skillora/skillora-hub",
        "status": "In Progress",
        "created_at": "2026-11-27T12:00:00.000Z",
        "updated_at": "2026-11-27T12:20:00.000Z"
      }
    ]
  }
  ```

#### B. Add a New Project
- **Route:** `POST /api/projects`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "title": "Skillora Learning Hub",
    "description": "Comprehensive student skills tracking platform.",
    "technologies": "Node.js, Express, MySQL",
    "project_url": "https://skillora.example.com",
    "github_url": "https://github.com/skillora/skillora-hub",
    "status": "In Progress"
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Project added successfully!",
    "project": { ... }
  }
  ```

#### C. Update an Existing Project
- **Route:** `PUT /api/projects/:id`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "title": "Skillora Hub Full-Stack Edition",
    "status": "Completed"
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Project updated successfully!",
    "project": { ... }
  }
  ```

#### D. Delete a Project
- **Route:** `DELETE /api/projects/:id`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Project \"Skillora Learning Hub\" deleted successfully."
  }
  ```

#### E. Public Portfolio Projects
- **Route:** `GET /api/projects/public/:studentId`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "projects": [ ... ]
  }
  ```

### 9. Student Certificates Management (Stage 7)

#### A. Retrieve Student Certificates
- **Route:** `GET /api/certificates`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "certificates": [
      {
        "id": 1,
        "user_id": 1,
        "title": "Generative AI Mastermind",
        "issuing_organization": "INTOPZ",
        "issue_date": "August 13, 2026",
        "credential_id": "INT-AI-9021",
        "credential_url": "https://intopz.example.com/verify/INT-AI-9021",
        "certificate_file": "/uploads/certificates/cert-student-1-1795785514.pdf",
        "has_file": true,
        "file_url": "/api/certificates/1/file",
        "created_at": "2026-11-27T12:00:00.000Z",
        "updated_at": "2026-11-27T12:30:00.000Z"
      }
    ]
  }
  ```

#### B. Add a New Certificate
- **Route:** `POST /api/certificates`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: multipart/form-data` (or `application/json`)
- **Body:**
  - `title`: string (1–150 chars, required)
  - `issuing_organization`: string (1–150 chars, required)
  - `issue_date`: string (1–50 chars, required)
  - `credential_id`: string (optional)
  - `credential_url`: valid URL (optional)
  - `certificate_file`: file (PDF, PNG, JPG, JPEG, WebP, max 5 MB, optional)
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Certificate added successfully!",
    "certificate": { ... }
  }
  ```

#### C. Update an Existing Certificate
- **Route:** `PUT /api/certificates/:id`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: multipart/form-data` (or `application/json`)
- **Body:** Any updated fields, with optional replacement file.
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Certificate updated successfully!",
    "certificate": { ... }
  }
  ```

#### D. Delete a Certificate
- **Route:** `DELETE /api/certificates/:id`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Certificate \"Generative AI Mastermind\" deleted successfully."
  }
  ```

#### E. Securely Stream/Download Certificate Document
- **Route:** `GET /api/certificates/:id/file`
- **Headers:** `Authorization: Bearer <token>`
- **Response:** Streams document with appropriate MIME type (`application/pdf`, `image/png`, etc.) and `Content-Disposition: inline`. Unauthenticated requests receive `401 Unauthorized`; cross-student access is blocked with `404 Not Found`.

#### F. Public Portfolio Certificates
- **Route:** `GET /api/certificates/public/:studentId`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "certificates": [
      {
        "id": 1,
        "title": "Generative AI Mastermind",
        "issuing_organization": "INTOPZ",
        "issue_date": "August 13, 2026",
        "credential_id": "INT-AI-9021",
        "credential_url": "https://intopz.example.com/verify/INT-AI-9021"
      }
    ]
  }
  ```

### 10. Student Achievements Management (Stage 8)

#### Database Schema (`achievements`)
```sql
CREATE TABLE IF NOT EXISTS achievements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT DEFAULT NULL,
  category VARCHAR(50) NOT NULL,
  achievement_date VARCHAR(50) NOT NULL,
  issuing_organization VARCHAR(150) DEFAULT NULL,
  credential_url VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_achievements_user_id (user_id),
  CONSTRAINT fk_achievements_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

Supported Categories: `Academic`, `Hackathon`, `Competition`, `Leadership`, `Certification`, `Sports`, `Extracurricular`, `Other`.

#### A. Retrieve Student Achievements
- **Route:** `GET /api/achievements`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "achievements": [
      {
        "id": 1,
        "user_id": 1,
        "title": "Smart India Hackathon 2026 Winner",
        "description": "Built an AI-assisted accessibility tool with real-time speech captioning.",
        "category": "Hackathon",
        "achievement_date": "2026-08-22",
        "issuing_organization": "Ministry of Education",
        "credential_url": "https://sih.example.com/verify/winner-2026",
        "created_at": "2026-12-01T15:00:00.000Z",
        "updated_at": "2026-12-01T15:00:00.000Z"
      }
    ],
    "stats": {
      "total": 1,
      "categories": { "Hackathon": 1 }
    }
  }
  ```

#### B. Add a New Achievement
- **Route:** `POST /api/achievements`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "title": "Smart India Hackathon 2026 Winner",
    "description": "Built an AI-assisted accessibility tool.",
    "category": "Hackathon",
    "achievement_date": "2026-08-22",
    "issuing_organization": "Ministry of Education",
    "credential_url": "https://sih.example.com/verify/winner-2026"
  }
  ```
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Achievement added successfully!",
    "achievement": { ... }
  }
  ```

#### C. Update an Existing Achievement
- **Route:** `PUT /api/achievements/:id`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Payload:**
  ```json
  {
    "title": "Smart India Hackathon 2026 National Winner",
    "category": "Competition",
    "achievement_date": "2026-09-01"
  }
  ```
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Achievement updated successfully!",
    "achievement": { ... }
  }
  ```

#### D. Delete an Achievement
- **Route:** `DELETE /api/achievements/:id`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Achievement \"Smart India Hackathon 2026 National Winner\" deleted successfully."
  }
  ```

#### E. Public Portfolio Achievements
- **Route:** `GET /api/achievements/public/:studentId`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "achievements": [
      {
        "id": 1,
        "title": "Smart India Hackathon 2026 Winner",
        "description": "Built an AI-assisted accessibility tool.",
        "category": "Hackathon",
        "achievement_date": "2026-08-22",
        "issuing_organization": "Ministry of Education",
        "credential_url": "https://sih.example.com/verify/winner-2026"
      }
    ]
  }
  ```

### 11. Student Resume Management (Stage 9)

#### Database Schema (`resumes`)
```sql
CREATE TABLE IF NOT EXISTS resumes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  file_type VARCHAR(120) NOT NULL,
  file_size INT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_resumes_user_id (user_id),
  CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

- **Supported Formats:** PDF (`.pdf`, `application/pdf`), Word DOC (`.doc`, `application/msword`), Word DOCX (`.docx`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document`).
- **Maximum Size:** 5 MB (`5 * 1024 * 1024` bytes).
- **Single Primary Guarantee:** Managed atomically inside MySQL transactions so at most one resume per student can have `is_primary = TRUE`.

#### A. List Student Resumes
- **Route:** `GET /api/resumes`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "count": 1,
    "primaryResume": {
      "id": 1,
      "user_id": 1,
      "file_name": "Kiran_Verma_Resume.pdf",
      "file_path": "/uploads/resumes/resume-student-1-1796139626.pdf",
      "file_type": "application/pdf",
      "file_size": 142500,
      "is_primary": true,
      "file_url": "/api/resumes/1/file"
    },
    "resumes": [ ... ]
  }
  ```

#### B. Upload a New Resume
- **Route:** `POST /api/resumes`
- **Headers:** `Authorization: Bearer <token>`, `Content-Type: multipart/form-data`
- **Form Fields:**
  - `resume` (or `resume_file` / `file`): PDF, DOC, or DOCX file (max 5 MB, required)
  - `is_primary`: optional boolean (`"true"` / `"false"`)
- **Success Response (201 Created):**
  ```json
  {
    "success": true,
    "message": "Resume uploaded successfully!",
    "resume": { ... }
  }
  ```

#### C. Set Primary Resume
- **Route:** `PUT /api/resumes/:id/primary`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "\"Kiran_Verma_Resume.pdf\" is now set as your primary resume.",
    "resume": { ... }
  }
  ```

#### D. Delete a Resume
- **Route:** `DELETE /api/resumes/:id`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Resume \"Kiran_Verma_Resume.pdf\" deleted successfully."
  }
  ```

#### E. Securely Preview or Download Resume Document
- **Route:** `GET /api/resumes/:id/file` (optional `?download=1` for attachment disposition)
- **Headers:** `Authorization: Bearer <token>`
- **Response:** Streams resume document with exact MIME type and ownership check (`401` unauthenticated, `404` non-owner).

### 12. Student Directory & Public Profiles (Stage 10)

#### Visibility & Graduation Year (`users.is_public`, `users.graduation_year`)
- `users.is_public` (`BOOLEAN NOT NULL DEFAULT TRUE`) controls whether a student appears in the Student Directory and public showcase endpoints.
- `users.graduation_year` (`SMALLINT DEFAULT NULL`) optionally stores a student's graduation batch year (`1990–2100`, defaulting to `NULL` for existing records) and enables real `"2027 Batch"` filtering.
- Students can update `is_public` and `graduation_year` via `PUT /api/profile` or on `profile.html`.
- When `is_public = FALSE`:
  - Excluded from `GET /api/students`.
  - Returns `403 Forbidden` on `GET /api/students/:id`, `GET /api/projects/public/:studentId`, `GET /api/certificates/public/:studentId`, and `GET /api/achievements/public/:studentId`.

#### A. Retrieve Student Directory
- **Route:** `GET /api/students`
- **Query Parameters:**
  - `search`: optional string matching name, department, college, graduation year, or skill name
  - `department`: optional department filter
  - `skill`: optional skill filter
  - `graduation_year`: optional integer (`1990–2100`) batch filter
  - `page`: optional positive integer (default `1`)
  - `limit`: optional integer `1..50` (default `12`)
- **Permitted Public Response Fields:** `id`, `name`, `department`, `college`, `bio`, `avatar_initials`, `profile_picture`, `graduation_year`, `created_at`, `projects_count`, `achievements_count`, `skills_count`, `skills`. (Never includes `email`, `password`, `resumes`, or tokens.)

#### B. Retrieve Public Student Profile
- **Route:** `GET /api/students/:id`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "student": {
      "id": 1,
      "name": "Aarav Sharma",
      "department": "Computer Science",
      "college": "Skillora Academy",
      "bio": "Building scalable web platforms.",
      "avatar_initials": "AS",
      "profile_picture": "/uploads/avatars/avatar-student-1.png",
      "created_at": "2026-12-01T15:00:00.000Z"
    },
    "skills": [ ... ],
    "projects": [ ... ],
    "certificates": [ ... ],
    "achievements": [ ... ],
    "counts": { "skills": 3, "projects": 2, "certificates": 1, "achievements": 2 }
  }
  ```
- **Error Responses:** `400 Bad Request` (invalid ID), `403 Forbidden` (private/hidden profile), `404 Not Found` (non-existent student).

### 13. Weekly Missions (MySQL-Backed)
- **Routes (JWT Required):**
  - `GET /api/missions` — Retrieve logged-in student's weekly missions (`{ count, completedCount, missions }`)
  - `POST /api/missions` — Create mission (`{ title, is_completed? }`)
  - `POST /api/missions/migrate` — Safely import legacy browser-stored missions (`{ missions: [{ title, is_completed }] }`, deduplicating case-insensitively)
  - `PUT /api/missions/:id` — Toggle completion or rename (`{ title?, is_completed? }`)
  - `DELETE /api/missions/:id` — Delete mission belonging to the authenticated student

### 14. Student Logout
- **Route:** `POST /api/auth/logout`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Logged out successfully."
  }
  ```

---

## 🚀 Production Hardening & Deployment (Stage 12)

1. **Security Headers & Rate Limiting:** `helmet` (`crossOriginResourcePolicy: cross-origin`), bounded JSON/URL-encoded body parsers (`1mb`), reverse-proxy HTTPS enforcement (`trust proxy = 1` + `x-forwarded-proto` redirect), and `express-rate-limit` on `/api/auth/login`, `/api/auth/register`, and `/api/*`.
2. **Production JWT & Health Checks:** `NODE_ENV=production` rejects missing or short (`< 16` chars) `JWT_SECRET` values and hides MySQL host/port details from `GET /api/health`.
3. **Cloud MySQL & TLS Support:** Supports either `DATABASE_URL`/`MYSQL_URL` or discrete `DB_*` variables, `DB_SSL=true`, and `SKIP_CREATE_DB=true` for managed databases where the schema already exists.
4. **Configurable Persistent Uploads:** Set `UPLOAD_DIR` (e.g. `/var/data/uploads`) to store `avatars/`, `certificates/`, and `resumes/` on a mounted persistent volume.
5. **Reference Configuration Files:** See `server/.env.production.example`, root `render.yaml`, and root `netlify.toml`.

---

## 🔒 Security Architecture

1. **Authentication Enforcement:** All private endpoints (`/api/profile`, `/api/skills`, `/api/projects`, `/api/certificates`, `/api/achievements`, `/api/resumes`, `/api/missions`) strictly require a valid JWT token in `Authorization: Bearer <token>`.
2. **Student Identity & Privacy Isolation:** Profile queries, skills, projects, certificates, achievements, and resumes derive student identity strictly from verified token `req.user.id`. Public directory and profile endpoints (`GET /api/students`, `GET /api/students/:id`, `/public/:studentId`) enforce `is_public = TRUE` on the server and never expose `email`, `password`, `user_id`, JWT tokens, `certificate_file` paths, or private `resumes`.
3. **Private File Protection:** Certificate files (`uploads/certificates/`) and Resume files (`uploads/resumes/`) are NOT served through public static express middleware. They are strictly gated behind authenticated download routes (`GET /api/certificates/:id/file` and `GET /api/resumes/:id/file`), enforcing token authentication and student ownership.
4. **Upload Validation & Sanitization:**
   - Certificates: PDF, JPEG, PNG, and WebP (max 5 MB).
   - Resumes: PDF, DOC, and DOCX with matching extension and MIME type verification (max 5 MB).
   - Server-generated unique filenames (`cert-student-...`, `resume-student-...`) completely isolate disk paths from user input.
   - Path traversal prevention using `path.basename` prevents directory escape attacks.
   - Replaced and deleted files are automatically unlinked from disk storage.
5. **URL, Date & Input Validation:** Project and credential URLs validate protocol (`http://` or `https://`), achievement categories validate against the supported enum list, and achievement dates validate real calendar dates via `express-validator`.
6. **Data Protection:** Passwords and hashes are never returned by APIs or saved in client-side storage.
