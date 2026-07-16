# DVERSE — Phase 1

Monorepo: **web** (Next.js) + **cms-admin** (React/Vite) + **backend** (Go/Gin), chạy bằng Docker Compose với PostgreSQL, Redis và MinIO.

## Kiến trúc

```
┌─────────────┐  ┌─────────────┐
│  cms-admin  │  │    web      │
│  (Vite)     │  │  (Next.js)  │
└──────┬──────┘  └──────┬──────┘
       │                │
       └────────┬───────┘
                ▼
         ┌─────────────┐
         │   Backend   │
         │   (Go/Gin)  │
         └──────┬──────┘
                │
    ┌───────────┼───────────┐
    ▼           ▼           ▼
 Postgres    Redis       MinIO
```

## Chạy dev (Docker — hot reload)

```bash
cp .env.example .env
docker compose -f docker-compose.dev.yml up -d --build
```

| Service | URL |
|---------|-----|
| Web | http://localhost:3000 |
| CMS Admin | http://localhost:5173 |
| Backend API | http://localhost:8080/api/v1/health |
| Swagger | http://localhost:8080/swagger/index.html |
| MinIO Console | http://localhost:9001 |

**CMS login:** `admin@dverse.local` / `admin123`

## Production deploy

Xem hướng dẫn đầy đủ: **[docs/deploy-production.md](./docs/deploy-production.md)**

```bash
cp .env.production.example .env
# Sửa secret, domain, mật khẩu trong .env
./deploy/deploy.sh .env
```

Stack production: **web + cms-admin + backend + postgres + redis + minio + nginx + certbot (TLS)**.

Test local không cần DNS:

```bash
cp .env.prod-local.example .env.prod-local
docker compose -f docker-compose.yml -f docker-compose.prod-local.yml \
  --env-file .env.prod-local up -d --build
```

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
