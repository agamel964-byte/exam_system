from pydantic import BaseModel, EmailStr, field_validator
from typing import Optional, List
from datetime import datetime
from enum import Enum


# ─── Enums ────────────────────────────────────────────────────────────────────
class RoleEnum(str, Enum):
    admin   = "admin"
    student = "student"


class QuestionTypeEnum(str, Enum):
    mcq        = "mcq"
    true_false = "true_false"


# ─── Auth / User ──────────────────────────────────────────────────────────────
class UserCreate(BaseModel):
    username:  str
    email:     EmailStr
    full_name: Optional[str] = None
    password:  str
    role:      RoleEnum = RoleEnum.student


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    email:     Optional[EmailStr] = None
    is_active: Optional[bool] = None


class UserOut(BaseModel):
    id:         int
    username:   str
    email:      str
    full_name:  Optional[str]
    role:       RoleEnum
    is_active:  bool
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type:   str = "bearer"


class TokenData(BaseModel):
    user_id:  Optional[int] = None
    username: Optional[str] = None
    role:     Optional[str] = None


class LoginRequest(BaseModel):
    username: str
    password: str


# ─── Exam ─────────────────────────────────────────────────────────────────────
class ExamCreate(BaseModel):
    title:        str
    description:  Optional[str] = None
    duration_min: int = 60
    pass_marks:   float = 50.0


class ExamUpdate(BaseModel):
    title:        Optional[str] = None
    description:  Optional[str] = None
    duration_min: Optional[int] = None
    pass_marks:   Optional[float] = None
    is_active:    Optional[bool] = None


class ExamOut(BaseModel):
    id:           int
    title:        str
    description:  Optional[str]
    duration_min: int
    total_marks:  float
    pass_marks:   float
    is_active:    bool
    created_by:   int
    created_at:   datetime

    class Config:
        from_attributes = True


# ─── Question ─────────────────────────────────────────────────────────────────
class QuestionCreate(BaseModel):
    exam_id:       int
    text:          str
    question_type: QuestionTypeEnum = QuestionTypeEnum.mcq
    option_a:      Optional[str] = None
    option_b:      Optional[str] = None
    option_c:      Optional[str] = None
    option_d:      Optional[str] = None
    correct_answer: str
    marks:         float = 1.0

    @field_validator("correct_answer")
    @classmethod
    def validate_answer(cls, v, info):
        v = v.upper().strip()
        valid = {"A", "B", "C", "D", "TRUE", "FALSE"}
        if v not in valid:
            raise ValueError("correct_answer must be A/B/C/D or True/False")
        return v


class QuestionUpdate(BaseModel):
    text:           Optional[str] = None
    option_a:       Optional[str] = None
    option_b:       Optional[str] = None
    option_c:       Optional[str] = None
    option_d:       Optional[str] = None
    correct_answer: Optional[str] = None
    marks:          Optional[float] = None


class QuestionOut(BaseModel):
    id:             int
    exam_id:        int
    text:           str
    question_type:  QuestionTypeEnum
    option_a:       Optional[str]
    option_b:       Optional[str]
    option_c:       Optional[str]
    option_d:       Optional[str]
    correct_answer: str
    marks:          float

    class Config:
        from_attributes = True


class QuestionOutStudent(BaseModel):
    """Question schema without correct_answer for students"""
    id:            int
    exam_id:       int
    text:          str
    question_type: QuestionTypeEnum
    option_a:      Optional[str]
    option_b:      Optional[str]
    option_c:      Optional[str]
    option_d:      Optional[str]
    marks:         float

    class Config:
        from_attributes = True


# ─── StudentAnswer ────────────────────────────────────────────────────────────
class AnswerSubmit(BaseModel):
    question_id: int
    answer:      str


class ExamSubmission(BaseModel):
    exam_id:     int
    answers:     List[AnswerSubmit]
    time_taken_min: Optional[int] = None


class StudentAnswerOut(BaseModel):
    id:           int
    student_id:   int
    question_id:  int
    exam_id:      int
    answer:       str
    is_correct:   bool
    submitted_at: datetime

    class Config:
        from_attributes = True


# ─── Result ───────────────────────────────────────────────────────────────────
class ResultOut(BaseModel):
    id:             int
    student_id:     int
    exam_id:        int
    score:          float
    total_marks:    float
    percentage:     float
    passed:         bool
    time_taken_min: Optional[int]
    submitted_at:   datetime

    class Config:
        from_attributes = True


class AnalyticsOut(BaseModel):
    exam_id:        int
    exam_title:     str
    total_attempts: int
    average_score:  float
    highest_score:  float
    lowest_score:   float
    pass_rate:      float
