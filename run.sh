#!/bin/bash

echo "🚀 Starting NetSecure Project..."

# Start MongoDB (if not already running)
sudo systemctl start mongod

echo "📊 MongoDB started"

# Start Backend in background
echo "🖥️ Starting Backend..."
cd backend
node server.js &

BACKEND_PID=$!

# Start Frontend in background
echo "🌐 Starting Frontend..."
cd ../frontend
npm start &

FRONTEND_PID=$!

echo ""
echo "✅ All services running"
echo "Frontend → http://localhost:3000"
echo "Backend  → http://localhost:5000"
echo ""
echo "Press CTRL+C to stop everything"

# Wait so script doesn’t exit
wait $BACKEND_PID $FRONTEND_PID
