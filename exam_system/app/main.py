from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
import time

from app.routes import (
    auth,
    users,
    exams,
    questions,
    student_answers,
    results
)

from app.database import engine, Base
from app.logging_config import logger
from app.monitoring import metrics_router

# ─────────────────────────────────────────────────────────────
# Database
# ─────────────────────────────────────────────────────────────
Base.metadata.create_all(bind=engine)

# ─────────────────────────────────────────────────────────────
# FastAPI App
# ─────────────────────────────────────────────────────────────
app = FastAPI(
    title="Online Examination System",
    description="Backend system for conducting and managing online examinations",
    version="1.0.0",
)

# ─────────────────────────────────────────────────────────────
# CORS Middleware
# ─────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─────────────────────────────────────────────────────────────
# Request Logging Middleware
# ─────────────────────────────────────────────────────────────
@app.middleware("http")
async def log_requests(request: Request, call_next):
    start_time = time.time()

    response = await call_next(request)

    duration = round((time.time() - start_time) * 1000, 2)

    logger.info(
        f"REQUEST | {request.method} {request.url.path} | "
        f"status={response.status_code} | duration={duration}ms"
    )

    # Store monitoring metrics
    from app.monitoring import record_request

    record_request(
        request.method,
        request.url.path,
        response.status_code,
        duration
    )

    return response

# ─────────────────────────────────────────────────────────────
# Routers
# ─────────────────────────────────────────────────────────────
app.include_router(
    auth.router,
    prefix="/api/auth",
    tags=["Auth"]
)

app.include_router(
    users.router,
    prefix="/api/users",
    tags=["Users"]
)

app.include_router(
    exams.router,
    prefix="/api/exams",
    tags=["Exams"]
)

app.include_router(
    questions.router,
    prefix="/api/questions",
    tags=["Questions"]
)

app.include_router(
    student_answers.router,
    prefix="/api/answers",
    tags=["Answers"]
)

app.include_router(
    results.router,
    prefix="/api/results",
    tags=["Results"]
)

app.include_router(
    metrics_router,
    prefix="/api/monitoring",
    tags=["Monitoring"]
)

# ─────────────────────────────────────────────────────────────
# Root Endpoint
# ─────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "message": "Online Examination System API",
        "status": "running"
    }