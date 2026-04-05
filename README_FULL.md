# Finance Data Processing and Access Control Backend

A clean, well-structured REST API backend for a finance dashboard system built with **Node.js**, **Express**, and **SQLite (better-sqlite3)**.

---

## Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Runtime | Node.js | Fast, widely used for REST APIs |
| Framework | Express.js | Minimal, flexible, industry standard |
| Database | SQLite via `better-sqlite3` | Simple setup, no external DB server needed, synchronous API avoids callback complexity |
| Auth | JWT (`jsonwebtoken`) | Stateless, scalable authentication |
| Password Hashing | bcryptjs | Secure, battle-tested |
| Validation | express-validator | Declarative, co-located with routes |
| Rate Limiting | express-rate-limit | Protects against brute force |
| Testing | Jest + Supertest | Integration tests across full request lifecycle |

---

## Project Structure

```
finance-backend/
├── src/
│   ├── controllers/        # Request handlers (thin layer, delegates to services)
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── recordController.js
│   │   └── dashboardController.js
│   ├── services/           # Business logic
│   │   ├── authService.js
│   │   ├── userService.js
│   │   ├── recordService.js
│   │   └── dashboardService.js
│   ├── models/             # Data access layer (raw DB queries)
│   │   ├── userModel.js
│   │   └── recordModel.js
│   ├── middleware/
│   │   ├── auth.js         # JWT authentication + role-based authorization
│   │   ├── validate.js     # express-validator result handler
│   │   └── errorHandler.js # Centralized error handling + 404 handler
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── recordRoutes.js
│   │   └── dashboardRoutes.js
│   ├── utils/
│   │   ├── database.js     # SQLite singleton + schema initialization
│   │   ├── jwt.js          # Token generation & verification helpers
│   │   ├── response.js     # Consistent JSON response helpers
│   │   └── seed.js         # Database seeder with sample data
│   ├── app.js              # Express app setup (no listen here)
│   └── index.js            # Server entry point with graceful shutdown
├── tests/
│   ├── auth.test.js
│   ├── records.test.js
│   └── dashboard.test.js
├── data/                   # SQLite DB files (auto-created)
├── .env.example
├── package.json
└── README.md
```

---

## Setup & Run

### Prerequisites
- Node.js v18+
- npm v9+

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
```bash
cp .env.example .env
# Edit .env with your preferred values
```

### 3. Seed the Database (optional)
Creates 3 test users and 30 sample records:
```bash
npm run seed
```

**Seeded accounts:**
| Role | Email | Password |
|------|-------|----------|
| admin | admin@finance.com | password123 |
| analyst | analyst@finance.com | password123 |
| viewer | viewer@finance.com | password123 |

### 4. Start the Server
```bash
# Development (with auto-reload)
npm run dev

# Production
npm start
```

Server runs at `http://localhost:3000`

### 5. Run Tests
```bash
npm test

# With coverage report
npm run test:coverage
```

---

## API Reference

All protected endpoints require a `Bearer` token in the `Authorization` header.

### Health Check
```
GET /health
```

---

### Auth

#### Register
```
POST /api/auth/register
```
**Body:**
```json
{
  "name": "Rajshree",
  "email": "rajshree@example.com",
  "password": "mypassword",
  "role": "analyst"
}
```

#### Login
```
POST /api/auth/login
```
**Body:**
```json
{
  "email": "rajshree@example.com",
  "password": "mypassword"
}
```
**Returns:** `{ token, user }`

#### Get My Profile
```
GET /api/auth/me            (Protected)
```

---

### Users (Admin only)

```
GET    /api/users
GET    /api/users/:id
PATCH  /api/users/:id
DELETE /api/users/:id
```

**Query params for GET /api/users:**
| Param | Type | Description |
|-------|------|-------------|
| page | int | Page number (default: 1) |
| limit | int | Items per page (default: 20, max: 100) |
| role | string | Filter by role |
| status | string | Filter by status |

---

### Financial Records

```
GET    /api/records
GET    /api/records/:id
POST   /api/records         (Admin, Analyst)
PATCH  /api/records/:id     (Admin, Analyst)
DELETE /api/records/:id     (Admin, Analyst — soft delete)
```

