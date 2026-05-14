"""
Comprehensive test suite for the Online Examination System.
Run with: pytest tests/ -v
"""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.main import app
from app.database import Base, get_db
from app.models import User
from app.auth import hash_password

# ─── Test DB setup ────────────────────────────────────────────────────────────
TEST_DATABASE_URL = "sqlite:///./test_exam.db"
engine_test = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine_test)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True, scope="function")
def setup_db():
    Base.metadata.create_all(bind=engine_test)
    yield
    Base.metadata.drop_all(bind=engine_test)


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


# ─── Helpers ─────────────────────────────────────────────────────────────────
def create_user(db, username="testuser", password="pass123", role="student"):
    user = User(
        username=username,
        email=f"{username}@test.com",
        full_name="Test User",
        hashed_password=hash_password(password),
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def get_token(client, username, password):
    resp = client.post("/api/auth/login", json={"username": username, "password": password})
    return resp.json()["access_token"]


def auth_headers(token):
    return {"Authorization": f"Bearer {token}"}


# ─── Auth Tests ───────────────────────────────────────────────────────────────
class TestAuth:
    def test_register_success(self, client):
        resp = client.post("/api/auth/register", json={
            "username": "newuser", "email": "new@test.com",
            "password": "secret123", "role": "student"
        })
        assert resp.status_code == 201
        data = resp.json()
        assert data["username"] == "newuser"
        assert data["role"] == "student"
        assert "hashed_password" not in data

    def test_register_duplicate_username(self, client, db):
        create_user(db, "dupuser")
        resp = client.post("/api/auth/register", json={
            "username": "dupuser", "email": "other@test.com",
            "password": "pass", "role": "student"
        })
        assert resp.status_code == 400
        assert "Username" in resp.json()["detail"]

    def test_register_duplicate_email(self, client, db):
        create_user(db, "user1")
        resp = client.post("/api/auth/register", json={
            "username": "user2", "email": "user1@test.com",
            "password": "pass", "role": "student"
        })
        assert resp.status_code == 400

    def test_login_success(self, client, db):
        create_user(db, "loginuser", "mypassword")
        resp = client.post("/api/auth/login", json={"username": "loginuser", "password": "mypassword"})
        assert resp.status_code == 200
        data = resp.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"

    def test_login_wrong_password(self, client, db):
        create_user(db, "loginuser2", "correct")
        resp = client.post("/api/auth/login", json={"username": "loginuser2", "password": "wrong"})
        assert resp.status_code == 401

    def test_login_nonexistent_user(self, client):
        resp = client.post("/api/auth/login", json={"username": "ghost", "password": "pass"})
        assert resp.status_code == 401

    def test_access_protected_route_without_token(self, client):
        resp = client.get("/api/users/me")
        assert resp.status_code == 401

    def test_access_protected_route_with_token(self, client, db):
        create_user(db, "authuser", "pass123")
        token = get_token(client, "authuser", "pass123")
        resp = client.get("/api/users/me", headers=auth_headers(token))
        assert resp.status_code == 200
        assert resp.json()["username"] == "authuser"

    def test_invalid_token(self, client):
        resp = client.get("/api/users/me", headers={"Authorization": "Bearer fake.token.here"})
        assert resp.status_code == 401


# ─── Role-Based Access Tests ─────────────────────────────────────────────────
class TestRoles:
    def test_student_cannot_access_admin_endpoints(self, client, db):
        create_user(db, "student1", "pass", role="student")
        token = get_token(client, "student1", "pass")
        resp = client.get("/api/users/", headers=auth_headers(token))
        assert resp.status_code == 403

    def test_admin_can_access_admin_endpoints(self, client, db):
        create_user(db, "admin1", "pass", role="admin")
        token = get_token(client, "admin1", "pass")
        resp = client.get("/api/users/", headers=auth_headers(token))
        assert resp.status_code == 200

    def test_student_cannot_create_exam(self, client, db):
        create_user(db, "student2", "pass", role="student")
        token = get_token(client, "student2", "pass")
        resp = client.post("/api/exams/", json={
            "title": "Test Exam", "duration_min": 60, "pass_marks": 50
        }, headers=auth_headers(token))
        assert resp.status_code == 403

    def test_admin_can_create_exam(self, client, db):
        create_user(db, "admin2", "pass", role="admin")
        token = get_token(client, "admin2", "pass")
        resp = client.post("/api/exams/", json={
            "title": "Admin Exam", "duration_min": 60, "pass_marks": 50
        }, headers=auth_headers(token))
        assert resp.status_code == 201

    def test_student_cannot_delete_exam(self, client, db):
        admin = create_user(db, "admin3", "pass", role="admin")
        student = create_user(db, "student3", "pass", role="student")
        admin_token = get_token(client, "admin3", "pass")
        exam_resp = client.post("/api/exams/", json={
            "title": "Exam to delete", "duration_min": 30, "pass_marks": 50
        }, headers=auth_headers(admin_token))
        exam_id = exam_resp.json()["id"]

        student_token = get_token(client, "student3", "pass")
        resp = client.delete(f"/api/exams/{exam_id}", headers=auth_headers(student_token))
        assert resp.status_code == 403


# ─── CRUD Tests ───────────────────────────────────────────────────────────────
class TestExamCRUD:
    def _admin_token(self, client, db):
        create_user(db, "adminx", "pass", role="admin")
        return get_token(client, "adminx", "pass")

    def test_create_exam(self, client, db):
        token = self._admin_token(client, db)
        resp = client.post("/api/exams/", json={
            "title": "Math Exam", "description": "Basic math",
            "duration_min": 45, "pass_marks": 60
        }, headers=auth_headers(token))
        assert resp.status_code == 201
        assert resp.json()["title"] == "Math Exam"

    def test_get_all_exams(self, client, db):
        token = self._admin_token(client, db)
        client.post("/api/exams/", json={"title": "E1", "duration_min": 30, "pass_marks": 50}, headers=auth_headers(token))
        client.post("/api/exams/", json={"title": "E2", "duration_min": 30, "pass_marks": 50}, headers=auth_headers(token))
        resp = client.get("/api/exams/", headers=auth_headers(token))
        assert resp.status_code == 200
        assert len(resp.json()) >= 2

    def test_get_exam_by_id(self, client, db):
        token = self._admin_token(client, db)
        created = client.post("/api/exams/", json={"title": "Single", "duration_min": 60, "pass_marks": 50}, headers=auth_headers(token)).json()
        resp = client.get(f"/api/exams/{created['id']}", headers=auth_headers(token))
        assert resp.status_code == 200
        assert resp.json()["id"] == created["id"]

    def test_get_nonexistent_exam(self, client, db):
        token = self._admin_token(client, db)
        resp = client.get("/api/exams/9999", headers=auth_headers(token))
        assert resp.status_code == 404

    def test_update_exam(self, client, db):
        token = self._admin_token(client, db)
        created = client.post("/api/exams/", json={"title": "Old Title", "duration_min": 60, "pass_marks": 50}, headers=auth_headers(token)).json()
        resp = client.put(f"/api/exams/{created['id']}", json={"title": "New Title"}, headers=auth_headers(token))
        assert resp.status_code == 200
        assert resp.json()["title"] == "New Title"

    def test_delete_exam(self, client, db):
        token = self._admin_token(client, db)
        created = client.post("/api/exams/", json={"title": "To Delete", "duration_min": 60, "pass_marks": 50}, headers=auth_headers(token)).json()
        resp = client.delete(f"/api/exams/{created['id']}", headers=auth_headers(token))
        assert resp.status_code == 204
        # Verify it's gone
        get_resp = client.get(f"/api/exams/{created['id']}", headers=auth_headers(token))
        assert get_resp.status_code == 404


# ─── Exam Submission & Business Logic ─────────────────────────────────────────
class TestExamSubmission:
    def _setup(self, client, db):
        admin = create_user(db, "subadmin", "pass", role="admin")
        student = create_user(db, "substudent", "pass", role="student")
        admin_token = get_token(client, "subadmin", "pass")
        student_token = get_token(client, "substudent", "pass")

        exam = client.post("/api/exams/", json={"title": "Quiz", "duration_min": 30, "pass_marks": 50}, headers=auth_headers(admin_token)).json()
        q1 = client.post("/api/questions/", json={
            "exam_id": exam["id"], "text": "What is 2+2?", "question_type": "mcq",
            "option_a": "3", "option_b": "4", "option_c": "5", "option_d": "6",
            "correct_answer": "B", "marks": 1.0
        }, headers=auth_headers(admin_token)).json()
        q2 = client.post("/api/questions/", json={
            "exam_id": exam["id"], "text": "Sky is blue?", "question_type": "true_false",
            "correct_answer": "TRUE", "marks": 1.0
        }, headers=auth_headers(admin_token)).json()

        return admin_token, student_token, exam, q1, q2

    def test_student_can_submit_exam(self, client, db):
        _, student_token, exam, q1, q2 = self._setup(client, db)
        resp = client.post("/api/answers/submit", json={
            "exam_id": exam["id"],
            "answers": [
                {"question_id": q1["id"], "answer": "B"},
                {"question_id": q2["id"], "answer": "TRUE"},
            ],
            "time_taken_min": 10
        }, headers=auth_headers(student_token))
        assert resp.status_code == 201
        data = resp.json()
        assert data["score"] == 2.0
        assert data["passed"] == True

    def test_prevent_double_submission(self, client, db):
        _, student_token, exam, q1, q2 = self._setup(client, db)
        payload = {"exam_id": exam["id"], "answers": [{"question_id": q1["id"], "answer": "B"}]}
        client.post("/api/answers/submit", json=payload, headers=auth_headers(student_token))
        resp = client.post("/api/answers/submit", json=payload, headers=auth_headers(student_token))
        assert resp.status_code == 400
        assert "already submitted" in resp.json()["detail"]

    def test_admin_cannot_submit_exam(self, client, db):
        admin_token, _, exam, q1, _ = self._setup(client, db)
        resp = client.post("/api/answers/submit", json={
            "exam_id": exam["id"],
            "answers": [{"question_id": q1["id"], "answer": "B"}]
        }, headers=auth_headers(admin_token))
        assert resp.status_code == 403

    def test_wrong_answer_grading(self, client, db):
        _, student_token, exam, q1, q2 = self._setup(client, db)
        resp = client.post("/api/answers/submit", json={
            "exam_id": exam["id"],
            "answers": [
                {"question_id": q1["id"], "answer": "A"},  # wrong
                {"question_id": q2["id"], "answer": "FALSE"},  # wrong
            ]
        }, headers=auth_headers(student_token))
        assert resp.status_code == 201
        assert resp.json()["score"] == 0.0
        assert resp.json()["passed"] == False


# ─── Edge Cases ───────────────────────────────────────────────────────────────
class TestEdgeCases:
    def test_invalid_question_answer_type(self, client, db):
        admin = create_user(db, "edgeadmin", "pass", role="admin")
        token = get_token(client, "edgeadmin", "pass")
        client.post("/api/exams/", json={"title": "E", "duration_min": 30, "pass_marks": 50}, headers=auth_headers(token))
        resp = client.post("/api/questions/", json={
            "exam_id": 1, "text": "Q?", "correct_answer": "X"  # invalid
        }, headers=auth_headers(token))
        assert resp.status_code == 422  # Pydantic validation error

    def test_missing_required_fields(self, client, db):
        admin = create_user(db, "fieldadmin", "pass", role="admin")
        token = get_token(client, "fieldadmin", "pass")
        resp = client.post("/api/exams/", json={"description": "No title"}, headers=auth_headers(token))
        assert resp.status_code == 422

    def test_result_access_by_wrong_student(self, client, db):
        admin = create_user(db, "secadmin", "pass", role="admin")
        s1 = create_user(db, "student_sec1", "pass", role="student")
        s2 = create_user(db, "student_sec2", "pass", role="student")
        admin_token = get_token(client, "secadmin", "pass")
        s2_token = get_token(client, "student_sec2", "pass")

        exam = client.post("/api/exams/", json={"title": "Priv", "duration_min": 30, "pass_marks": 50}, headers=auth_headers(admin_token)).json()
        q = client.post("/api/questions/", json={
            "exam_id": exam["id"], "text": "Q", "correct_answer": "A", "marks": 1
        }, headers=auth_headers(admin_token)).json()

        s1_token = get_token(client, "student_sec1", "pass")
        result = client.post("/api/answers/submit", json={
            "exam_id": exam["id"], "answers": [{"question_id": q["id"], "answer": "A"}]
        }, headers=auth_headers(s1_token)).json()

        # s2 tries to read s1's result
        resp = client.get(f"/api/results/{result['id']}", headers=auth_headers(s2_token))
        assert resp.status_code == 403
