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
└─ README.md
```

---


## 🐳 Docker Deployment (optional)

### docker-compose.yml (example)

```yaml
version: "3.9"
services:
  api:
    build: ./backend
    env_file: ./backend/.env
    ports: ["5000:5000"]
    volumes:
      - /srv/microct/uploads:/uploads
    depends_on: [mongo]
    deploy:
      resources:
        reservations:
          devices:
            - capabilities: ["gpu"]  # needs nvidia-container-runtime
  frontend:
    build: ./frontend
    ports:
      - "8080:80"
  mongo:
    image: mongo:7
    volumes:
      - mongo-data:/data/db
volumes:
  mongo-data:
```

Run:

```bash
docker compose up -d --build
```

> For GPU: install `nvidia-container-toolkit` and configure Docker runtime.

---

## 🔌 REST API (Examples)

### Auth

```bash
# Login (returns JWT)
curl -s -X POST http://localhost:5000/auth/login   -H "Content-Type: application/json"   -d '{"username":"alice","password":"secret"}'
```

### Submit Stage 1 Inference

```bash
JWT=... # paste token
curl -X POST "http://localhost:5000/inference/stage1?history_id=history_123"   -H "Authorization: Bearer $JWT"   -F "lr_volume=@/path/to/lr.h5"
```

### Check Progress

```bash
curl -s "http://localhost:5000/train-progress?history_id=history_123&stage=stage1"   -H "Authorization: Bearer $JWT"
```

**Response (example):**
```json
{
  "status": "running",
  "progress": 47,
  "current_epoch": 3,
  "current_iter": 120
}
```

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

```bash
# Backend tests
cd backend && pytest -q
```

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