# DVERSE — High-Level Design (HLD)

---

## 1. Container (C4 — Level 2)

```mermaid
flowchart TB
    EndUser["👤 Người đọc"]
    CMSUser["👤 CMS User<br/>(Super Admin / Admin / CP Manager / CP Editor / Moderator)"]

    subgraph SYS["Hệ thống DVERSE"]
        Web["<b>Web</b><br/>Next.js 16, React 19<br/>14 route end-user"]
        CMS["<b>CMS Admin</b><br/>Vite 8 + React 19<br/>TanStack Router/Query/Table"]
        API["<b>Backend API</b><br/>Go 1.25 + Gin + GORM<br/>/api/v1/app/* · /api/v1/cms/*<br/>ScheduleWorker + ProfanityFilter"]
        DB[("<b>PostgreSQL 16</b><br/>~47 bảng · 18 migrations")]
        Cache[("<b>Redis 7</b><br/>CMS session + cache")]
        Storage[("<b>MinIO</b><br/>Ảnh chapter, thumbnail<br/>(S3-compatible)")]
    end

    subgraph EXT["Hệ thống ngoài"]
        Google["Google OAuth"]
        Facebook["Facebook OAuth"]
    end

    EndUser -->|HTTPS| Web
    CMSUser -->|HTTPS| CMS

    Web -->|"REST/JSON<br/>Bearer JWT App / Guest"| API
    CMS -->|"REST/JSON<br/>Bearer JWT CMS"| API

    API -->|SQL GORM| DB
    API -->|Session cache| Cache
    API -->|S3 API| Storage

    API -.->|OAuth 2.0| Google
    API -.->|OAuth 2.0| Facebook
```



Ảnh/file được serve qua `GET /api/v1/files/*` (backend proxy MinIO) — Web và CMS gọi endpoint này, không truy cập MinIO trực tiếp.

### Bảng mô tả container


| Container       | Trách nhiệm                                                                                                 | Công nghệ                                                             | Giao tiếp                                   |
| --------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------- |
| **Web**         | Home, chi tiết series, reader, tìm kiếm, xếp hạng, thư viện, tài khoản, FAQ/liên hệ/chính sách (CMS-driven) | Next.js 16, React 19, TanStack Query, Zustand, Axios                  | `NEXT_PUBLIC_API_URL` → `/api/v1/app/`*     |
| **CMS Admin**   | CP, series/chapter workflow, metadata, layout, moderation, dashboard analytics, RBAC                        | Vite 8, React 19, TanStack Router/Query/Table, Radix UI, i18next (VI) | `VITE_API_URL` → `/api/v1/cms/`*            |
| **Backend API** | Nghiệp vụ, auth, RBAC 36 permission, auto-publish scheduled chapters, profanity filter, proxy MinIO         | Go/Gin, GORM, JWT, bcrypt                                             | 2 client + Postgres + Redis + MinIO + OAuth |
| **PostgreSQL**  | Metadata nghiệp vụ, RBAC, audit, layout, moderation                                                         | PostgreSQL 16                                                         | Chỉ Backend truy cập trực tiếp              |
| **Redis**       | CMS session (`token_id` → user), invalidate khi đổi role                                                    | Redis 7                                                               | Chỉ Backend                                 |
| **MinIO**       | Object storage: ảnh trang chapter, thumbnail, upload CMS                                                    | MinIO S3-compatible                                                   | Backend proxy qua `/api/v1/files/`*         |


---



## 2. Deployment - Production (8 service)

Stack đầy đủ: **postgres, redis, minio, backend, frontend, web, nginx, certbot**.

```mermaid
flowchart TB
    User([Người dùng / CMS user])

    Nginx["nginx :443<br/>TLS · routing theo domain"]

    Web["web :3000<br/>Next.js end-user"]
    Frontend["frontend :80<br/>CMS Admin nginx"]
    Backend["backend :8080<br/>Go API"]

    Postgres[(postgres :5432)]
    Redis[(redis :6379)]
    Minio[(minio :9000)]

    User --> Nginx

    Nginx -->|dverse.vn| Web
    Nginx -->|cms.dverse.vn| Frontend
    Nginx -->|api.dverse.vn| Backend

    Frontend -->|proxy /api/*| Backend
    Web -->|REST /app/*| Backend

    Backend --> Postgres
    Backend --> Redis
    Backend --> Minio
```



