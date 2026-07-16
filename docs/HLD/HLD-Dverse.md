# DVERSE — High-Level Design (HLD)

---

## 1. Container (C4 — Level 2)

```mermaid
flowchart TB
    EndUser["👤 Người đọc (End user)"]
    CMSUser["👤 CMS User (Admin / CP Manager / CP)"]

    subgraph SYS["Hệ thống DVERSE"]
        Web["<b>Web</b><br/>Next.js 16 (App Router), React 19<br/>Trang đọc truyện end-user"]
        CMS["<b>CMS Admin</b><br/>Vite + React 19, TanStack Router<br/>SPA quản trị nội dung"]
        API["<b>Backend API</b><br/>Go 1.25 + Gin + GORM<br/>/api/v1/app/*, /api/v1/cms/*"]
        DB[("<b>PostgreSQL 16</b><br/>Dữ liệu nghiệp vụ: series,<br/>chapter, user, RBAC, audit log")]
        Cache[("<b>Redis 7</b><br/>CMS session + cache")]
        Storage[("<b>MinIO</b><br/>Ảnh chapter, thumbnail<br/>(S3-compatible)")]
    end

    subgraph EXT["Hệ thống ngoài"]
        Google["Google OAuth"]
        Facebook["Facebook OAuth"]
    end

    EndUser -->|HTTPS| Web
    CMSUser -->|HTTPS| CMS

    Web -->|"REST/JSON<br/>Bearer JWT (App) / Guest"| API
    CMS -->|"REST/JSON<br/>Bearer JWT (CMS)"| API

    API -->|"SQL (GORM)"| DB
    API -->|"Session, cache"| Cache
    API -->|"S3 API (upload/serve ảnh)"| Storage

    API -.->|OAuth 2.0| Google
    API -.->|OAuth 2.0| Facebook
```





### Bảng mô tả container


| Container       | Trách nhiệm                                                                                     | Công nghệ                                             | Giao tiếp                                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Web**         | Trang đọc truyện cho end-user (home, chi tiết series, reader, tìm kiếm, thư viện, tài khoản)    | Next.js 16, React 19, TanStack Query, Zustand         | Gọi `Backend API` qua HTTPS REST/JSON, JWT trong header `Authorization: Bearer`                             |
| **CMS Admin**   | Quản trị Content Provider, catalog series/chapter, workflow duyệt/xuất bản, quản lý user & role | Vite, React 19, TanStack Router/Query/Table, Radix UI | Gọi `Backend API` qua HTTPS REST/JSON, JWT riêng cho CMS                                                    |
| **Backend API** | Xử lý nghiệp vụ, xác thực, RBAC, ScheduleWorker (auto-publish), proxy file MinIO                | Go/Gin, GORM, JWT, bcrypt                             | Nhận REST/JSON từ 2 client; gọi Postgres (SQL), Redis (TCP), MinIO (S3 API), Google/Facebook (OAuth)        |
| **PostgreSQL**  | Lưu toàn bộ dữ liệu nghiệp vụ (series, chapter, user, RBAC, audit log...)                       | PostgreSQL 16                                         | Kết nối nội bộ qua GORM/pgx, chỉ Backend truy cập trực tiếp                                                 |
| **Redis**       | Session CMS (token_id → user), cache, hỗ trợ invalidate session khi đổi quyền                   | Redis 7                                               | Kết nối nội bộ, chỉ Backend truy cập                                                                        |
| **MinIO**       | Lưu trữ object: ảnh trang chapter, thumbnail, file upload                                       | MinIO (S3-compatible)                                 | Backend truy cập qua S3 API; ảnh được serve lại qua `/api/v1/files/`* (proxy), client không gọi thẳng MinIO |


---



## 2. Deployment Diagram

> Bản HTML trực quan: [deployment-design.html](./deployment-design.html)

**[Hiện trạng]** `docker-compose.yml` (production) mới có 5 service: `postgres`, `redis`, `minio`, `backend`, `frontend` (chỉ CMS Admin). Chưa có service `web` (Next.js) và chưa có reverse proxy/TLS ở tầng hạ tầng.

**[Đề xuất]** Sơ đồ deployment mục tiêu cho kịch bản **1 VPS chạy Docker Compose** (đã chốt, không dùng K8s ở giai đoạn này):

