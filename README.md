# Tech-branch

Monorepo: React (Vite + TypeScript) frontend, Spring Boot (Java 21) backend, PostgreSQL database.

## Structure

- `frontend/` — React + TypeScript app (Vite)
- `backend/` — Spring Boot API (Maven, uses the bundled `mvnw` wrapper)
- `docker-compose.yml` — local PostgreSQL instance

## Prerequisites

- Node.js (already installed)
- Docker (already installed)
- JDK 21 — not currently installed on this machine. Install it (e.g. via [Adoptium Temurin](https://adoptium.net/)) before running the backend; the Maven wrapper (`mvnw`) will handle Maven itself.

## Running locally

1. Start Postgres:
   ```
   docker compose up -d
   ```
2. Start the backend (from `backend/`):
   ```
   ./mvnw spring-boot:run
   ```
3. Start the frontend (from `frontend/`):
   ```
   npm install
   npm run dev
   ```

Backend runs on `http://localhost:8080`, frontend on `http://localhost:5173`.

Database credentials (local dev only, see `docker-compose.yml` and `backend/src/main/resources/application.properties`): db `techbranch`, user `techbranch`, password `techbranch`.
