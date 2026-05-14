from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import Question, Exam
from app.schemas import QuestionCreate, QuestionOut, QuestionUpdate, QuestionOutStudent
from app.auth import get_current_user, require_admin
from app.cache import cache_get, cache_set, cache_delete, key_questions, key_exam
from app.logging_config import logger

router = APIRouter()


def _update_exam_total_marks(db: Session, exam_id: int):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if exam:
        exam.total_marks = sum(q.marks for q in exam.questions)
        db.commit()
        cache_delete(key_exam(exam_id))


@router.get("/exam/{exam_id}", response_model=List[QuestionOutStudent])
def get_questions_for_exam(exam_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    """Students see questions WITHOUT correct_answer"""
    cached = cache_get(key_questions(exam_id))
    if cached and current_user.role == "student":
        return cached

    questions = db.query(Question).filter(Question.exam_id == exam_id).all()
    if not questions:
        exam = db.query(Exam).filter(Exam.id == exam_id).first()
        if not exam:
            raise HTTPException(status_code=404, detail="Exam not found")

    if current_user.role == "student":
        data = [QuestionOutStudent.model_validate(q).model_dump() for q in questions]
        cache_set(key_questions(exam_id), data)
        return questions  # schema strips correct_answer

    return questions  # admin gets full QuestionOut via override below


@router.get("/exam/{exam_id}/admin", response_model=List[QuestionOut], dependencies=[Depends(require_admin)])
def get_questions_admin(exam_id: int, db: Session = Depends(get_db)):
    """Admin view: includes correct_answer"""
    return db.query(Question).filter(Question.exam_id == exam_id).all()


@router.get("/{question_id}", response_model=QuestionOut, dependencies=[Depends(require_admin)])
def get_question(question_id: int, db: Session = Depends(get_db)):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    return q


@router.post("/", response_model=QuestionOut, status_code=status.HTTP_201_CREATED)
def create_question(q_in: QuestionCreate, db: Session = Depends(get_db), current_user=Depends(require_admin)):
    exam = db.query(Exam).filter(Exam.id == q_in.exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    question = Question(**q_in.model_dump())
    db.add(question)
    db.commit()
    db.refresh(question)
    _update_exam_total_marks(db, q_in.exam_id)
    cache_delete(key_questions(q_in.exam_id))
    logger.info(f"Question added to exam {q_in.exam_id} by {current_user.username}")
    return question


@router.put("/{question_id}", response_model=QuestionOut, dependencies=[Depends(require_admin)])
def update_question(question_id: int, q_in: QuestionUpdate, db: Session = Depends(get_db)):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    for field, value in q_in.model_dump(exclude_unset=True).items():
        setattr(q, field, value)
    db.commit()
    db.refresh(q)
    cache_delete(key_questions(q.exam_id))
    _update_exam_total_marks(db, q.exam_id)
    return q


@router.delete("/{question_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def delete_question(question_id: int, db: Session = Depends(get_db)):
    q = db.query(Question).filter(Question.id == question_id).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found")
    exam_id = q.exam_id
    db.delete(q)
    db.commit()
    cache_delete(key_questions(exam_id))
    _update_exam_total_marks(db, exam_id)
