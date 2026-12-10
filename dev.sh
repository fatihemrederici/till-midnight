#!/usr/bin/env bash
# Starts the game with one command: database, server and game. Ctrl + C stops them all.
set -e
# Move to the project folder, wherever the command is run from.
cd "$(dirname "$0")"

# If Docker is closed, open it and wait until it is ready.
if ! docker info >/dev/null 2>&1; then
  echo "Opening Docker Desktop..."
  open -a Docker
  until docker info >/dev/null 2>&1; do sleep 2; done
fi

# The database runs in the background.
docker compose up -d db

# On exit, stop everything we started.
trap 'kill 0' EXIT

# Java server.
(cd api && ./mvnw -q spring-boot:run) &

# The web game. Install packages first if they are missing.
(
  cd web
  if [ ! -d node_modules ]; then npm install; fi
  npm run dev
) &

# Open the browser once the server answers.
echo "Starting the server..."
until curl -s -o /dev/null http://localhost:8080/stories; do sleep 2; done
open http://localhost:5173
echo "The game is running: http://localhost:5173  (Ctrl + C to stop)"

# Wait while the server and the game run.
wait
