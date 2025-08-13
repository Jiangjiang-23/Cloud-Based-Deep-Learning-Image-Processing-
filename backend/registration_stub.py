import os
import sys
import re
import subprocess
from app.utils.progress import write_progress  # adjust the import path if your project structure differs


def run_registration(
    slices_path_full: str,
    slices_path_roi: str,
    metadata_path_full: str,
    metadata_path_roi: str,
    output_cube_roi_dir: str,
    output_cube_full_dir: str,
    circle_roi_radius_margin: int = 0,
    history_dir: str | None = None,  # optional: directory to write progress file
) -> str:
    """
    Run registration_auto.py and stream progress lines.

    The called script should print lines like:
        "PROGRESS: <percent> <message>"
    e.g.:
        PROGRESS: 40 ROI Pass 1: Finding global min/max

    Args:
        slices_path_full: Full (LR/HR per your naming) slices directory.
        slices_path_roi: ROI slices directory.
        metadata_path_full: Path to scan settings for full volume.
        metadata_path_roi: Path to scan settings for ROI volume.
        output_cube_roi_dir: Output directory for ROI artifacts.
        output_cube_full_dir: Output directory for full-volume artifacts.
        circle_roi_radius_margin: Margin to adjust the detected circle radius.
        history_dir: If provided, progress will be written to preprocess_progress.json in this directory.

    Returns:
        Combined non-progress stdout from the process as a single string.

    Raises:
        RuntimeError: If the subprocess returns a non-zero exit code.
    """
    cmd = [
        sys.executable, "registration_auto.py",
        "--slices_path_full", slices_path_full,
        "--slices_path_roi", slices_path_roi,
        "--metadata_path_full", metadata_path_full,
        "--metadata_path_roi", metadata_path_roi,
        "--output_cube_roi_dir", output_cube_roi_dir,
        "--output_cube_full_dir", output_cube_full_dir,
        "--circle_roi_radius_margin", str(circle_roi_radius_margin),
    ]

    # Start subprocess and stream stdout
    process = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,                # decode to str
        bufsize=1,                # line-buffered
        universal_newlines=True,  # ensure \n handling
    )

    progress_re = re.compile(r"^PROGRESS:\s*(\d+)\s*(.*)$")
    log_lines: list[str] = []

    try:
        assert process.stdout is not None  # for type checkers
        for raw_line in iter(process.stdout.readline, ""):
            line = raw_line.rstrip("\r\n")
            m = progress_re.match(line)
            if m:
                pct = int(m.group(1))
                msg = m.group(2)
                if history_dir:
                    status = "running" if pct < 100 else "done"
                    write_progress(history_dir, status=status, percent=pct, message=msg)
            else:
                # keep non-progress output for logging/return
                if line:
                    log_lines.append(line)
    finally:
        if process.stdout:
            process.stdout.close()

    return_code = process.wait()

    if return_code != 0:
        # include the last lines of output to help debugging
        tail = os.linesep.join(log_lines[-50:])  # last 50 lines
        raise RuntimeError(f"[Preprocessing Failed]\n{tail}")

    return os.linesep.join(log_lines)