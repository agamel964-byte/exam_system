from sqlalchemy import (
    Column, Integer, String, Boolean, Float, DateTime,
    ForeignKey, Text, Enum as SAEnum
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import enum
from app.database import Base


class RoleEnum(str, enum.Enum):
    admin = "admin"
    student = "student"


class User(Base):
    __tablename__ = "users"

    id         = Column(Integer, primary_key=True, index=True)
    username   = Column(String(50), unique=True, index=True, nullable=False)
    email      = Column(String(100), unique=True, index=True, nullable=False)
    full_name  = Column(String(100))
    hashed_password = Column(String(255), nullable=False)
    role       = Column(SAEnum(RoleEnum), default=RoleEnum.student, nullable=False)
    is_active  = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    exams_created = relationship("Exam", back_populates="creator")
    answers       = relationship("StudentAnswer", back_populates="student")
    results       = relationship("Result", back_populates="student")


class Exam(Base):
    __tablename__ = "exams"

    id           = Column(Integer, primary_key=True, index=True)
    title        = Column(String(200), nullable=False)
    description  = Column(Text)
    duration_min = Column(Integer, nullable=False, default=60)  # minutes
    total_marks  = Column(Float, default=0.0)
    pass_marks   = Column(Float, default=0.0)
    is_active    = Column(Boolean, default=True)
    created_by   = Column(Integer, ForeignKey("users.id"))
    created_at   = Column(DateTime(timezone=True), server_default=func.now())
    updated_at   = Column(DateTime(timezone=True), onupdate=func.now())

    creator   = relationship("User", back_populates="exams_created")
    questions = relationship("Question", back_populates="exam", cascade="all, delete-orphan")
    results   = relationship("Result", back_populates="exam")


class QuestionTypeEnum(str, enum.Enum):
    mcq   = "mcq"
    true_false = "true_false"


class Question(Base):
    __tablename__ = "questions"

    id              = Column(Integer, primary_key=True, index=True)
    exam_id         = Column(Integer, ForeignKey("exams.id", ondelete="CASCADE"), nullable=False)
    text            = Column(Text, nullable=False)
    question_type   = Column(SAEnum(QuestionTypeEnum), default=QuestionTypeEnum.mcq)
    option_a        = Column(String(500))
    option_b        = Column(String(500))
    option_c        = Column(String(500))
    option_d        = Column(String(500))
    correct_answer  = Column(String(10), nullable=False)  # 'A','B','C','D' or 'True'/'False'
    marks           = Column(Float, default=1.0)
    created_at      = Column(DateTime(timezone=True), server_default=func.now())

    exam    = relationship("Exam", back_populates="questions")
    answers = relationship("StudentAnswer", back_populates="question")


class StudentAnswer(Base):
    __tablename__ = "student_answers"

    id          = Column(Integer, primary_key=True, index=True)
    student_id  = Column(Integer, ForeignKey("users.id"), nullable=False)
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=False)
    exam_id     = Column(Integer, ForeignKey("exams.id"), nullable=False)
    answer      = Column(String(10), nullable=False)
    is_correct  = Column(Boolean, default=False)
    submitted_at = Column(DateTime(timezone=True), server_default=func.now())

    student  = relationship("User", back_populates="answers")
    question = relationship("Question", back_populates="answers")


class Result(Base):
    __tablename__ = "results"

    id            = Column(Integer, primary_key=True, index=True)
    student_id    = Column(Integer, ForeignKey("users.id"), nullable=False)
    exam_id       = Column(Integer, ForeignKey("exams.id"), nullable=False)
    score         = Column(Float, default=0.0)
    total_marks   = Column(Float, default=0.0)
    percentage    = Column(Float, default=0.0)
    passed        = Column(Boolean, default=False)
    time_taken_min = Column(Integer)
    submitted_at  = Column(DateTime(timezone=True), server_default=func.now())

    student = relationship("User", back_populates="results")
    exam    = relationship("Exam", back_populates="results")
