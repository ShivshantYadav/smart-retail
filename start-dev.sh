#!/bin/bash
set -e
echo "============================================"
echo "  SmartRetail PRO — Development Startup"
echo "============================================"

# Check dependencies
command -v java >/dev/null 2>&1 || { echo "ERROR: Java 17+ not found"; exit 1; }
command -v mvn  >/dev/null 2>&1 || { echo "ERROR: Maven not found"; exit 1; }
command -v node >/dev/null 2>&1 || { echo "ERROR: Node.js not found"; exit 1; }

echo ""
echo "1. Starting MySQL (assumes running on localhost:3306)"
echo "   Run schema:  mysql -u root -p < database/schema.sql"
echo ""

echo "2. Starting Backend (Spring Boot)..."
cd backend
mvn spring-boot:run &
BACKEND_PID=$!
cd ..

echo "   Backend PID: $BACKEND_PID"
echo "   Waiting 20s for backend to start..."
sleep 20

echo ""
echo "3. Starting Frontend (React)..."
cd frontend
npm install --silent
npm start &
FRONTEND_PID=$!
cd ..

echo ""
echo "============================================"
echo "  SmartRetail PRO is running!"
echo "  Frontend: http://localhost:3000"
echo "  Backend:  http://localhost:8080/api"
echo "  Login:    superadmin / SmartRetail@2024"
echo "============================================"
echo ""
echo "Press Ctrl+C to stop all services"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT
wait