```mermaid
graph TB
    Internet(["Internet"])
    DNS["DNS<br/>dverse.vn → Web<br/>cms.dverse.vn → CMS Admin<br/>api.dverse.vn → Backend"]

    subgraph VPS["VPS đơn — Ubuntu + Docker Engine + Docker Compose"]
        subgraph Proxy["Reverse Proxy — Nginx/Caddy [Đề xuất bổ sung]"]
            RP["TLS termination (Let's Encrypt)<br/>Routing theo domain"]
        end

        subgraph Stack["Docker Compose stack"]
            FE["<b>frontend</b> (cms-admin)<br/>image: cms-admin/Dockerfile<br/>nginx :80 → proxy /api → backend"]
            WebC["<b>web</b> (Next.js) [Đề xuất bổ sung service]<br/>cần Dockerfile production<br/>node :3000"]
            BE1["<b>backend</b> #1<br/>Go binary :8080"]
            BE2["<b>backend</b> #2 [Đề xuất — HA]<br/>Go binary :8080"]
            PG[("postgres:16-alpine<br/>volume: postgres_data")]
            RD[("redis:7-alpine<br/>volume: redis_data")]
            MO[("minio<br/>:9000 api / :9001 console<br/>volume: minio_data")]
        end
    end

    Internet --> DNS --> RP
    RP -->|"dverse.vn"| WebC
    RP -->|"cms.dverse.vn"| FE
    RP -->|"api.dverse.vn"| BE1
    RP -.load balance.-> BE2
    FE -->|"nginx.conf: /api proxy_pass"| BE1
    WebC --> BE1
    BE1 --> PG
    BE1 --> RD
    BE1 --> MO
    BE2 --> PG
    BE2 --> RD
    BE2 --> MO
```





### Bảng chi tiết node/container


| Container            | Image/Build                       | Port nội bộ | Expose ra ngoài (hiện tại)                                         | Volume             | Restart policy   | Healthcheck                     |
| -------------------- | --------------------------------- | ----------- | ------------------------------------------------------------------ | ------------------ | ---------------- | ------------------------------- |
| postgres             | `postgres:16-alpine`              | 5432        | `${POSTGRES_PORT:-5433}:5432` **(cần xem lại — xem NFR Security)** | `postgres_data`    | `unless-stopped` | ✅ `pg_isready`                  |
| redis                | `redis:7-alpine`                  | 6379        | `${REDIS_PORT:-6379}:6379` **(cần xem lại)**                       | `redis_data`       | `unless-stopped` | ✅ `redis-cli ping`              |
| minio                | `minio/minio:latest`              | 9000/9001   | `${MINIO_API_PORT}/${MINIO_CONSOLE_PORT}` **(cần xem lại)**        | `minio_data`       | `unless-stopped` | ✅ `curl health/live`            |
| backend              | build `./backend`                 | 8080        | `${BACKEND_PORT:-8080}:8080`                                       | —                  | `unless-stopped` | ✅ `wget /health`                |
| frontend (cms-admin) | build `./cms-admin`               | 80          | `${FRONTEND_PORT:-80}:80`                                          | —                  | `unless-stopped` | ❌ **[Đề xuất bổ sung]**         |
| web                  | **chưa có Dockerfile production** | 3000        | —                                                                  | —                  | —                | ❌ **[Đề xuất bổ sung toàn bộ]** |
| reverse proxy        | —                                 | 80/443      | 80/443 (duy nhất mở ra Internet)                                   | cert Let's Encrypt | `unless-stopped` | **[Đề xuất bổ sung]**           |


---



## 3. Infrastructure Diagram

Mục tiêu: tách rõ vùng mạng public (được phép truy cập từ Internet) và vùng internal (chỉ giao tiếp nội bộ giữa các container qua docker network), giảm bề mặt tấn công.

