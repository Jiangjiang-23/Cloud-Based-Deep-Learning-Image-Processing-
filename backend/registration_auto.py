import os
import glob
import re
import numpy as np
from skimage import io
import matplotlib.pyplot as plt
import cv2
from tqdm import tqdm
import gc
import argparse
import h5py

gc.collect()
#%%
def parse_args():
    parser = argparse.ArgumentParser(description="Crop ROI and Full 3D volumes based on circle detection")

    parser.add_argument("--slices_path_full", type=str, default="H:/Ying_Project/code/unpaired/New folder/Code_3/meeting/lr", required=False)
    parser.add_argument("--slices_path_roi", type=str, default="H:/Ying_Project/code/unpaired/New folder/Code_3/meeting/hr", required=False)
   
    parser.add_argument("--metadata_path_full", type=str, default="H:/Ying_Project/code/unpaired/New folder/Code_3/meeting/lr/scan settings.txt", required=False)
    parser.add_argument("--metadata_path_roi", type=str, default="H:/Ying_Project/code/unpaired/New folder/Code_3/meeting/hr/scan settings.txt", required=False)
    
    parser.add_argument("--output_cube_roi_dir", type=str, default="./", required=False)
    parser.add_argument("--output_cube_full_dir", type=str, default="./", required=False)
    
    parser.add_argument("--circle_roi_radius_margin", type=int, default=9, required=False)

    return parser.parse_args()

#%%

def get_sorted_list_slices_paths(folder_path, extension, return_slice_num=True):
    """
    Get a sorted list of image file paths from a folder (no subfolders),
    filtering by a single file extension.

    Parameters:
    - folder_path (str): Path to the folder containing images.
    - extension (str): File extension to filter by (e.g., ".png").

    Returns:
    - List[str]: Sorted list of image file paths.
    """
    # Normalize the extension string:
    # - lower() makes the comparison case-insensitive
    # - strip() removes any accidental spaces
    ext = extension.lower().strip()

    # Create a search pattern for files in the folder with any extension
    # "*.*" matches all files with an extension in the folder
    pattern = os.path.join(folder_path, "*.*")

    # Use glob to get all file paths matching the pattern (no recursion here)
    all_files = glob.glob(pattern)

    # Filter files by checking if the filename ends with the given extension
    # f.lower().endswith(ext) ensures case-insensitive matching
    slice_path_list = []
    slice_num_list = [] if return_slice_num else None
    for f in all_files:
        if f.lower().endswith(ext):
            slice_path_list.append(f)
            slice_num_list.append(get_slice_num(f)) if return_slice_num else None
    
    # Sort the list alphabetically and return it
    return sorted(slice_path_list), sorted(slice_num_list) if return_slice_num else None
    

def get_slice_num(filepath):
    """
    Extract the first group of digits that appear after the last underscore
    in the filename (before extension).

    Parameters:
    - filepath (str): Full path or filename string.

    Returns:
    - str or None: Extracted number as a string if found, else None.
    """
    filename = os.path.basename(filepath)  # get filename only

    # Regex explanation:
    # - Look for an underscore _ 
    # - Followed by one or more digits (\d+)
    # - The number must come before the extension (dot)
    # We capture the digits after the last underscore before the extension.
    match = re.search(r"_(\d+)(?=\.\w+$)", filename)
    if match:
        return match.group(1)
    return None

def get_param_values(metadata, param_names, results=None):
    """
    Extract values of multiple parameters allowing extra characters like parentheses in the metadata.

    Args:
        metadata (str): The full metadata string.
        param_names (list of str): List of parameter names to find.

    Returns:
        dict: Keys are parameter names (as given), values are extracted strings or None if not found.
    """
    results = {} if results == None else results
    for param in param_names:
        # Pattern explanation:
        # ^\s*param\s*(\(.*\))?\s*:\s*(.*)$
        # - param name (escaped)
        # - optional whitespace and optional parentheses content
        # - colon :
        # - capture the rest of the line as value
        pattern = re.compile(
            rf"^{re.escape(param)}\s*(\(.*\))?\s*:\s*(.*)$",
            re.IGNORECASE | re.MULTILINE
        )
        match = pattern.search(metadata)
        results[param] = float(match.group(2).strip() if match else None)
    return results



