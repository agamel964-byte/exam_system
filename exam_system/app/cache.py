import redis
import json
import os
from typing import Optional, Any
from app.logging_config import logger

REDIS_URL = os.getenv("REDIS_URL", "redis://localhost:6379/0")

try:
    redis_client = redis.from_url(REDIS_URL, decode_responses=True, socket_connect_timeout=2)
    redis_client.ping()
    logger.info("Redis connected successfully")
    REDIS_AVAILABLE = True
except Exception as e:
    logger.warning(f"Redis not available, caching disabled: {e}")
    redis_client = None
    REDIS_AVAILABLE = False

DEFAULT_TTL = 300  # 5 minutes


def cache_get(key: str) -> Optional[Any]:
    if not REDIS_AVAILABLE or redis_client is None:
        return None
    try:
        data = redis_client.get(key)
        if data:
            logger.debug(f"Cache HIT: {key}")
            return json.loads(data)
        logger.debug(f"Cache MISS: {key}")
        return None
    except Exception as e:
        logger.error(f"Cache GET error for {key}: {e}")
        return None


def cache_set(key: str, value: Any, ttl: int = DEFAULT_TTL):
    if not REDIS_AVAILABLE or redis_client is None:
        return
    try:
        redis_client.setex(key, ttl, json.dumps(value, default=str))
        logger.debug(f"Cache SET: {key} TTL={ttl}s")
    except Exception as e:
        logger.error(f"Cache SET error for {key}: {e}")


def cache_delete(key: str):
    if not REDIS_AVAILABLE or redis_client is None:
        return
    try:
        redis_client.delete(key)
        logger.debug(f"Cache DELETE: {key}")
    except Exception as e:
        logger.error(f"Cache DELETE error for {key}: {e}")


def cache_delete_pattern(pattern: str):
    if not REDIS_AVAILABLE or redis_client is None:
        return
    try:
        keys = redis_client.keys(pattern)
        if keys:
            redis_client.delete(*keys)
            logger.debug(f"Cache DELETE pattern={pattern}, removed {len(keys)} keys")
    except Exception as e:
        logger.error(f"Cache DELETE pattern error: {e}")


# ─── Cache Keys ───────────────────────────────────────────────────────────────
def key_exams_all():      return "exams:all"
def key_exam(exam_id):    return f"exams:{exam_id}"
def key_questions(exam_id): return f"questions:exam:{exam_id}"
def key_results_all():    return "results:all"
def key_result(result_id): return f"results:{result_id}"
def key_users_all():      return "users:all"
