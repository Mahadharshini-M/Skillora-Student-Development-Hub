# Skillora Backend API (Stage 3: Full-Stack Authentication Integration)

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
│       └── app.js              # Frontend client with backend API integration
├── docs/                       # Project documentation
├── index.html, *.html          # Frontend web pages
└── server/                     # Backend API Service
    ├── config/
    │   └── db.js               # MySQL pool & schema initialization
    ├── controllers/
    │   └── authController.js   # Registration, login, session & logout controllers
    ├── middleware/
    │   ├── authMiddleware.js   # JWT authentication & session verification
    │   └── errorMiddleware.js  # 404 & global error handling
    ├── models/
    │   └── userModel.js        # User database operations
    ├── routes/
    │   └── authRoutes.js       # Authentication route definitions
    ├── .env                    # Environment variables (private)
    ├── .env.example            # Environment variables template
    ├── .gitignore              # Ignores node_modules, .env, and logs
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

### 4. Session Verification & Current Student Profile
- **Route:** `GET /api/auth/me`
- **Headers:** `Authorization: Bearer <token>`
- **Success Response (200 OK):**
  ```json
  {
    "success": true,
    "user": {
      "id": 1,
      "name": "Aarav Sharma",
      "email": "aarav@skillora.edu",
      "department": "Computer Science",
      "college": "Skillora Engineering College",
      "bio": null,
      "avatar_initials": "AS",
      "created_at": "2026-11-26T07:11:00.000Z"
    }
  }
  ```

### 5. Student Logout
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

1. **Passwords:** Stored as salted bcrypt hashes (12 rounds). Plaintext passwords and hashes are never returned in responses.
2. **Session Security:** Standard Bearer token authentication with signed JWTs. Tokens are kept in `sessionStorage` (cleared on browser/tab exit). Passwords and sensitive data are never stored in browser storage.
3. **Data Isolation:** `GET /api/auth/me` extracts student identity strictly from cryptographic server signatures (`req.user.id`), preventing students from accessing or modifying another student's data.
4. **Input Sanitization:** Emails normalized, names trimmed, lengths validated via `express-validator`.
5. **Resilience:** The server provides health checks even if MySQL is offline. Database-dependent routes return a clean `503 Service Unavailable` with guidance.
