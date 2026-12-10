# STAGE 1: BUILD REACT FRONTEND
FROM node:22-bookworm-slim AS frontend-builder

WORKDIR /app/frontend

COPY frontend/package*.json ./

RUN npm ci

COPY frontend/ ./

ARG VITE_CLERK_PUBLISHABLE_KEY
ENV VITE_CLERK_PUBLISHABLE_KEY=${VITE_CLERK_PUBLISHABLE_KEY}

RUN npm run build


# STAGE 2: PYTHON PRODUCTION BACKEND
FROM python:3.11-slim-bookworm

WORKDIR /app

ENV PYTHONUNBUFFERED=1
ENV PYTHONDONTWRITEBYTECODE=1
ENV OMP_THREAD_LIMIT=1

# INSTALL OCR ENGINE AND LANGUAGE SUPPORT
RUN apt-get update && apt-get install -y --no-install-recommends \
    tesseract-ocr \
    tesseract-ocr-eng \
    tesseract-ocr-hin \
    tesseract-ocr-mar \
    libglib2.0-0 \
    libgl1 \
    && rm -rf /var/lib/apt/lists/*

# INSTALL PYTHON DEPENDENCIES
COPY backend/requirements.txt ./backend/requirements.txt

RUN pip install --no-cache-dir -r backend/requirements.txt

# COPY BACKEND
COPY backend/ ./backend/

# COPY COMPILED FRONTEND
COPY --from=frontend-builder /app/frontend/dist ./frontend/dist

# RUN AS NON-ROOT USER
RUN useradd --create-home appuser \
    && chown -R appuser:appuser /app

USER appuser

WORKDIR /app/backend

EXPOSE 10000

# START PRODUCTION SERVER
CMD ["sh", "-c", "gunicorn --bind 0.0.0.0:${PORT:-10000} --workers 1 --threads 4 --timeout 600 app:app"]