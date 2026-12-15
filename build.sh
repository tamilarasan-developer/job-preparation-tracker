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

# Only bootstrap an initial superuser if NO superuser exists yet,
# so password or admin changes made inside /admin/ are never overwritten on redeploy.
if [ -n "${DJANGO_SUPERUSER_USERNAME:-}" ] && [ -n "${DJANGO_SUPERUSER_PASSWORD:-}" ]; then
  python manage.py shell -c "
import os
from tracker.models import User
if User.objects.filter(is_superuser=True).exists():
    print('Superuser already exists; skipping bootstrap.')
else:
    u_name = os.environ['DJANGO_SUPERUSER_USERNAME']
    u_email = os.environ.get('DJANGO_SUPERUSER_EMAIL') or f'{u_name}@prep.local'
    u_pass = os.environ['DJANGO_SUPERUSER_PASSWORD']
    user, _ = User.objects.get_or_create(username=u_name, defaults={'email': u_email})
    user.is_staff = True
    user.is_superuser = True
    user.set_password(u_pass)
    user.save()
    print(f'Initial superuser created: {u_name}')
"
fi
