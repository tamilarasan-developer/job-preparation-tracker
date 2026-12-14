#!/usr/bin/env bash
set -o errexit

# 1. Build React + Vite frontend bundle into frontend/dist/
cd frontend
npm ci
npm run build

# 2. Install Python dependencies, collect static files, migrate & seed DB
cd ../backend
pip install -r requirements.txt
python manage.py collectstatic --no-input
python manage.py migrate --no-input
python manage.py seed_data --with-demo-user

if [ -n "${DJANGO_SUPERUSER_USERNAME:-}" ] && [ -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]; then
  python manage.py createsuperuser --noinput || true
fi
