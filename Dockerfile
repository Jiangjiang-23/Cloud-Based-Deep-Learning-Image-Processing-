FROM node:20-alpine AS fe
WORKDIR /fe
COPY Project_v1.0/package*.json ./
RUN npm install
COPY Project_v1.0/ ./
RUN npm run build

FROM python:3.11-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PORT=5005

WORKDIR /app

COPY backend/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY backend/ .

COPY --from=fe /fe/dist /Project_v1.0/dist

EXPOSE 5005
CMD ["python", "app.py"]