```mermaid
graph TB
    subgraph INET["Internet"]
        Users["Người dùng / CMS user"]
    end

    subgraph VPSNODE["VPS — 1 node (vCPU/RAM/SSD riêng)"]
        subgraph DMZ["Public zone — firewall (ufw/security group): chỉ mở 22 (SSH), 80, 443"]
            RP["Reverse Proxy :80/:443<br/>TLS + security headers (HSTS, CSP...)"]
        end

        subgraph NET["Docker internal network (bridge) — không map port ra host [Đề xuất]"]
            FE["frontend :80"]
            WebC["web :3000"]
            BE["backend :8080"]
            PG["postgres :5432<br/>(bind 127.0.0.1, bỏ map ra 0.0.0.0)"]
            RD["redis :6379<br/>(bind 127.0.0.1)"]
            MO["minio :9000/:9001<br/>(bind 127.0.0.1, hoặc chỉ nội bộ)"]
        end

        subgraph DISK["Local storage (SSD/NVMe)"]
            V1[(postgres_data)]
            V2[(redis_data)]
            V3[(minio_data — cần volume riêng, tách khỏi OS disk)]
        end

        Backup["Backup job (cron) [Đề xuất]<br/>pg_dump hằng ngày + minio mirror<br/>→ đẩy sang lưu trữ ngoài VPS"]
    end

    subgraph OFFSITE["Lưu trữ ngoài [Đề xuất]"]
        S3Backup[("Object storage khác (S3/Backblaze)<br/>cho backup, tách khỏi VPS chính")]
    end

    Users -->|"HTTPS :443"| RP
    RP --> FE
    RP --> WebC
    RP --> BE
    FE --> BE
    WebC --> BE
    BE --> PG
    BE --> RD
    BE --> MO
    PG --> V1
    RD --> V2
    MO --> V3
    V1 -.-> Backup
    V3 -.-> Backup
    Backup -.-> S3Backup
```



**Điểm cần lưu ý (hiện trạng vs đề xuất):**


| Hạng mục            | Hiện trạng                                                                                       | Đề xuất                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Port DB/Redis/MinIO | Map thẳng ra host (`0.0.0.0:5433`, `0.0.0.0:6379`, `0.0.0.0:9000/9001`) qua `docker-compose.yml` | Bỏ port mapping hoặc bind `127.0.0.1:PORT:PORT`; chỉ backend truy cập qua docker network nội bộ |
| Firewall            | Không thấy cấu hình (`.github/workflows` cũng chưa có)                                           | Bật `ufw`/security group của nhà cung cấp VPS, chỉ mở 22/80/443                                 |
| TLS                 | Chưa có ở tầng hạ tầng                                                                           | Reverse proxy (Nginx/Caddy) + Let's Encrypt, redirect HTTP→HTTPS                                |
| Backup              | Chưa thấy job backup nào trong repo                                                              | Cron `pg_dump` hằng ngày + đồng bộ `minio_data` sang lưu trữ ngoài                              |
| Volume MinIO        | Cùng disk OS qua Docker named volume mặc định                                                    | Gắn thêm block storage riêng, dễ mở rộng dung lượng độc lập                                     |


---



## 4. Non-Functional Requirements (NFR)



### 4.1 Security


| Hạng mục         | Hiện trạng                                                                                            | Đề xuất                                                                                                                                |
| ---------------- | ----------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Xác thực         | JWT tách riêng CMS/App (`golang-jwt/jwt/v5`), mật khẩu hash bằng `bcrypt` (`golang.org/x/crypto`)     | Giữ nguyên; cân nhắc thêm 2FA cho CMS (field đã có trong model nhưng chưa có UI — ghi nhận trong `docs-proj.md`)                       |
| Phân quyền       | RBAC 26 permission, middleware đọc lại quyền từ DB mỗi request, invalidate session Redis khi đổi role | Giữ nguyên — thiết kế đã tốt cho việc enforce quyền real-time                                                                          |
| Rate limiting    | **Không có** — không tìm thấy middleware giới hạn request nào trong `backend/internal/middleware`     | Thêm rate limit cho endpoint auth (`/login`, `/register`, `/refresh`) để chống brute-force, dùng Redis-based limiter (đã có sẵn Redis) |
| TLS/HTTPS        | Không có ở tầng hạ tầng hiện tại (compose chỉ chạy HTTP thẳng)                                        | Bắt buộc thêm reverse proxy + Let's Encrypt trước khi go-live                                                                          |
| CORS             | Cấu hình qua `CORS_ORIGINS` env, allowlist                                                            | Đảm bảo giá trị production chỉ liệt kê domain thật, không để mặc định `http://localhost*`                                              |
| Secrets          | `.env.example` dùng giá trị mặc định yếu (`dverse-dev-secret...`, `minioadmin`)                       | Production phải đổi toàn bộ secret, quản lý qua secret manager hoặc file `.env` không commit, quyền đọc hạn chế trên VPS               |
| Network exposure | Postgres/Redis/MinIO map port ra host trực tiếp                                                       | Xem mục Infrastructure — bind localhost hoặc bỏ map port                                                                               |
| Audit trail      | Đã có `audit_logs`, `chapter_approval_logs` — tốt cho truy vết thao tác CMS                           | Giữ nguyên, có thể export định kỳ sang log tập trung                                                                                   |
| Input validation | Gin binding + `go-playground/validator` (transitively qua Gin)                                        | Giữ nguyên                                                                                                                             |
| Security headers | Chưa có                                                                                               | Thêm tại reverse proxy: HSTS, X-Frame-Options, X-Content-Type-Options, CSP cơ bản                                                      |




