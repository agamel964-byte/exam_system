from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List
from app.database import get_db
from app.models import Result, Exam
from app.schemas import ResultOut, AnalyticsOut
from app.auth import get_current_user, require_admin
from app.cache import cache_get, cache_set, cache_delete, key_results_all, key_result
from app.logging_config import logger

router = APIRouter()


@router.get("/", response_model=List[ResultOut], dependencies=[Depends(require_admin)])
def get_all_results(db: Session = Depends(get_db)):
    cached = cache_get(key_results_all())
    if cached:
        return cached
    results = db.query(Result).all()
    data = [ResultOut.model_validate(r).model_dump() for r in results]
    cache_set(key_results_all(), data)
    return results


@router.get("/my", response_model=List[ResultOut])
def get_my_results(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    return db.query(Result).filter(Result.student_id == current_user.id).all()


@router.get("/exam/{exam_id}", response_model=List[ResultOut], dependencies=[Depends(require_admin)])
def get_results_by_exam(exam_id: int, db: Session = Depends(get_db)):
    return db.query(Result).filter(Result.exam_id == exam_id).all()


@router.get("/{result_id}", response_model=ResultOut)
def get_result(result_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    cached = cache_get(key_result(result_id))
    if cached:
        result_data = cached
        if current_user.role != "admin" and result_data["student_id"] != current_user.id:
            raise HTTPException(status_code=403, detail="Access denied")
        return result_data

    result = db.query(Result).filter(Result.id == result_id).first()
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    if current_user.role != "admin" and result.student_id != current_user.id:
        raise HTTPException(status_code=403, detail="Access denied")

    cache_set(key_result(result_id), ResultOut.model_validate(result).model_dump())
    return result


@router.delete("/{result_id}", status_code=204, dependencies=[Depends(require_admin)])
def delete_result(result_id: int, db: Session = Depends(get_db)):
    result = db.query(Result).filter(Result.id == result_id).first()
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")
    db.delete(result)
    db.commit()
    cache_delete(key_result(result_id))
    cache_delete(key_results_all())


@router.get("/analytics/{exam_id}", response_model=AnalyticsOut, dependencies=[Depends(require_admin)])
def get_analytics(exam_id: int, db: Session = Depends(get_db)):
    exam = db.query(Exam).filter(Exam.id == exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    results = db.query(Result).filter(Result.exam_id == exam_id).all()
    if not results:
        return AnalyticsOut(
            exam_id=exam_id, exam_title=exam.title,
            total_attempts=0, average_score=0, highest_score=0,
            lowest_score=0, pass_rate=0
        )

    scores = [r.percentage for r in results]
    passed = sum(1 for r in results if r.passed)

    return AnalyticsOut(
        exam_id        = exam_id,
        exam_title     = exam.title,
        total_attempts = len(results),
        average_score  = round(sum(scores) / len(scores), 2),
        highest_score  = round(max(scores), 2),
        lowest_score   = round(min(scores), 2),
        pass_rate      = round(passed / len(results) * 100, 2),
    )
