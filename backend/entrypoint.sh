#!/bin/sh
set -e

echo "Waiting for database to be ready..."
if [ -n "$DATABASE_URL" ]; then
  DATABASE_URL_FOR_PG_IS_READY="${DATABASE_URL%%\?*}"
  until pg_isready -d "$DATABASE_URL_FOR_PG_IS_READY"; do
    sleep 2
  done
else
  until pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER"; do
    sleep 2
  done
fi
echo "Database is ready."

echo "Running migrations..."
./node_modules/.bin/prisma migrate deploy
echo "Migrations done."

if [ "$RUN_SEEDS" = "true" ]; then
  echo "Running seeds..."
  ./node_modules/.bin/ts-node seeds/run.ts
  echo "Seeds done."
else
  echo "Skipping seeds (set RUN_SEEDS=true to run them)."
fi

echo "Starting application..."
exec node dist/app.js