def read_metadata(metadata_path):
    """
    Read the contents of a metadata file from the given path.

    Args:
        metadata_path (str): Path to the metadata file to be read.

    Returns:
        str: Contents of the metadata file as a string.
    """
    # Open the file in read mode with UTF-8 encoding to handle text properly
    with open(metadata_path, "r", encoding="utf-8") as f:
        # Read the entire content of the file into a string variable
        metadata = f.read()
    
    # Return the read metadata content
    return metadata



def read_image(image_path):
    """
    Read an image using skimage.io.imread, supporting multiple file extensions.

    Supported file types include (but are not limited to):
        - .jpg, .jpeg  : JPEG format (lossy compression)
        - .png         : Portable Network Graphics (lossless compression)
        - .tif, .tiff  : Tagged Image File Format (commonly used in scientific imaging)
        - .bmp         : Bitmap image file
        - .gif         : Graphics Interchange Format (typically animated)
        - .webp        : Web Picture format (efficient modern image format)
        - .hdr, .exr   : High dynamic range formats (for scientific/graphics data)
    
    Args:
        image_path (str): Path to the image file.

    Returns:
        np.ndarray: Loaded image as a NumPy array.
    
    Raises:
        FileNotFoundError: If the specified image path does not exist.
        ValueError: If the image extension is unsupported or image fails to load.
    """
    if not os.path.exists(image_path):
        raise FileNotFoundError(f"The file does not exist: {image_path}")
    
    try:
        image = io.imread(image_path)
        return image
    except Exception as e:
        raise ValueError(f"Failed to load image: {image_path}. Error: {e}")



def zoom_image_around_center(image, y_zoom=0, x_zoom=0, cmap="gray", title=None):
    """
    Crops and displays a zoomed region around the center of a 2D image.
    If y_zoom or x_zoom is 0, displays the full image.

    Args:
        image (ndarray): Input 2D image.
        y_zoom (int): Half the height of the zoomed-in region. If 0, shows full image.
        x_zoom (int): Half the width of the zoomed-in region. If 0, shows full image.
        cmap (str): Matplotlib colormap to use for visualization.
        title (str or None): Title of the plot. If None, no title is shown.
    """
    H, W = image.shape[:2]

    if y_zoom > 0 and x_zoom > 0:
        h_center = H // 2
        w_center = W // 2

        ystart = max(0, h_center - y_zoom)
        yend   = min(H, h_center + y_zoom)
        xstart = max(0, w_center - x_zoom)
        xend   = min(W, w_center + x_zoom)

        image_to_show = image[ystart:yend, xstart:xend]

        if image_to_show.size == 0:
            print("Warning: Empty crop. Showing full image instead.")
            image_to_show = image
    else:
        image_to_show = image

    # Plotting
    plt.figure(figsize=(6, 6))
    plt.imshow(image_to_show, cmap=cmap)
    if title:
        plt.title(title)
    plt.axis('off')
    plt.tight_layout()
    plt.show()

def normalize_image_minmax(image, norm_type=[0, 255]):
    """
    Normalize image to a given range, e.g., [0, 255] or [0, 1].
    
    Parameters:
        image (np.ndarray): Input image (grayscale or array).
        norm_type (list): Normalization range, e.g., [0, 255] or [0, 1].
    
    Returns:
        np.ndarray: Normalized image.
    """
    min_val = image.min()
    max_val = image.max()

    if max_val == min_val:
        return np.zeros_like(image, dtype=np.uint8 if norm_type[1] == 255 else np.float32)

    image = (image - min_val) / (max_val - min_val)
    image = image * (norm_type[1] - norm_type[0]) + norm_type[0]

    if norm_type[1] == 255:
        return image.astype(np.uint8)
    else:
        return image.astype(np.float32)