### 4.2 High Availability (HA)

- **[Hiện trạng]** Toàn bộ service chạy 1 instance duy nhất trên 1 VPS → single point of failure hoàn toàn (VPS down = toàn hệ thống down). Các service đã có `restart: unless-stopped` và healthcheck (trừ frontend/web) nên tự phục hồi được khi container crash.
- **[Đề xuất — vẫn trong khuôn khổ 1 VPS]**
  - Chạy **2 instance** `backend` cùng image, cùng kết nối 1 Postgres/Redis/MinIO, đứng sau reverse proxy load-balance (round-robin) — giảm downtime khi 1 instance restart/deploy.
  - Bổ sung healthcheck cho `frontend` và `web`.
  - Zero-downtime deploy: dùng chiến lược rolling restart (`docker compose up -d --no-deps --build backend` từng instance một khi có 2 replica).
  - Database/Redis/MinIO vẫn là single instance ở giai đoạn MVP — chấp nhận rủi ro, bù bằng backup + restore nhanh (RTO/RPO xem bảng dưới).
  - **Mục tiêu SLA nội bộ giai đoạn MVP:** uptime ~~99% (~~7h downtime/tháng chấp nhận được), **không** cam kết 99.9%+ cho đến khi tách DB sang managed service hoặc multi-node.
  - RPO (Recovery Point Objective) đề xuất: ≤ 24h (backup hằng ngày). RTO (Recovery Time Objective) đề xuất: ≤ 4h cho restore thủ công trên VPS mới.



### 4.3 Logging

- **[Hiện trạng]** Chỉ có `audit_logs` ở tầng nghiệp vụ (ai duyệt/sửa gì, trong Postgres). Backend dùng logger mặc định của Gin, in ra stdout, chưa structured, chưa có nơi tập trung/tìm kiếm.
- **[Đề xuất]**
  - Chuyển log ứng dụng sang dạng **structured JSON** (thêm `zerolog` hoặc `zap`), vẫn ghi ra stdout để tương thích Docker logging driver.
  - Cấu hình `daemon.json` giới hạn `max-size`/`max-file` cho log container, tránh đầy đĩa VPS.
  - Tập trung log: dùng **Loki + Promtail** (nhẹ, hợp 1 VPS, chạy chung compose) hoặc đơn giản hơn là gửi sang dịch vụ ngoài miễn phí/rẻ (Better Stack, Logtail) nếu không muốn tự vận hành thêm.
  - Access log tại reverse proxy tách riêng khỏi log ứng dụng — phục vụ phân tích traffic.
  - Log audit nghiệp vụ (`audit_logs`) giữ nguyên trong Postgres, có thể export định kỳ sang cùng hệ thống log tập trung để dễ tra cứu chéo với log kỹ thuật.



### 4.4 Monitoring

- **[Hiện trạng]** Chỉ có Docker healthcheck nội bộ (`postgres`, `redis`, `minio`, `backend`) — không có dashboard, không có alerting, không expose metrics.
- **[Đề xuất — mức tối thiểu phù hợp 1 VPS]**
  - Thêm **Prometheus** + **Grafana** (2 container nhẹ, chạy chung compose).
  - Exporter: `postgres_exporter`, `redis_exporter`, `node_exporter` (CPU/RAM/disk của VPS); backend expose thêm endpoint `/metrics` (Gin middleware Prometheus).
  - Dashboard tối thiểu: uptime `/health`, latency API, connection pool DB, dung lượng đĩa MinIO, RAM/CPU VPS.
  - Alerting: Grafana Alerting hoặc **Uptime Kuma** (self-host, rất nhẹ, dễ cấu hình) — cảnh báo khi `/health` fail, disk > 80%, container restart loop.
  - Kênh nhận cảnh báo: Telegram/Discord webhook hoặc email (chi phí ~0 cho MVP).

---



## 5. Sizing hệ thống

> ⚠️ **Giả định MVP** — dùng để có con số khởi điểm, cần đội dự án xác nhận/điều chỉnh lại khi có số liệu thật (traffic thật, kế hoạch marketing, tốc độ nạp nội dung...).



### 5.1 Giả định tải & dữ liệu


