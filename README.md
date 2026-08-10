# Tech-branch

Monorepo: Next.js (React + TypeScript) frontend, Node.js (Express) backend, MongoDB database.

## Structure

- `frontend/` — Next.js (App Router) app
- `backend/` — Express API (Mongoose/MongoDB)
- `docker-compose.yml` — local MongoDB instance

## Prerequisites

- Node.js 20+ (already installed)
- Docker (already installed)

## Running locally

1. Start MongoDB:
   ```
   docker compose up -d
   ```
2. Start the backend (from `backend/`):
   ```
   npm install
   cp .env.example .env
   npm run dev
   ```
   On a fresh database, seed it with a sample device catalog:
   ```
   npm run seed
   ```
3. Start the frontend (from `frontend/`):
   ```
   npm install
   cp .env.example .env
   npm run dev
   ```

Backend runs on `http://localhost:8080`, frontend on `http://localhost:3000`.

Database credentials (local dev only, see `docker-compose.yml` and `backend/.env.example`): db `techbranch`, user `techbranch`, password `techbranch`.

## Deploying

- **Frontend**: Vercel, root directory `frontend` (zero-config Next.js detection). Set env var `NEXT_PUBLIC_API_URL` to the deployed backend's URL (e.g. `https://your-app.onrender.com`).
- **Backend**: Render, root directory `backend`, runtime Node (no Dockerfile needed — Render's native Node buildpack picks up `package.json`). Set env vars `MONGODB_URI` (from a MongoDB Atlas cluster or Render-hosted Mongo) and `PORT` is provided automatically by Render.