**Query params for GET /api/records:**
| Param | Type | Description |
|-------|------|-------------|
| page | int | Page number |
| limit | int | Items per page |
| type | string | `income` or `expense` |
| category | string | Filter by category |
| startDate | date | YYYY-MM-DD |
| endDate | date | YYYY-MM-DD |
| search | string | Search in notes and category |

**Record body:**
```json
{
  "amount": 5000.00,
  "type": "income",
  "category": "salary",
  "date": "2026-04-01",
  "notes": "April salary"
}
```

---

### Dashboard Analytics

```
GET /api/dashboard/summary          (All roles)
GET /api/dashboard/categories       (Admin, Analyst)
GET /api/dashboard/trends/monthly   (Admin, Analyst)
GET /api/dashboard/trends/weekly    (Admin, Analyst)
GET /api/dashboard/activity         (All roles)
```

---

## Access Control Matrix

| Action | Viewer | Analyst | Admin |
|--------|--------|---------|-------|
| Login / Register | YES | YES | YES |
| View own profile | YES | YES | YES |
| View dashboard summary | YES | YES | YES |
| View recent activity | YES | YES | YES |
| View own records | YES | YES | YES |
| View all records | NO | NO | YES |
| Create records | NO | YES | YES |
| Update own records | NO | YES | YES |
| Delete own records | NO | YES | YES |
| View category breakdown | NO | YES | YES |
| View monthly/weekly trends | NO | YES | YES |
| Manage users | NO | NO | YES |

---

## Data Models

### User
```
id            UUID (PK)
name          TEXT
email         TEXT (UNIQUE)
password_hash TEXT
role          TEXT  — admin | analyst | viewer
status        TEXT  — active | inactive
created_at    TEXT
updated_at    TEXT
```

### Financial Record
```
id         UUID (PK)
user_id    TEXT (FK -> users.id)
amount     REAL (> 0)
type       TEXT  — income | expense
category   TEXT
date       TEXT  — YYYY-MM-DD
notes      TEXT (optional, max 500 chars)
is_deleted INTEGER  — 0 | 1 (soft delete)
created_at TEXT
updated_at TEXT
```

---

## Design Decisions & Assumptions

1. **SQLite with better-sqlite3** — No external database server required. The synchronous API keeps service code clean. Would swap for PostgreSQL in production with minimal changes (only model layer touches SQL).

2. **Soft Deletes for records** — Financial records use `is_deleted = 1` rather than hard deletes to preserve audit history, which is important in financial systems.

3. **Open registration for demo** — Any user can self-register with any role. In production, role assignment would be admin-gated.

4. **Data scoping by role** — Viewers and analysts are automatically scoped to their own records across all endpoints including dashboard analytics. Admins see aggregate data.

5. **Three-layer architecture** — Controllers (parse + respond), Services (business logic), Models (data access). Each layer is independently testable and replaceable.

6. **Consistent response envelope** — All responses follow `{ success, message, data }` and `{ success, message, errors }` shapes for predictable frontend integration.

7. **UUID primary keys** — Avoids exposing row counts and is safer for distributed environments.

8. **Password never returned** — `password_hash` is stripped at the model query level (SELECT does not include it in user-facing queries).

9. **Rate limiting** — 100 req/15min globally; 20 req/15min on auth routes to protect against brute force attacks.

10. **Graceful shutdown** — Server handles SIGTERM/SIGINT by closing the HTTP server and database connection cleanly.

---

## Example: Full Flow with curl

```bash
# 1. Login
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"analyst@finance.com","password":"password123"}' \
  | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['token'])")

# 2. Create a record
curl -X POST http://localhost:3000/api/records \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"amount":3500,"type":"income","category":"salary","date":"2026-04-01"}'

# 3. Get dashboard summary
curl http://localhost:3000/api/dashboard/summary \
  -H "Authorization: Bearer $TOKEN"

# 4. Get monthly trends
curl "http://localhost:3000/api/dashboard/trends/monthly?months=3" \
  -H "Authorization: Bearer $TOKEN"
```