**Routing Nginx**:


| Domain       | Target         | Ghi chú                                    |
| ------------ | -------------- | ------------------------------------------ |
| `DOMAIN_WEB` | `web:3000`     | Next.js end-user                           |
| `DOMAIN_CMS` | `frontend:80`  | CMS SPA; nginx CMS proxy `/api/` → backend |
| `DOMAIN_API` | `backend:8080` | REST API trực tiếp                         |




## 3. Infrastructure

```mermaid
flowchart TB
    User([Người dùng / CMS user])

    Nginx["nginx :443<br/>chỉ cổng public trên VPS"]

    Web["web :3000"]
    Frontend["frontend :80"]
    Backend["backend :8080"]

    Postgres[(postgres)]
    Redis[(redis)]
    Minio[(minio)]

    Disk1[(postgres_data)]
    Disk2[(redis_data)]
    Disk3[(minio_data)]

    User -->|HTTPS| Nginx

    Nginx --> Web
    Nginx --> Frontend
    Nginx --> Backend

    Frontend --> Backend
    Web --> Backend

    Backend --> Postgres
    Backend --> Redis
    Backend --> Minio

    Postgres --> Disk1
    Redis --> Disk2
    Minio --> Disk3
```



**Phân vùng mạng:** Nginx expose `:80/:443`. Postgres, Redis, MinIO, backend, web, frontend chỉ giao tiếp qua docker network `dverse`.

---



## 4. Non-Functional Requirements (NFR)



### 4.1 Security


| Hạng mục         | Hiện trạng                                              |
| ---------------- | ------------------------------------------------------- |
| Xác thực         | JWT CMS/App tách biệt, bcrypt                           |
| Phân quyền       | RBAC 36 permission, middleware đọc DB, Redis invalidate |
| Rate limiting    | **Không có**                                            |
| TLS/HTTPS        | ✅ Nginx + certbot Let's Encrypt                         |
| CORS             | Allowlist `CORS_ORIGINS`                                |
| Secrets          | `.env.production.example` có placeholder                |
| Network exposure | ✅ DB/Redis/MinIO/backend/web nội bộ                     |
| Audit trail      | `audit_logs`, `chapter_approval_logs`                   |
| Profanity        | `forbidden_words` + in-memory reload                    |
| Security headers | ✅ HSTS, X-Frame-Options tại nginx                       |




### 4.2 Logging

- **Hiện trạng MVP:** Gin default logger stdout, `audit_logs` trong Postgres.
- **Tương lai:** Structured JSON (zerolog/zap), Loki/Promtail hoặc dịch vụ ngoài, access log tại reverse proxy.



### 4.3 Monitoring

- **Hiện trạng MVP:** Chỉ sử dụng Docker healthcheck.
- **Tương lai:** Prometheus + Grafana + Uptime Kuma, exporters, `/metrics` endpoint.

---



## 5. Sizing hệ thống (MVP)



### 5.1 Giả định tải


| Thông số          | Giả định              |
| ----------------- | --------------------- |
| User đăng ký      | ~10.000               |
| DAU               | ~1.000–2.000          |
| Concurrent peak   | ~200–500              |
| Series / chapters | ~500 / ~25.000        |
| Ảnh MinIO         | ~500.000 ảnh · ~150GB |




### 5.2 Hạ tầng đề xuất (1 VPS)


| Thành phần     | Đề xuất                           |
| -------------- | --------------------------------- |
| VPS            | 4 vCPU / 8GB RAM / 100GB SSD NVMe |
| Volume MinIO   | ≥ 200GB, tách OS disk             |
| Backup offsite | ≥ 250GB                           |
| CDN            | Cloudflare trước ảnh/API          |




### 5.3 Ngưỡng scale-up


| Tín hiệu          | Hành động           |
| ----------------- | ------------------- |
| DAU > 5.000       | Managed Postgres    |
| Ảnh > 500GB       | S3 + CDN            |
| Backend CPU > 70% | Scale ngang backend |
| Redis RAM > 70%   | Managed Redis       |


---

