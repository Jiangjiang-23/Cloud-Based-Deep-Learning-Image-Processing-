# 3D Micro-CT Deep Learning Platform

A full-stack platform for running **3D micro-CT** deep learning pipelines. Models are wrapped as CLI services and exposed via **Flask REST APIs**. A **React (MUI)** frontend lets users submit jobs, track progress, preview slices, and download results. **User information** is stored in **MongoDB** (metadata only), while **user-uploaded files** and outputs are stored on the **server filesystem**. The system is packaged with **Docker** and supports **GPU** execution.

---

## ✨ Key Features

* **Job submission UI**: Upload LR/HR volumes (e.g., TIFF stacks / HDF5), configure options, and launch jobs.
* **Two-stage pipeline**: Stage 1 (Super-Resolution) → Stage 2 (Correction).
* **Background execution**: Multiprocessing workers; progress endpoints for live updates.
* **Result preview & download**: Slice preview; ZIP download of outputs.
* **Auth & roles**: JWT-based authentication; optional admin endpoints.
* **Containerized deploy**: Docker support; reproducible builds; GPU runtime via NVIDIA.
* **Robust I/O**: Server-side validation, atomic JSON writes, resumable-friendly flow.
* **API-first**: Clean REST endpoints; easy automation via scripts/cURL/Python.

---

## 🏗️ Architecture

```
[React + MUI] → [Flask API] → [Workers (multiprocessing, PyTorch)]
                        │
              [MongoDB (metadata only)]
                        │
[Filesystem (UPLOAD_ROOT: user uploads, intermediates, outputs)]
```

* **Frontend**: React + MUI (dashboard, forms, progress, previews)
* **Backend**: Flask (Blueprints), JWT auth, Marshmallow validation
* **Workers**: PyTorch models (Stage1/Stage2) on CPU/GPU
* **Storage**:

  * **MongoDB**: User accounts, sessions, job metadata, and **file-path references** (no binary blobs).
  * **Filesystem**: All user uploads, intermediate artifacts, logs, and final outputs.

    * Default path if not overridden: `<project_root>/user_data/db`
    * Organized under: `<UPLOAD_ROOT>/<username>/<history_id>/`

---

## 🧰 Requirements

* **Python** ≥ 3.10
* **Node.js** ≥ 18 (for frontend)
* **MongoDB** ≥ 6.0
* **PyTorch** ≥ 2.0 (with CUDA if using GPU)
* **OS**: Linux/macOS (Ubuntu recommended for GPU servers)
* **Python packages** (see `requirements.txt` for full list):

> **GPU servers**: Install an NVIDIA driver + CUDA toolkit compatible with your PyTorch build.

---

## ⚙️ Configuration

Create a `.env` file in the backend root:

```dotenv
# --- Security ---
JWT_SECRET=replace-with-a-strong-random-string

# --- Database ---
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>/<db>?retryWrites=true&w=majority

# --- Storage ---
# Absolute path for user uploads, intermediates, and outputs.
# If not set, defaults to: <project_root>/user_data/db
UPLOAD_ROOT=/abs/path/for/uploads  # e.g., /srv/microct/uploads

# --- GPU (optional) ---
CUDA_VISIBLE_DEVICES=0,1
PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True
```

> Ensure `UPLOAD_ROOT` is writable by the backend process.
> If `UPLOAD_ROOT` is not specified, the backend uses `<project_root>/user_data/db`.

---

## 🚀 Quick Start

### 1) Clone

```bash
git clone https://github.com/yourname/microct-platform.git
cd microct-platform
```

### 2) Backend

```bash
cd backend
pip install -r requirements.txt
python app.py  # or: python3 app.py
```

### 3) Frontend

```bash
cd frontend
npm install
npm run build
```

> **Note:** Once the frontend is built, its static files are served by the backend. You only need to start the backend to access the full app—no separate frontend dev server is required.

### 4) Access

* **Backend (API + built frontend)**: `http://127.0.0.1:5000`
* **Frontend (development mode)**: `http://127.0.0.1:5173` (only if running `npm run dev`)

### 5) Example Workflow

1. **Login** with your account.
2. **Upload** your LR and HR datasets in the *Preprocess* page.
3. **Run Preprocessing** to crop and prepare datasets.
4. **Preview** the output of preprocessing slices.
5. **Start Stage1 Training** and monitor progress in real time.
6. **Start Stage1 inference** output  3D_SR_xz.h5 and 3D_SR_yz.h5 which are the input of Stage2
7. **Start Stage2 Training** after Stage1 inference completes.
8. **Start Stage2 inference** output 3D_Final.h5 file.
9. **Download** the final 3D reconstructed volume as ZIP.

---

## 📂 Suggested Project Structure

```
microct-platform/
├─ backend/
│  ├─ app/
│  │  ├─ routes/                 # auth, jobs, inference, admin
│  │  ├─ Stage_train/
│  │  │  ├─ Stage1_SuperResolution_SingleDim_1.py
│  │  │  └─ Stage2_Correction_TwoDim_v2_1.py
│  │  ├─ utils/                  # atomic JSON, path utils, etc.
│  │  └─ __init__.py
│  ├─ requirements.txt
│  ├─ app.py
│  └─ .env
├─ frontend/
│  ├─ src/
│  ├─ package.json
│  └─ vite.config.*
├─ docker-compose.yml
├─ user_data/
│  └─ db/
│   └─ <username>/
│        └─ <history_id>/
│          ├─ lr/                    # Raw LR input files
│          ├─ hr/                    # Raw HR input files
│          ├─ lr_preprocessed/       # Preprocessed LR volumes (.h5)
│          ├─ hr_preprocessed/       # Preprocessed HR volumes (.h5)
│          ├─ Train/
│          │   ├─ Stage1/
│          │   └─ Stage2/
│          ├─ Test/
│          │   ├─ Stage1/
│          │   └─ Stage2/
│          ├─ Inference/
│          │   ├─ Stage1/            # E.g., 3D_SR_yz.h5, 3D_SR_xz.h5
│          │   └─ Stage2/            # E.g., 3D_Final.h5, TIFF stacks
│          ├─ checkpoints/
│          │   ├─ stage1/            # E.g., 10.pt, 20.pt ...
│          │   └─ stage2/
│          ├─ metadata.json
│          └─ logs/                  # Optional: training/inference logs
└─ README.md
```

