# DVERSE — Phase 1 CMS

Monorepo gồm **cms-admin** (React + Vite) và **backend** (Go/Gin), chạy bằng Docker Compose với PostgreSQL, Redis và MinIO.

## Kiến trúc

```
┌─────────────┐     ┌─────────────┐
│  cms-admin  │────▶│   Backend   │
│  (Vite)     │     │   (Go/Gin)  │
│  :5173      │     │   :8080     │
└─────────────┘     └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              ▼            ▼            ▼
        ┌──────────┐  ┌────────┐  ┌────────┐
        │ Postgres │  │ Redis  │  │ MinIO  │
        │ :5432    │  │ :6379  │  │ :9000  │
        └──────────┘  └────────┘  └────────┘
```

## Chạy dev (Docker — hot reload)

```bash
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d --build
```

| Service | URL |
|---------|-----|
| CMS Admin | http://localhost:5173 |
| Backend API | http://localhost:8080/api/v1/health |
| MinIO Console | http://localhost:9001 (minioadmin / minioadmin) |

**CMS login:** `admin@dverse.local` / `admin123`

## Chạy thủ công

```bash
# Infrastructure only
docker compose -f docker-compose.dev.yml up -d postgres redis minio

# Backend (from backend/)
DATABASE_URL=postgres://dverse:dverse@localhost:5433/dverse?sslmode=disable go run ./cmd/api

# Frontend (from cms-admin/)
pnpm install && pnpm dev
```

## CMS API (`/api/v1/cms/*`)

| Module | Endpoints |
|--------|-----------|
| Auth | `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| Dashboard | `GET /dashboard/stats`, `GET /dashboard/pending-chapters` |
| Content Providers | CRUD `/content-providers` |
| Taxonomy | `/genres`, `/tropes`, `/moods` |
| Series | `POST /series/list`, CRUD `/series/:id` |
| Chapters | Upload pages, reorder, submit/approve/reject/publish/schedule |
| App Users | `POST /app-users/list`, ban |
| CMS Users & Roles | `/users`, `/roles`, `/permissions` |
| Uploads | `POST /uploads` |

RBAC: JWT chứa permissions + CP scope. CP Editor/Manager chỉ thấy CP được gán.

## Database

Schema Phase 1: migrations trong `backend/migrations/`. DBML: `docs/schema.dbml`.

## Phase 1 scope

**In:** CMS Auth + RBAC, Content Provider, Series/Chapter CRUD + MinIO upload + publish workflow, end-user admin.

**Out:** Mobile app, monetization, push/banner, analytics nâng cao, reader engine.
