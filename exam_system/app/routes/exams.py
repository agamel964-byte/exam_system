from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import Exam
from app.schemas import ExamCreate, ExamOut, ExamUpdate
from app.auth import get_current_user, require_admin
from app.cache import cache_get, cache_set, cache_delete, cache_delete_pattern, key_exams_all, key_exam
from app.logging_config import logger

router = APIRouter()


@router.get("/", response_model=List[ExamOut])
def get_all_exams(db: Session = Depends(get_db), _=Depends(get_current_user)):
    cached = cache_get(key_exams_all())
    if cached:
        return cached
    exams = db.query(Exam).filter(Exam.is_active == True).all()
    data  = [ExamOut.model_validate(e).model_dump() for e in exams]
    cache_set(key_exams_all(), data)
    logger.info("Fetched all exams (DB)")
    return exams


@router.get("/{exam_id}", response_model=ExamOut)
def get_exam(exam_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    cached = cache_get(key_exam(exam_id))
    if cached:
        return cached
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    cache_set(key_exam(exam_id), ExamOut.model_validate(exam).model_dump())
    return exam


@router.post("/", response_model=ExamOut, status_code=status.HTTP_201_CREATED)
def create_exam(exam_in: ExamCreate, db: Session = Depends(get_db), current_user=Depends(require_admin)):
    exam = Exam(**exam_in.model_dump(), created_by=current_user.id)
    db.add(exam)
    db.commit()
    db.refresh(exam)
    cache_delete(key_exams_all())
    logger.info(f"Exam created: '{exam.title}' by {current_user.username}")
    return exam


@router.put("/{exam_id}", response_model=ExamOut)
def update_exam(exam_id: int, exam_in: ExamUpdate, db: Session = Depends(get_db), current_user=Depends(require_admin)):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    for field, value in exam_in.model_dump(exclude_unset=True).items():
        setattr(exam, field, value)
    db.commit()
    db.refresh(exam)
    cache_delete(key_exam(exam_id))
    cache_delete(key_exams_all())
    logger.info(f"Exam {exam_id} updated by {current_user.username}")
    return exam


@router.delete("/{exam_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_exam(exam_id: int, db: Session = Depends(get_db), current_user=Depends(require_admin)):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    db.delete(exam)
    db.commit()
    cache_delete(key_exam(exam_id))
    cache_delete(key_exams_all())
    cache_delete_pattern(f"questions:exam:{exam_id}*")
    logger.info(f"Exam {exam_id} deleted by {current_user.username}")
