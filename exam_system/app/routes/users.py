from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models import User
from app.schemas import UserOut, UserUpdate
from app.auth import get_current_user, require_admin
from app.cache import cache_get, cache_set, cache_delete, key_users_all
from app.logging_config import logger

router = APIRouter()


@router.get("/", response_model=List[UserOut], dependencies=[Depends(require_admin)])
def get_all_users(db: Session = Depends(get_db)):
    cached = cache_get(key_users_all())
    if cached:
        return cached
    users = db.query(User).all()
    data  = [UserOut.model_validate(u).model_dump() for u in users]
    cache_set(key_users_all(), data)
    return users


@router.get("/me", response_model=UserOut)
def get_me(current_user=Depends(get_current_user)):
    return current_user


@router.get("/{user_id}", response_model=UserOut, dependencies=[Depends(require_admin)])
def get_user(user_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


@router.put("/{user_id}", response_model=UserOut)
def update_user(user_id: int, user_in: UserUpdate, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    if current_user.role != "admin" and current_user.id != user_id:
        raise HTTPException(status_code=403, detail="Cannot update other users")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    for field, value in user_in.model_dump(exclude_unset=True).items():
        setattr(user, field, value)
    db.commit()
    db.refresh(user)
    cache_delete(key_users_all())
    logger.info(f"User {user_id} updated by {current_user.username}")
    return user


@router.delete("/{user_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(require_admin)])
def delete_user(user_id: int, db: Session = Depends(get_db), current_user=Depends(require_admin)):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    db.delete(user)
    db.commit()
    cache_delete(key_users_all())
    logger.info(f"User {user_id} deleted by {current_user.username}")
