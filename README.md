# Tech-branch

Monorepo: Next.js (React + TypeScript) frontend, Java (Spring Boot) backend, PostgreSQL database.

## Structure

- `frontend/` — Next.js (App Router) app
- `backend-java/` — Spring Boot API (JPA/PostgreSQL)
- `docker-compose.yml` — local PostgreSQL instance

## Prerequisites

- Node.js 20+
- Java 21+ and Maven
- Docker (for local Postgres)

## Running locally

1. Start Postgres:
   ```
   docker compose up -d
   ```
2. Start the backend (from `backend-java/`):
   ```
   cp .env.example .env
   mvn spring-boot:run
   ```
   Flyway migrations run automatically on boot against the local database.
3. Start the frontend (from `frontend/`):
   ```
   npm install
   cp .env.example .env
   npm run dev
   ```

Backend runs on `http://localhost:8080`, frontend on `http://localhost:3000`.

Database credentials (local dev only, see `docker-compose.yml` and `backend-java/.env.example`): db `techbranch`, user `techbranch`, password `techbranch`.

## Deploying

Both apps are self-hosted on a single Hetzner VPS (`techbranchhub.co.uk`), not on Vercel/Render.

- **Frontend**: Next.js, run via a systemd service (`techbranch-frontend`) on port 3000, proxied by nginx. Deploy: `git pull && npm run build && systemctl restart techbranch-frontend` from `frontend/` on the server.
- **Backend**: Spring Boot, packaged with `backend-java/Dockerfile` and run as the `techbranch-backend-java` Docker container (`--network host`, env vars from `/opt/techbranch/backend-java.env` on the server). Deploy: `git pull && docker build -t techbranch-backend-java:latest ./backend-java`, then stop/remove/recreate the container from the new image.
- **Database**: Postgres runs as the `techbranch-postgres-java` Docker container on the same server, bound to `127.0.0.1` only.

A previous Node/Express/MongoDB backend (`backend/`) served production until the Postgres/Java cutover; it has since been fully decommissioned (stopped, final data backed up, removed from the repo).
