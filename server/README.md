# Skillora Backend API (Stage 4: Student Profile Management)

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
│       └── app.js              # Frontend client with full profile & auth integration
├── docs/                       # Project documentation
├── index.html, profile.html... # Frontend web pages
└── server/                     # Backend API Service
    ├── config/
    │   └── db.js               # MySQL pool & schema initialization with migrations
    ├── controllers/
    │   ├── authController.js   # Registration, login, session & logout controllers
    │   └── profileController.js# View & update profile, avatar upload controllers
    ├── middleware/
    │   ├── authMiddleware.js   # JWT authentication & session verification
    │   ├── errorMiddleware.js  # 404 & global error handling
    │   └── uploadMiddleware.js # Multer file upload & image validation
    ├── models/
    │   └── userModel.js        # User database operations & profile queries
    ├── routes/
    │   ├── authRoutes.js       # Authentication route definitions
    │   └── profileRoutes.js    # Student profile route definitions
    ├── uploads/
    │   └── avatars/            # Uploaded student avatar images (Git-ignored)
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

### 8. Student Logout
- **Route:** `POST /api/auth/logout`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "message": "Logged out successfully."
  }
  ```

---

## 🔒 Security Architecture

1. **Authentication Enforcement:** All private endpoints (`/api/profile`, `/api/skills`) strictly require a valid JWT token in `Authorization: Bearer <token>`.
2. **Student Identity Isolation:** Profile queries and skills mutations derive student identity strictly from `req.user.id`. Students can never view, edit, or delete another student's skills (`WHERE id = ? AND user_id = ?`).
3. **Duplicate Prevention:** Skill names are enforced unique per student at both database level (`uq_user_skill_name`) and controller validation. Different students may independently maintain identical skill names.
3. **Upload Security:**
   - Supported MIME types strictly restricted to `image/jpeg`, `image/png`, `image/webp`, and `image/gif`.
   - File size enforced at 5 MB maximum.
   - Unique generated filenames prevent file collision and overwriting.
4. **Data Protection:** Passwords and hashes are never returned by profile APIs or saved in client-side storage.
