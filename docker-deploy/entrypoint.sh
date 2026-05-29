#!/bin/bash
set -e

echo "⏳ Esperando a que PostgreSQL esté listo..."
sleep 5

echo "🌱 Ejecutando seed..."
python seed.py

echo "🚀 Iniciando servidor FastAPI..."
exec uvicorn app.main:app --host 0.0.0.0 --port 8000