| Thông số                                      | Giả định                                              |
| --------------------------------------------- | ----------------------------------------------------- |
| User đăng ký                                  | ~10.000                                               |
| DAU (Daily Active Users)                      | ~1.000–2.000                                          |
| Concurrent peak (đang đọc/duyệt web cùng lúc) | ~200–300, đỉnh điểm ~500                              |
| Số series                                     | ~500                                                  |
| Chapter trung bình/series                     | ~50 → tổng ~25.000 chapter                            |
| Ảnh trung bình/chapter (manga)                | ~20 ảnh                                               |
| Tổng số ảnh                                   | ~500.000 ảnh                                          |
| Dung lượng trung bình/ảnh (đã nén)            | ~300KB                                                |
| Tổng dung lượng ảnh gốc (MinIO)               | **~150GB** (chưa gồm thumbnail, dự phòng tăng trưởng) |
| Lượt đọc chapter/ngày (peak)                  | ~5.000 lượt → ~100.000 request ảnh/ngày               |
| Dữ liệu Postgres (metadata)                   | Vài GB ở giai đoạn đầu (không lưu ảnh trong DB)       |




### 5.2 Sizing hạ tầng đề xuất (1 VPS)


| Thành phần   | Đề xuất                                                                                                                                                       |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| VPS chính    | **4 vCPU / 8GB RAM / 100GB SSD NVMe** — chạy toàn bộ stack (backend ×2, frontend, web, postgres, redis, minio, reverse proxy, monitoring)                     |
| Volume MinIO | Ổ/volume riêng tối thiểu **200GB**, tách khỏi OS disk để dễ mở rộng độc lập                                                                                   |
| Vùng backup  | Dung lượng ≥ 1.5× dữ liệu chính (~250–300GB), nên đặt ngoài VPS chính (object storage khác)                                                                   |
| Băng thông   | ~50–100GB/tháng nếu chưa có CDN; **đề xuất đặt CDN (Cloudflare free/tier thấp)** trước MinIO/backend để giảm băng thông gốc và tăng tốc tải ảnh cho người đọc |
| Cổng mạng    | Tối thiểu 1 Gbps tại nhà cung cấp VPS                                                                                                                         |




### 5.3 Ngưỡng cần scale-up (rời khỏi single-VPS)


| Tín hiệu                                      | Hành động                                                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| DAU > 5.000 hoặc concurrent ổn định > 1.000   | Tách Postgres sang managed service riêng (RDS/Neon/Supabase) để không tranh CPU/RAM với backend |
| Ảnh > 500GB hoặc băng thông ảnh là bottleneck | Chuyển lưu trữ ảnh sang S3 + CDN thay vì tự host MinIO trên cùng VPS                            |
| Backend CPU thường xuyên > 70%                | Scale ngang thêm instance `backend` (đã chuẩn bị load-balance ở mục HA)                         |
| Redis dùng > 70% RAM cấp phát                 | Tách Redis sang container/VPS riêng hoặc managed Redis                                          |


---



## Tổng hợp việc cần làm (đối chiếu với hiện trạng)


| #   | Việc cần làm                                                                                                       | Ưu tiên    |
| --- | ------------------------------------------------------------------------------------------------------------------ | ---------- |
| 1   | Thêm Dockerfile production cho `web` (hiện chỉ có `Dockerfile.dev`) và thêm service `web` vào `docker-compose.yml` | Cao        |
| 2   | Thêm reverse proxy (Nginx/Caddy) + TLS (Let's Encrypt) trước toàn bộ hệ thống                                      | Cao        |
| 3   | Bỏ/giới hạn port mapping public cho postgres/redis/minio, chỉ cho backend truy cập qua docker network nội bộ       | Cao        |
| 4   | Thêm rate limiting cho endpoint auth                                                                               | Cao        |
| 5   | Đổi toàn bộ secret mặc định trước khi go-live                                                                      | Cao        |
| 6   | Thiết lập backup định kỳ (pg_dump + minio) ra ngoài VPS                                                            | Cao        |
| 7   | Structured logging (zerolog/zap) + tập trung log (Loki hoặc dịch vụ ngoài)                                         | Trung bình |
| 8   | Prometheus + Grafana + Uptime Kuma cho monitoring/alerting                                                         | Trung bình |
| 9   | Chạy 2 instance backend + load balance để giảm downtime khi deploy                                                 | Trung bình |
| 10  | CDN trước MinIO/backend để giảm băng thông và tăng tốc ảnh                                                         | Trung bình |


