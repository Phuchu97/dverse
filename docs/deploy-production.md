# DVERSE — Production Deployment

Hướng dẫn triển khai production: **Web + CMS + Backend + PostgreSQL + Redis + MinIO + Nginx (TLS)**.

---

## Kiến trúc production

```
Internet :443
    │
    ▼
┌─────────────┐
│   Nginx     │  TLS Let's Encrypt (certbot) + routing theo domain
└──────┬──────┘
       ├── dverse.vn        → web:3000        (Next.js)
       ├── cms.dverse.vn    → frontend:80     (CMS nginx + /api proxy)
       └── api.dverse.vn    → backend:8080    (Go/Gin)

backend ──► postgres, redis, minio (docker network nội bộ, không expose)
```

| Service | Container | Public | Ghi chú |
|---|---|---|---|
| nginx | `dverse-nginx` | ✅ :80, :443 | Reverse proxy duy nhất mở ra Internet |
| certbot | `dverse-certbot` | ❌ | Tự renew SSL mỗi 12h |
| web | `dverse-web` | ❌ nội bộ | Next.js standalone |
| frontend | `dverse-frontend` | ❌ nội bộ | CMS Admin (nginx) |
| backend | `dverse-backend` | ❌ nội bộ | Go API |
| postgres | `dverse-postgres` | ❌ nội bộ | |
| redis | `dverse-redis` | ❌ nội bộ | |
| minio | `dverse-minio` | ❌ nội bộ | Ảnh qua `/api/v1/files/*` |

---

## Yêu cầu VPS

- Ubuntu 22.04+ (hoặc distro Linux có Docker Engine)
- Docker Engine ≥ 24 + Docker Compose v2
- **4 vCPU / 8GB RAM** (khuyến nghị MVP)
- DNS A record trỏ về IP VPS:
  - `dverse.vn` → VPS
  - `cms.dverse.vn` → VPS
  - `api.dverse.vn` → VPS
- Firewall: mở **22, 80, 443** (đóng 5433, 6379, 9000…)

---

## Triển khai production (VPS thật)

### 1. Chuẩn bị

```bash
git clone <repo-url> dverse && cd dverse
cp .env.production.example .env
```

### 2. Sửa `.env` — bắt buộc đổi các giá trị sau

| Biến | Mô tả |
|---|---|
| `POSTGRES_PASSWORD` | Mật khẩu DB mạnh |
| `JWT_SECRET` | Random ≥ 32 ký tự |
| `MINIO_ACCESS_KEY` / `MINIO_SECRET_KEY` | Không dùng `minioadmin` |
| `DOMAIN_WEB` / `DOMAIN_CMS` / `DOMAIN_API` | Domain thật |
| `CERT_NAME` | Tên cert Let's Encrypt (mặc định = `DOMAIN_WEB`) |
| `ACME_EMAIL` | Email nhận thông báo Let's Encrypt |
| `CORS_ORIGINS` | `https://dverse.vn,https://cms.dverse.vn` |
| `NEXT_PUBLIC_API_URL` | `https://api.dverse.vn/api/v1` |
| `NEXT_PUBLIC_SITE_URL` | `https://dverse.vn` |

### 3. Deploy stack

```bash
chmod +x deploy/deploy.sh deploy/init-ssl.sh
./deploy/deploy.sh .env
```

Lần đầu stack chạy **HTTP only** (chưa có cert). Sau khi DNS đã trỏ đúng IP:

### 4. Cấp SSL (Let's Encrypt)

```bash
./deploy/init-ssl.sh .env
```

Script sẽ: certbot webroot challenge → tạo cert → recreate nginx bật HTTPS + redirect HTTP→HTTPS.

### 5. Kiểm tra

```bash
docker compose --env-file .env --profile proxy ps
curl -s https://api.dverse.vn/api/v1/health
```

| URL | Kiểm tra |
|---|---|
| https://dverse.vn | Trang chủ Web |
| https://cms.dverse.vn | CMS login |
| https://api.dverse.vn/api/v1/health | `{"status":"ok"}` |

**CMS login mặc định (seed):** `admin@dverse.local` / `admin123` — đổi ngay sau lần đăng nhập đầu.

---

## Test production trên local (không cần DNS/TLS)

Dùng overlay `docker-compose.prod-local.yml` — expose port trực tiếp, **không chạy nginx/certbot**:

```bash
cp .env.prod-local.example .env.prod-local
docker compose -f docker-compose.yml -f docker-compose.prod-local.yml \
  --env-file .env.prod-local up -d --build
```

| Service | URL |
|---|---|
| Web | http://localhost:3000 |
| CMS | http://localhost:8082 |
| API | http://localhost:8081/api/v1/health |
| MinIO Console | http://localhost:9011 |

---

## Cập nhật / redeploy

```bash
git pull
docker compose --env-file .env --profile proxy up -d --build
```

Chỉ rebuild 1 service:

```bash
docker compose --env-file .env --profile proxy up -d --build web
docker compose --env-file .env --profile proxy up -d --build backend
docker compose --env-file .env --profile proxy up -d --build nginx
```

---

## Backup (khuyến nghị)

```bash
docker exec dverse-postgres pg_dump -U dverse dverse | gzip > backup-$(date +%F).sql.gz
```

Cron hằng ngày + đẩy offsite (S3/Backblaze).

---

## Troubleshooting

| Vấn đề | Cách xử lý |
|---|---|
| certbot fail | DNS chưa trỏ đúng IP, port 80 chưa mở |
| HTTPS không bật sau init-ssl | `docker compose --profile proxy up -d --force-recreate nginx` |
| CMS login CORS | `CORS_ORIGINS` phải có `https://cms.dverse.vn` |
| Web không gọi API | Rebuild web sau khi đổi `NEXT_PUBLIC_API_URL` |
| Backend crash `JWT_SECRET is required` | Set `JWT_SECRET` trong `.env` |
| SSL hết hạn | certbot container tự renew; recreate nginx nếu cần |

---

## Files liên quan

| File | Vai trò |
|---|---|
| `docker-compose.yml` | Stack production chính |
| `docker-compose.prod-local.yml` | Override test local |
| `deploy/nginx/` | Nginx reverse proxy (Dockerfile + templates) |
| `deploy/init-ssl.sh` | Cấp SSL lần đầu |
| `deploy/deploy.sh` | Script deploy nhanh |
| `.env.production.example` | Template biến môi trường |
