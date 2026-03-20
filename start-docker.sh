#!/bin/bash
set -e
echo "============================================"
echo "  SmartRetail PRO — Docker Startup"
echo "============================================"
command -v docker >/dev/null 2>&1 || { echo "ERROR: Docker not found"; exit 1; }

cd docker
docker-compose down
docker-compose up -d --build

echo ""
echo "Waiting for services to start..."
sleep 10

echo ""
echo "============================================"
echo "  SmartRetail PRO is running!"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:8080/api"
echo "  MySQL:    localhost:3306/smartretail_pro"
echo ""
echo "  Login: superadmin / SmartRetail@2024"
echo "============================================"
docker-compose logs -f