def draw_circle_and_square(image, x, y, r):
    """Draw a shifted circle and inscribed square on a BGR image."""

    # Draw circle and center
    cv2.circle(image, (x, y), r, (0, 255, 0), 5)
    cv2.circle(image, (x, y), 5, (0, 0, 255), -1)

    # Draw inscribed square
    offset = int(r / np.sqrt(2))
    corners = [
        (x - offset, y - offset), # top-left
        (x + offset, y - offset), # top-right
        (x + offset, y + offset), # bottom-left
        (x - offset, y + offset)  # bottom-right
    ]
    for i in range(4):
        cv2.line(image, corners[i], corners[(i + 1) % 4], (255, 0, 0), 4)

    return image, corners

#%%
if __name__ == "__main__":
    args = parse_args()
    
    # output_cube_roi_path = r"H:\Ying_Project\code\cropped_volume_ROI2.tif"
    # output_cube_full_path = r"H:\Ying_Project\code\cropped_volume_Full2.tif"
    
    # slices_path_full = r"H:\Ying_Project\RA_Bent_CSIRO_10mm_10um_full_040325_stamina\recons"
    # slices_path_roi = r"H:\Ying_Project\RA_Bent_CSIRO_10mm_2.4um_roi_050325_C\recon"
    
    # metadata_path_full = r"H:\Ying_Project\RA_Bent_CSIRO_10mm_10um_full_040325_stamina\scan settings.txt"
    # metadata_path_roi = r"H:\Ying_Project\RA_Bent_CSIRO_10mm_2.4um_roi_050325_C\scan settings.txt"
    metadata_param_to_extract = ["Voxel size", ]
    
    # read metadata
    metadata_full = read_metadata(metadata_path=args.metadata_path_full) # --> type str
    metadata_roi  = read_metadata(metadata_path=args.metadata_path_roi)
    
    # extract the voxcel size from metadata
    metadata_param_values_dict_full = get_param_values(metadata=metadata_full, param_names=metadata_param_to_extract) # --> type dict
    metadata_param_values_dict_roi  = get_param_values(metadata=metadata_roi, param_names=metadata_param_to_extract)
    
    # get sorted list of slices
    slices_extension = ".tif"
    slices_path_list_full, slices_num_list_full = get_sorted_list_slices_paths(folder_path=args.slices_path_full, extension=slices_extension)
    slices_path_list_roi, slices_num_list_roi   = get_sorted_list_slices_paths(folder_path=args.slices_path_roi, extension=slices_extension)
    
    # find the ceter slice along the z dim
    d_idx_center_slice_full = len(slices_path_list_full)//2
    d_idx_center_slice_roi  = len(slices_path_list_roi)//2
    
    # read the center slice along the z dim
    d_center_slice_full = read_image(image_path=slices_path_list_full[d_idx_center_slice_full])
    d_center_slice_roi  = read_image(image_path=slices_path_list_roi[d_idx_center_slice_roi])
    
    # find the center slice along h dim
    h_idx_center_slice_full = d_center_slice_full.shape[-2]//2
    h_idx_center_slice_roi = d_center_slice_roi.shape[-2]//2
    
    # find the center slice along w dim
    w_idx_center_slice_full = d_center_slice_full.shape[-1]//2
    w_idx_center_slice_roi = d_center_slice_roi.shape[-1]//2
    
    
    d_center_slice_roi_uint8 = normalize_image_minmax(d_center_slice_roi, norm_type=[0, 255])
    _, thresh = cv2.threshold(d_center_slice_roi_uint8, 100, 255, cv2.THRESH_BINARY)
    contours, _ = cv2.findContours(thresh, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    largest_contour = max(contours, key=cv2.contourArea)
    (h_idx_center_circle_roi, w_idx_center_circle_roi), r_circle_roi = cv2.minEnclosingCircle(largest_contour)

    h_idx_center_circle_roi = int(round(h_idx_center_circle_roi))
    w_idx_center_circle_roi = int(round(w_idx_center_circle_roi))
    r_circle_roi = int(round(r_circle_roi)) - args.circle_roi_radius_margin
    # Keep subtracting until it's even
    while r_circle_roi % 2 != 0:
        r_circle_roi -= 1
        
    # d_center_slice_roi_uint8 = cv2.cvtColor(d_center_slice_roi_uint8, cv2.COLOR_GRAY2BGR) # convert to colored image
    _, corners = draw_circle_and_square(d_center_slice_roi_uint8, 
                                        h_idx_center_circle_roi, 
                                        w_idx_center_circle_roi, 
                                        r_circle_roi)
    
    # zoom_image_around_center(image=d_center_slice_roi_uint8, y_zoom=0, x_zoom=0, cmap="gray", title=None)
    
    h_square = corners[1][0] - corners[0][0] # x2-x1
    w_square = corners[3][1] - corners[0][1] # y2-y1
    h_idx_center_circle_roi = corners[0][0] + h_square // 2 # x1+h_square
    w_idx_center_circle_roi = corners[0][1] + w_square // 2 # y1+w_square
    

    left = h_idx_center_circle_roi - corners[0][0]
    right = corners[1][0] - h_idx_center_circle_roi
    
    back = w_idx_center_circle_roi - corners[3][0]
    front = corners[2][1] - w_idx_center_circle_roi
    
    inscribed_cube_roi_voxels = {"h": {"left_to_center": left, #half_h, 
                                       "right_to_center": right, #half_h
                                       },
                                 "w": {"back_to_center": back, #half_w, 
                                       "front_to_center": front, #half_w
                                       },
                                 "d": {"top_to_center": d_idx_center_slice_roi,
                                       "bottom_to_center": (len(slices_path_list_roi) - 1) - d_idx_center_slice_roi},
                                 }
    
    voxels_conversion_roi_to_full = metadata_param_values_dict_roi["Voxel size"] / metadata_param_values_dict_full["Voxel size"]
    inscribed_cube_full_voxels = {axis: {key: int(round(value * voxels_conversion_roi_to_full)) for key, value in side_dict.items()} for axis, side_dict in inscribed_cube_roi_voxels.items()}
    
    # print(voxels_conversion_roi_to_full)
    # print(inscribed_cube_roi_voxels)
    # print(inscribed_cube_full_voxels)
    
    #%% crop inscribed cube of ROI
    
    # Calculate the final output shape
    crop_h = inscribed_cube_roi_voxels["h"]["left_to_center"] + inscribed_cube_roi_voxels["h"]["right_to_center"]
    crop_w = inscribed_cube_roi_voxels["w"]["back_to_center"] + inscribed_cube_roi_voxels["w"]["front_to_center"]
    crop_d = inscribed_cube_roi_voxels["d"]["top_to_center"] + inscribed_cube_roi_voxels["d"]["bottom_to_center"]
    
    h_start = h_idx_center_circle_roi - inscribed_cube_roi_voxels["h"]["left_to_center"]
    h_end   = h_idx_center_circle_roi + inscribed_cube_roi_voxels["h"]["right_to_center"]
    w_start = w_idx_center_circle_roi - inscribed_cube_roi_voxels["w"]["back_to_center"]
    w_end   = w_idx_center_circle_roi + inscribed_cube_roi_voxels["w"]["front_to_center"]
    
    # extract the min and max values from all slices 
    global_min, global_max = float("inf"), float("-inf")
    num_slices_roi = crop_d
    for i, slice_path_full in enumerate(tqdm(slices_path_list_roi[:crop_d], desc="ROI Pass 1: Finding global min/max")):
        slice_path_roi = slices_path_list_roi[i]
        
        d_slice_roi = read_image(slice_path_roi).astype(np.float32)
        d_slice_roi_cropped = d_slice_roi[h_start:h_end, w_start:w_end]
        
        global_min = min(global_min, d_slice_roi_cropped.min())
        global_max = max(global_max, d_slice_roi_cropped.max())
    
    d_slice_roi_cropped_array = np.zeros((crop_d, crop_h, crop_w), dtype=np.float32)
    for i, slice_path_full in enumerate(tqdm(slices_path_list_roi[:crop_d], desc="ROI Pass 2: Cropping ROI Volume")):
        slice_path_roi = slices_path_list_roi[i]
        
        d_slice_roi = read_image(slice_path_roi).astype(np.float32)
        d_slice_roi_cropped = d_slice_roi[h_start:h_end, w_start:w_end]
        
        d_slice_roi_cropped = ((d_slice_roi_cropped - global_min) / (global_max - global_min)) * 255
        d_slice_roi_cropped_array[i] = d_slice_roi_cropped
    
    os.makedirs(args.output_cube_roi_dir, exist_ok=True)
    
    output_cube_roi_path = os.path.join(args.output_cube_roi_dir, "cropped_volume_ROI.h5")
    with h5py.File(output_cube_roi_path, "w") as f:
        f.create_dataset("data", data=d_slice_roi_cropped_array.astype(np.uint8),  compression="gzip")
    
    output_cube_roi_path = os.path.join(args.output_cube_roi_dir, "cropped_volume_ROI.tif")
    io.imsave(output_cube_roi_path, d_slice_roi_cropped_array.astype(np.uint8), plugin='tifffile', imagej=True, check_contrast=False)
    
    del d_slice_roi_cropped_array
    
    
    #%% crop inscribed cube of Full scan
    
    # Calculate the final output shape
    crop_h = inscribed_cube_full_voxels["h"]["left_to_center"] + inscribed_cube_full_voxels["h"]["right_to_center"]
    crop_w = inscribed_cube_full_voxels["w"]["back_to_center"] + inscribed_cube_full_voxels["w"]["front_to_center"]
    crop_d = inscribed_cube_full_voxels["d"]["top_to_center"] + inscribed_cube_full_voxels["d"]["bottom_to_center"]
    
    # print(w_idx_center_circle_roi * voxels_conversion_roi_to_full)
    
    
    h_center = h_idx_center_slice_full#int(round(h_idx_center_circle_roi * voxels_conversion_roi_to_full))
    w_center = w_idx_center_slice_full#int(round(w_idx_center_circle_roi * voxels_conversion_roi_to_full))
    
    # print(h_center)
    # print(h_idx_center_slice_full)
    
    
    h_start = h_center - inscribed_cube_full_voxels["h"]["left_to_center"]
    h_end   = h_center + inscribed_cube_full_voxels["h"]["right_to_center"]
    w_start = w_center - inscribed_cube_full_voxels["w"]["back_to_center"]
    w_end   = w_center + inscribed_cube_full_voxels["w"]["front_to_center"]
    
    # extract the min and max values from all slices 
    global_min, global_max = float("inf"), float("-inf")
    
    for i, slice_path_full in enumerate(tqdm(slices_path_list_full[d_idx_center_slice_full - inscribed_cube_full_voxels["d"]["top_to_center"] : d_idx_center_slice_full + inscribed_cube_full_voxels["d"]["bottom_to_center"]], desc="Full Pass 1: Finding global min/max")):
        
        d_slice_full = read_image(slice_path_full).astype(np.float32)
        d_slice_full_cropped = d_slice_full[h_start:h_end, w_start:w_end]
        
        global_min = min(global_min, d_slice_full_cropped.min())
        global_max = max(global_max, d_slice_full_cropped.max())
    
    
    d_slice_full_cropped_array = np.zeros((crop_d, crop_h, crop_w), dtype=np.float32)
    for i, slice_path_full in enumerate(tqdm(slices_path_list_full[d_idx_center_slice_full - inscribed_cube_full_voxels["d"]["top_to_center"] : d_idx_center_slice_full + inscribed_cube_full_voxels["d"]["bottom_to_center"]], desc="Full Pass 2: Cropping Full Volume")):
        
        d_slice_full = read_image(slice_path_full).astype(np.float32)
        d_slice_full_cropped = d_slice_full[h_start:h_end, w_start:w_end]
        
        d_slice_full_cropped = ((d_slice_full_cropped - global_min) / (global_max - global_min)) * 255
        d_slice_full_cropped_array[i] = d_slice_full_cropped
    
    os.makedirs(args.output_cube_full_dir, exist_ok=True)
    
    output_cube_full_path = os.path.join(args.output_cube_full_dir, "cropped_volume_FULL.h5")
    with h5py.File(output_cube_full_path, "w") as f:
        f.create_dataset("data", data=d_slice_full_cropped_array.astype(np.uint8),  compression="gzip")
    
    output_cube_full_path = os.path.join(args.output_cube_full_dir, "cropped_volume_FULL.tif")
    io.imsave(output_cube_full_path, d_slice_full_cropped_array.astype(np.uint8), plugin='tifffile', imagej=True, check_contrast=False)
    
    del d_slice_full_cropped_array
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    
    