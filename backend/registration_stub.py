import subprocess
import os
import sys  # ← 新增



def run_registration(
    slices_path_full,
    slices_path_roi,
    metadata_path_full,
    metadata_path_roi,
    output_cube_roi_dir,
    output_cube_full_dir,
    circle_roi_radius_margin=0,
):
    """
    调用 registration_auto.py 进行图像预处理。

    参数说明：
    - slices_path_full: HR 图像文件夹路径
    - slices_path_roi:  LR 图像文件夹路径
    - metadata_path_full: HR 的 scan settings.txt 路径
    - metadata_path_roi:  LR 的 scan settings.txt 路径
    - output_cube_roi_dir: 生成 ROI 输出路径（目录）
    - output_cube_full_dir: 生成 FULL 输出路径（目录）
    - circle_roi_radius_margin: 半径外扩量（默认 0）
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

    # 调用脚本
    result = subprocess.run(cmd, capture_output=True, text=True)

    if result.returncode != 0:
        raise RuntimeError(f"[Preprocessing Failed]\n{result.stderr}")

    return result.stdout
