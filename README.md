# Finance Data Processing and Access Control Backend

A clean, well-structured REST API backend for a finance dashboard system. Built with **Node.js**, **Express**, and **SQLite** (via `better-sqlite3`).

---

## Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Runtime | Node.js | Widely used, great ecosystem |
| Framework | Express | Minimal, flexible, industry standard |
| Database | SQLite (better-sqlite3) | Zero-config, file-based, sufficient for this scope |
| Auth | JWT (jsonwebtoken) | Stateless, easy to test |
| Validation | express-validator | Declarative, composable |
| Password Hashing | bcryptjs | Industry standard |
| Rate Limiting | express-rate-limit | Protects auth endpoints |

---

## Project Structure

```
finance-backend/
├── src/
│   ├── app.js                  # Express app setup, middleware, routes
│   ├── index.js                # Server entry point
│   ├── controllers/            # HTTP layer — parse request, call service, send response
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── recordController.js
│   │   └── dashboardController.js
│   ├── services/               # Business logic layer
│   │   ├── authService.js
│   │   ├── userService.js
│   │   ├── recordService.js
│   │   └── dashboardService.js
│   ├── models/                 # Data access layer (SQL queries)
│   │   ├── userModel.js
│   │   └── recordModel.js
│   ├── middleware/
│   │   ├── auth.js             # JWT authentication + role-based authorization
│   │   ├── validate.js         # express-validator error formatter
│   │   └── errorHandler.js     # Centralized error & 404 handling
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── recordRoutes.js
│   │   └── dashboardRoutes.js
│   └── utils/
│       ├── database.js         # SQLite connection + schema initialization
│       ├── jwt.js              # Token generation and verification
│       ├── response.js         # Consistent response helpers
│       └── seed.js             # Seed script for demo data
├── tests/
│   ├── auth.test.js
│   ├── records.test.js
│   └── dashboard.test.js
├── data/                       # SQLite DB files (auto-created)
├── .env.example
└── package.json
```

---

## Setup & Running

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env if needed (defaults work out of the box)
```

### 3. Seed demo data (optional)
```bash
npm run seed
```
This creates three demo accounts:
| Role | Email | Password |
|------|-------|----------|
| Admin | admin@finance.com | password123 |
| Analyst | analyst@finance.com | password123 |
| Viewer | viewer@finance.com | password123 |

### 4. Start the server
```bash
npm start         # production
npm run dev       # development (auto-restart with nodemon)
```

### 5. Run tests
```bash
npm test
```

---

## API Reference

### Authentication

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| POST | `/api/auth/register` | Public | Register a new user |
| POST | `/api/auth/login` | Public | Login, receive JWT |
| GET | `/api/auth/me` | Authenticated | Get own profile |

**Register / Login request body:**
```json
{ "name": "Alice", "email": "alice@example.com", "password": "secret123", "role": "analyst" }
```
**Response includes a JWT token** — pass it as `Authorization: Bearer <token>` on protected routes.

---

### Users (Admin only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/users` | List all users (filterable by role, status) |
| GET | `/api/users/:id` | Get a specific user |
| PATCH | `/api/users/:id` | Update name, role, or status |
| DELETE | `/api/users/:id` | Delete a user |

**Query params for listing:** `page`, `limit`, `role`, `status`

---

### Financial Records

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/records` | All roles | List records (admin sees all; others see own) |
| GET | `/api/records/:id` | All roles | Get a single record |
| POST | `/api/records` | Admin, Analyst | Create a record |
| PATCH | `/api/records/:id` | Admin, Analyst | Update a record |
| DELETE | `/api/records/:id` | Admin, Analyst | Soft-delete a record |

**Query params for filtering:** `type` (income/expense), `category`, `startDate`, `endDate`, `search`, `page`, `limit`

**Create record body:**
```json
{
  "amount": 5000.00,
  "type": "income",
  "category": "salary",
  "date": "2026-04-01",
  "notes": "Monthly salary"
}
```

---

### Dashboard (Analytics)

| Method | Endpoint | Access | Description |
|--------|----------|--------|-------------|
| GET | `/api/dashboard/summary` | All roles | Total income, expenses, net balance |
| GET | `/api/dashboard/categories` | Admin, Analyst | Totals grouped by category |
| GET | `/api/dashboard/trends/monthly` | Admin, Analyst | Monthly income vs expenses |
| GET | `/api/dashboard/trends/weekly` | Admin, Analyst | Weekly income vs expenses |
| GET | `/api/dashboard/activity` | All roles | Recent transactions |

**Summary response example:**
```json
{
  "total_income": 25000.00,
  "total_expenses": 18500.00,
  "net_balance": 6500.00,
  "total_records": 42
}
```

---

## Role-Based Access Control

| Action | Viewer | Analyst | Admin |
|--------|--------|---------|-------|
| View own records | ✅ | ✅ | ✅ |
| View all records | ❌ | ❌ | ✅ |
| Create records | ❌ | ✅ | ✅ |
| Update own records | ❌ | ✅ | ✅ |
| Update any record | ❌ | ❌ | ✅ |
| Delete records | ❌ | ✅ (own) | ✅ |
| Dashboard summary | ✅ | ✅ | ✅ |
| Dashboard analytics | ❌ | ✅ | ✅ |
| Manage users | ❌ | ❌ | ✅ |

---

## Design Decisions & Assumptions

1. **Soft deletes for records** — Records are flagged `is_deleted = 1` instead of being removed. This preserves history and allows potential restore functionality. Hard deletes are possible via `recordModel.hardDelete()` if needed.

2. **SQLite with better-sqlite3** — Chosen for zero-configuration setup. All operations are synchronous which simplifies error handling and avoids async complexity for this scope. Easily swappable to PostgreSQL/MySQL by replacing the model layer.

3. **Layered architecture** (Controller → Service → Model) — Controllers handle HTTP only. Services contain business rules. Models handle all SQL. This separation makes each layer independently testable.

4. **JWT is stateless** — No session store needed. Tokens expire in 24h. For production, a refresh token mechanism would be added.

5. **Rate limiting** — Auth endpoints are limited to 20 requests / 15 min to prevent brute-force attacks. General API is limited to 100 requests / 15 min.

6. **Pagination** — All list endpoints return paginated results with a `pagination` metadata object.

7. **Viewers see dashboard summary** — Assumed this is the minimum useful access for a dashboard role. Full analytics (trends, category breakdowns) are restricted to analyst and above.

8. **Analysts manage their own records** — Analysts can create, update, and soft-delete records they own. Admins can modify any record.

---

## Health Check

```
GET /health
```
Returns server status and timestamp. No authentication required.
