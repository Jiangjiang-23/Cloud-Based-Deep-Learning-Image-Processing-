# utils/progress.py
import json
import os
import time

def progress_path(history_dir: str) -> str:
    return os.path.join(history_dir, "preprocess_progress.json")

def write_progress(history_dir: str, status: str = "idle", percent: int = 0, message: str = "") -> None:
    p = progress_path(history_dir)
    tmp = p + ".tmp"
    os.makedirs(history_dir, exist_ok=True)
    with open(tmp, "w") as f:
        json.dump({
            "status": status,
            "percent": int(percent),
            "message": message,
            "ts": time.time()
        }, f)
    os.replace(tmp, p)
