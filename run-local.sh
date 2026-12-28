#!/bin/bash
# Starts the full site (admin, client login, invitations) on this computer: http://localhost:8080/admin
set -e
cd "$(dirname "$0")"
if [ ! -f .env ]; then
  (umask 077; sed -e "s/^ADMIN_EMAIL=.*/ADMIN_EMAIL=${ADMIN_EMAIL:-mohitss1112@gmail.com}/" -e "s/^ADMIN_PASSWORD=.*/ADMIN_PASSWORD=$(openssl rand -hex 9)/" .env.example > .env)
fi
[ -d .venv ] || python3 -m venv .venv
.venv/bin/pip install -q -r app/requirements.txt
set -a; . ./.env; set +a
exec .venv/bin/python -m uvicorn app.main:app --port 8080
