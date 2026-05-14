# 🎓 Online Examination System

A fully-featured backend system for conducting and managing online examinations, built with **FastAPI**.

## 👥 Team Members & Roles

| Member | Role |
|--------|------|
| Member 1 | Auth & JWT (branch: `feature/auth`) |
| Member 2 | Exams & Questions CRUD (branch: `feature/exams`) |
| Member 3 | Submission & Grading (branch: `feature/grading`) |
| Member 4 | Caching, Logging & Monitoring (branch: `feature/monitoring`) |
| Member 5 | Testing & Docker (branch: `feature/testing`) |

---

## 🏗️ Project Structure

```
exam_system/
├── app/
│   ├── main.py              # FastAPI app, middleware
│   ├── database.py          # SQLAlchemy engine & session
│   ├── models.py            # ORM models (User, Exam, Question, StudentAnswer, Result)
│   ├── schemas.py           # Pydantic request/response schemas
│   ├── auth.py              # JWT utils, password hashing, role guards
│   ├── cache.py             # Redis cache-aside pattern
│   ├── logging_config.py    # Structured logging setup
│   ├── monitoring.py        # In-memory metrics & dashboard endpoint
│   └── routes/
│       ├── auth.py          # POST /register, POST /login
│       ├── users.py         # CRUD for users (admin-only list/delete)
│       ├── exams.py         # CRUD for exams
│       ├── questions.py     # CRUD for questions
│       ├── student_answers.py # Exam submission & answer retrieval
│       └── results.py       # Results, analytics
├── tests/
│   └── test_main.py         # 27 pytest tests
├── logs/                    # Auto-created log files
├── Dockerfile
├── docker-compose.yml
└── requirements.txt
```

---

## ✅ Requirements Coverage

| # | Requirement | Status |
|---|-------------|--------|
| 1 | Clean modular structure | ✅ routes / models / schemas / services |
| 2 | Full RESTful API (GET, POST, PUT, DELETE) | ✅ All entities |
| 3 | JWT Authentication (register, login, token) | ✅ |
| 4 | Role-Based Authorization (Admin / Student) | ✅ |
| 5 | Error handling with HTTPException | ✅ |
| 6 | Git & GitHub version control | ✅ (see branching strategy) |
| 7 | Redis caching (Cache-Aside Pattern) | ✅ with invalidation |
| 8 | Logging & Monitoring Dashboard | ✅ structured logs + `/api/monitoring/dashboard` |
| 9 | API Testing with pytest | ✅ 27 tests |
| B | Docker & docker-compose | ✅ |

---

## 🚀 Quick Start (Local)

### Prerequisites
- Python 3.11+
- Redis (optional — app runs without it, caching silently disabled)

### Setup

```bash
# Clone and enter
git clone <repo-url> && cd exam_system

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the app
uvicorn app.main:app --reload
```

API docs available at: **http://localhost:8000/docs**

---

## 🐳 Docker (Full Stack)

```bash
# Build and start all services (API + PostgreSQL + Redis)
docker-compose up --build

# Stop
docker-compose down
```

Services:
- API → http://localhost:8000
- PostgreSQL → localhost:5432
- Redis → localhost:6379

---

## 🧪 Running Tests

```bash
pytest tests/ -v
```

Expected: **27 passed**

---

## 🔑 Authentication Flow

1. **Register**: `POST /api/auth/register`
2. **Login**: `POST /api/auth/login` → returns `access_token`
3. **Use token**: Add header `Authorization: Bearer <token>` to protected requests

### Roles
| Role | Permissions |
|------|------------|
| `admin` | Full CRUD on exams, questions, users; view all results; delete |
| `student` | View exams/questions (no answers), submit exams, view own results |

---

## 📡 API Endpoints Summary

### Auth
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login, get JWT token |

### Exams
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/exams/` | Any | Get all active exams |
| GET | `/api/exams/{id}` | Any | Get exam by ID |
| POST | `/api/exams/` | Admin | Create exam |
| PUT | `/api/exams/{id}` | Admin | Update exam |
| DELETE | `/api/exams/{id}` | Admin | Delete exam |

### Questions
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/questions/exam/{id}` | Student | Get questions (no answers) |
| GET | `/api/questions/exam/{id}/admin` | Admin | Get questions with answers |
| POST | `/api/questions/` | Admin | Add question |
| PUT | `/api/questions/{id}` | Admin | Update question |
| DELETE | `/api/questions/{id}` | Admin | Delete question |

### Exam Submission
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/answers/submit` | Student | Submit exam answers (auto-graded) |
| GET | `/api/answers/my/{exam_id}` | Student | View own submitted answers |
| GET | `/api/answers/all/{exam_id}` | Admin | View all answers for exam |

### Results
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/results/` | Admin | All results |
| GET | `/api/results/my` | Student | Own results |
| GET | `/api/results/{id}` | Owner/Admin | Single result |
| GET | `/api/results/analytics/{exam_id}` | Admin | Exam statistics |

### Monitoring (Admin only)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/monitoring/metrics` | Raw metrics JSON |
| GET | `/api/monitoring/dashboard` | Dashboard data |

---

## 🗃️ Redis Caching

Implements **Cache-Aside Pattern**:

- `GET /api/exams/` → cached as `exams:all` (5 min TTL)
- `GET /api/exams/{id}` → cached as `exams:{id}`
- `GET /api/questions/exam/{id}` → cached as `questions:exam:{id}`
- `GET /api/results/` → cached as `results:all`

**Invalidation**: Cache keys are deleted on any CREATE / UPDATE / DELETE operation.

If Redis is unavailable, the app continues normally without caching.

---

## 📊 Monitoring & Logging

### Logs
- Location: `logs/app.log` (rotating, max 5MB)
- Format: `timestamp | LEVEL | module | message`
- Captures: all HTTP requests, auth events, CRUD operations, errors

### Dashboard
`GET /api/monitoring/dashboard` (admin token required):
```json
{
  "top_endpoints": [...],
  "top_errors": [...],
  "recent_errors": [...],
  "recent_requests": [...],
  "health": {"status": "healthy", "started_at": "..."}
}
```

---

## 🌿 Git Branching Strategy

```
main
└── develop
    ├── feature/auth          (Member 1)
    ├── feature/exams         (Member 2)
    ├── feature/grading       (Member 3)
    ├── feature/monitoring    (Member 4)
    └── feature/testing       (Member 5)
```

Each member creates PRs from their feature branch → `develop` → `main`.

---

## ⚙️ Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite:///./exam_system.db` | DB connection string |
| `REDIS_URL` | `redis://localhost:6379/0` | Redis URL |
| `SECRET_KEY` | `super-secret-...` | JWT signing key |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | Token expiry |
| `LOG_LEVEL` | `INFO` | Logging level |
