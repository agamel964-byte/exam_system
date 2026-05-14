from fastapi import APIRouter, Depends
from collections import defaultdict, deque
from datetime import datetime
from typing import List, Dict
from app.auth import require_admin

metrics_router = APIRouter()

# In-memory metrics store (replace with Prometheus/InfluxDB in production)
_request_counts: Dict[str, int] = defaultdict(int)
_error_counts:   Dict[str, int] = defaultdict(int)
_response_times: deque = deque(maxlen=1000)
_recent_errors:  deque = deque(maxlen=100)
_health_status = {"status": "healthy", "started_at": datetime.utcnow().isoformat()}


def record_request(method: str, path: str, status_code: int, duration_ms: float):
    key = f"{method}:{path}"
    _request_counts[key] += 1
    _response_times.append({"path": path, "duration_ms": duration_ms, "ts": datetime.utcnow().isoformat()})

    if status_code >= 400:
        _error_counts[key] += 1
        _recent_errors.append({
            "method": method,
            "path": path,
            "status_code": status_code,
            "duration_ms": duration_ms,
            "ts": datetime.utcnow().isoformat(),
        })


@metrics_router.get("/metrics", dependencies=[Depends(require_admin)])
def get_metrics():
    total_requests = sum(_request_counts.values())
    total_errors   = sum(_error_counts.values())
    avg_response   = (
        round(sum(r["duration_ms"] for r in _response_times) / len(_response_times), 2)
        if _response_times else 0
    )

    return {
        "health": _health_status,
        "total_requests": total_requests,
        "total_errors":   total_errors,
        "error_rate":     round(total_errors / total_requests * 100, 2) if total_requests else 0,
        "avg_response_ms": avg_response,
        "endpoints": dict(_request_counts),
        "recent_errors": list(_recent_errors)[-10:],
    }


@metrics_router.get("/dashboard", dependencies=[Depends(require_admin)])
def get_dashboard():
    """Returns data for the monitoring dashboard"""
    top_endpoints = sorted(_request_counts.items(), key=lambda x: x[1], reverse=True)[:10]
    top_errors    = sorted(_error_counts.items(), key=lambda x: x[1], reverse=True)[:5]

    return {
        "top_endpoints":    [{"endpoint": k, "count": v} for k, v in top_endpoints],
        "top_errors":       [{"endpoint": k, "count": v} for k, v in top_errors],
        "recent_errors":    list(_recent_errors)[-20:],
        "recent_requests":  list(_response_times)[-20:],
        "health":           _health_status,
    }