---



### Prerequisite
Make sure [Docker](https://docs.docker.com/get-docker/) is installed on your machine.

### Step 1 — Build the image
From the project root directory:
docker build -t myproject .

### Step 2 -run
docker run -d \
  --name myproject \
  -p 5005:5005 \
  --env-file backend/.env \
  -v $(pwd)/user_data:/user_data \
  myproject
### Step 3-Access the application
http://127.0.0.1:5005




---

### Download Results

```bash
curl -L -o outputs.zip   "http://localhost:5000/download-stage2-zip?history_id=history_123"   -H "Authorization: Bearer $JWT"
```

> Endpoint names may differ slightly; adjust to your actual routes.

---

## 🧪 Development & Testing

- **Code style**: Black/Flake8 (Python), ESLint/Prettier (JS)
- **Tests**: `pytest` (backend), `vitest`/`jest` (frontend)
- **Migrations**: Handle via custom scripts if schema changes
- **Pre-commit**: Recommended for consistency

This project ships with two helper scripts to run tests end‑to‑end:

- **Backend tests:** `.backend/tests/run_tests.sh`
- **Frontend tests:** `.Project_v1.0/tests/run_frontend_tests.sh`

```bash
# Backend tests
cd tests
bash ./run_tests.sh
# Frontend tests
cd tests
bash ./run_frontend_tests.sh
```

### Backend Test Coverage

Current backend tests (pytest) cover:

- **`test_auth_basic.py`**
  - User registration (`/api/register`) and login (`/api/login`).
  - Authentication error handling (invalid token, missing fields).
  - JWT-protected endpoint access checks.

- **`test_password_reset.py`**
  - Sending password reset code (`/api/send-reset-code`) for registered email.
  - Verifying reset code (`/api/verify-reset-code`) and updating password.

- **`test_upload_merge.py`**
  - Creating a new history (`/api/new-history`).
  - Uploading file chunks (`/api/upload-chunk`) and merging them (`/api/merge-chunks`).
  - Validating merged file integrity.

- **`test_preprocess.py`**
  - Running preprocessing (`/api/run_preprocess`) on uploaded files.
  - Polling preprocessing progress (`/api/preprocess-progress`).
  - Fetching preprocessed file previews (`/api/preprocess-preview`).

- **`test_h5_endpoints.py`**
  - Fetching HDF5 metadata (`/api/h5-meta`).
  - Retrieving specific HDF5 slices (`/api/h5-slice`) with correct dimensions.

- **`test_train_progress.py`**
  - Starting Stage 1 training (`/api/train-stage`).
  - Checking training progress (`/api/train-progress`) and verifying `total_epoch`.

---

### Frontend Test Coverage

Current frontend tests (Vitest + @testing-library/react) cover:

- **`Dashboard.test.jsx`**
  - Renders the dashboard UI and navigates via action buttons.
  - Fetches and stores the avatar when a token is present.
  - Opens the Profile page from the avatar.
  - Shows/hides the Logout button depending on authentication state.

- **`Preprocess.test.jsx`**
  - Initial render shows previews and control buttons.
  - Runs preprocessing (`POST /api/run_preprocess`) and refreshes previews/meta.
  - Navigates to "Train & Infer" with the correct `history_id`.
  - Handles missing token (no requests, hides Logout).

- **`TrainingStage2.test.jsx`**
  - Auto-starts Stage 2 training on mount, opens SSE stream, enables "NEXT" after completion.
  - STOP and CONTINUE buttons send correct requests and toggle state.
  - Fetches and displays preview images while training.
  - Avatar click navigates to profile; Logout visible only with token.

- **`Login.test.jsx`**
  - Renders login form and accepts username/password input.
  - Sends login request and stores JWT token on success.
  - Displays error message on failed login attempt.

- **`History.test.jsx`**
  - Fetches job history list from `/api/history`.
  - Displays available history entries with correct labels.
  - Navigates to preprocess or training pages when items are selected.

- **`InferParameter.test.jsx`**
  - Loads available histories and checkpoints on mount.
  - Auto-selects last history item if none is chosen.
  - Sends inference request with selected parameters.
  - Displays inference results or error messages.

---

## 🛠 Troubleshooting

- **`Bad Authorization header. Expected 'Authorization: Bearer <JWT>'`**  
  Ensure you send `Authorization: Bearer <token>` with each protected request.
- **Cannot create venv (Ubuntu/Debian)**  
  `sudo apt install python3.10-venv` then recreate venv.
- **CUDA OOM**  
  Lower batch size / crop windows; ensure `CUDA_VISIBLE_DEVICES` is set; enable `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True`.
- **No Stage2 output found**  
  Verify output dir path in logs and that Stage1 completed successfully.

---

## 🤝 Contributing

Issues and PRs are welcome. Please discuss large changes via an issue first.

1. Fork the repo & create your branch from `main`
2. Add tests for new features
3. Ensure lint & tests pass
4. Submit a pull request

---

## 🙏 Acknowledgements

- PyTorch, Flask, React, Material UI, MongoDB
- Research collaborators and contributors who shaped the pipeline