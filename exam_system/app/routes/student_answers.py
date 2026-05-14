from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import StudentAnswer, Question, Exam, Result
from app.schemas import ExamSubmission, StudentAnswerOut, ResultOut
from app.auth import get_current_user, require_admin
from app.cache import cache_delete, key_results_all
from app.logging_config import logger

router = APIRouter()


@router.post("/submit", response_model=ResultOut, status_code=status.HTTP_201_CREATED)
def submit_exam(submission: ExamSubmission, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Only students can submit exams")

    exam = db.query(Exam).filter(Exam.id == submission.exam_id).first()
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")

    # Check for duplicate submission
    existing = db.query(Result).filter(
        Result.student_id == current_user.id,
        Result.exam_id == submission.exam_id
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="You have already submitted this exam")

    score = 0.0
    saved_answers = []

    for ans in submission.answers:
        question = db.query(Question).filter(
            Question.id == ans.question_id,
            Question.exam_id == submission.exam_id
        ).first()
        if not question:
            raise HTTPException(status_code=404, detail=f"Question {ans.question_id} not found in this exam")

        is_correct = ans.answer.upper().strip() == question.correct_answer.upper().strip()
        if is_correct:
            score += question.marks

        student_answer = StudentAnswer(
            student_id  = current_user.id,
            question_id = ans.question_id,
            exam_id     = submission.exam_id,
            answer      = ans.answer,
            is_correct  = is_correct,
        )
        saved_answers.append(student_answer)

    db.add_all(saved_answers)

    percentage = round((score / exam.total_marks * 100), 2) if exam.total_marks > 0 else 0
    passed     = percentage >= exam.pass_marks

    result = Result(
        student_id    = current_user.id,
        exam_id       = submission.exam_id,
        score         = score,
        total_marks   = exam.total_marks,
        percentage    = percentage,
        passed        = passed,
        time_taken_min = submission.time_taken_min,
    )
    db.add(result)
    db.commit()
    db.refresh(result)

    cache_delete(key_results_all())
    logger.info(
        f"Exam submitted: student={current_user.username} exam={exam.title} "
        f"score={score}/{exam.total_marks} passed={passed}"
    )
    return result


@router.get("/my/{exam_id}", response_model=List[StudentAnswerOut])
def get_my_answers(exam_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    answers = db.query(StudentAnswer).filter(
        StudentAnswer.student_id == current_user.id,
        StudentAnswer.exam_id == exam_id,
    ).all()
    return answers


@router.get("/all/{exam_id}", response_model=List[StudentAnswerOut], dependencies=[Depends(require_admin)])
def get_all_answers_for_exam(exam_id: int, db: Session = Depends(get_db)):
    return db.query(StudentAnswer).filter(StudentAnswer.exam_id == exam_id).all()
