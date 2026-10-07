@echo off
echo Starting Glorious Academy...
start "Glorious Academy Backend" cmd /k "cd backend && npm install && npx prisma generate && npm run dev"
timeout /t 3 >nul
start "Glorious Academy Frontend" cmd /k "cd frontend && npm install && npm run dev"
echo Open http://localhost:5173
