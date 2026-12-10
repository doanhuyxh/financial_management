# Commands — build, lint, chạy script, deploy

Package manager là **bun** (không dùng npm/yarn/pnpm, không commit `package-lock.json`).

## Hằng ngày

| Việc | Lệnh | Ghi chú |
| --- | --- | --- |
| Cài dependency | `bun i` | |
| Dev server | `bun dev` | <http://localhost:3000> |
| Build production | `bun run build` | Chạy cả type-check của Next |
| Lint | `bun run lint` | ESLint 9 flat config (`eslint.config.mjs`) |
| Test | `bun run test` | `bun test` + `mongodb-memory-server` (lần đầu tải binary mongod). Test ở `src/server/__tests__/`, setup trong `bunfig.toml` |
| Chạy production local | `bun run start` | Cần build trước |

Định nghĩa "xong" cho mọi thay đổi: `bun run lint`, `bun run test` và `bun run build` không lỗi, rồi tự kiểm tra trên UI (`bun dev`).

**Test:** chỉ phủ service ghi số dư (chi tiêu, thu nhập, chuyển tiền, đáo hạn, nguồn tiền, đối soát, idempotency). `setup.ts` thay `dbConnect` bằng Mongo in-memory và giả lập user (`testAuth`), nên test **không bao giờ** chạm `MONGODB_URI` trong `.env`. Mỗi kịch bản nên kết thúc bằng `expectLedgerMatches` (số lưu = sổ cái). Sửa thứ tự rollback thì thêm test cho nhánh đó.

## Biến môi trường (`.env`, không commit)

| Biến | Dùng cho |
| --- | --- |
| `MONGODB_URI` | Kết nối Mongo (bắt buộc, thiếu thì `connectDb.ts` throw) |
| `DATABASE_NAME` | Tên database |
| `JWT_SECRET` | Ký/verify JWT (HS256) |
| `NEXT_PUBLIC_API_BASE_URL` | Base URL API (ví dụ `.../api`), dùng trong `fetcherBackEnd` |
| `NEXT_PUBLIC_CLIENT_BASE_URL` | Base URL client |
| `NEXT_DIST_DIR` | Thư mục output của build (mặc định `.next`). Chỉ `next.config.ts` đọc trực tiếp (`distDir`); không script nào đặt |

Toàn bộ env được đọc tập trung qua `EnvsConfig` trong `src/libs/constants/configKey.ts` (ngoại lệ: `next.config.ts` đọc `NEXT_DIST_DIR`). Không đọc `process.env` rải rác. `EnvsConfig` còn khai `NODE_ENV` (`NEXT_PUBLIC_NODE_ENV`) và `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` nhưng **không chỗ nào dùng** (sót từ template); không cần đặt trong `.env`.

## Script một lần (`scripts/`)

Chạy bằng `bun scripts/<file>.ts` từ thư mục gốc (alias `@/` hoạt động). Quy ước viết script: xem [database.md](database-writes.md#migration).

| Script | Việc |
| --- | --- |
| `migrate-income-category-kind.ts` | Chuyển danh mục tên "Thu nhập" sang `kind = INCOME`. Mặc định chạy thử; thêm `--apply` để ghi DB |
| `backfill-opening-balance.ts` | Chạy một lần trước khi dùng đối soát: bổ sung "Số dư ban đầu" (OPENING) cho nguồn tạo trước khi có BalanceAdjustment, đánh dấu bản ghi số dư ban đầu cũ, đặt `ledgerCompleteAt`. Mặc định chạy thử; `--apply`, `--user <id>` |
| `reconcile-balances.ts` | So số dư/dư nợ đang lưu với sổ cái, in bù trừ lỗi chưa xử lý. `--apply` sửa số lưu về theo sổ (chỉ nguồn sửa được), `--all` gồm nguồn đã lưu trữ, `--user <id>`. Mã thoát 1 khi còn lệch |
| `backfill-category-icons.ts` | Gán emoji cho danh mục chưa có icon, đoán theo từ khóa trong tên (bỏ dấu). Chỉ đụng danh mục chưa lưu trữ và chưa có icon; không đổi màu. Mặc định chạy thử; `--apply` để ghi DB |
| `generate-startup-images.ts` | Vẽ ảnh khởi động iOS vào `public/startup/` từ `icon-512.png` theo danh sách máy ở `libs/constants/startupImages.ts` (cần `ffmpeg`; không đụng DB). Đổi icon, màu hoặc thêm máy thì chạy lại, tăng `STARTUP_VERSION` nếu ảnh cũ đổi nội dung, commit ảnh |

## Deploy

- Push lên `main` → GitHub Actions (`.github/workflows/deploy.yml`) SSH vào server và chạy `scripts/deploy.sh`.
- `deploy.sh` (ở `/home/rocky/financial_management`): `git pull --rebase` → `bun install --frozen-lockfile` → đổi `.next` → `.next-prev` (build sạch, tránh types của route đã xoá làm type check lỗi) → `bun run build` → `pm2 delete` + `pm2 start` → health check `GET /` (tối đa 60 giây). Build hoặc health check lỗi thì tự rollback về `.next-prev`. Trong lúc build, bản cũ đang chạy mất file `.next` nên web có thể lỗi tạm thời. Báo kết quả qua webhook Zalo.
- `bun install --frozen-lockfile`: đổi dependency thì phải commit cả `bun.lock`, không thì deploy fail (bản cũ vẫn chạy).
- PM2 (`ecosystem.config.js`): app `finance-management-web`, chế độ fork 1 instance, port **3004**, `TZ=Asia/Ho_Chi_Minh`, tự restart khi vượt 1G RAM, restart giãn dần khi crash liên tục.
- Production chỉ giữ `console.error`/`console.warn` (`removeConsole`) và không log từng request.
- Nhánh làm việc là `developer`; chỉ merge vào `main` khi muốn deploy. Mỗi lần deploy các chunk JS đổi nội dung bị tải lại trên điện thoại → gom thay đổi rồi deploy một lần (tiết kiệm 4G).
- **nginx (đứng trước PM2 :3004) phải bật nén JSON** — `next start` không nén response của route API. Trong block `server`/`location` đang `proxy_pass`:

  ```nginx
  gzip on;
  gzip_comp_level 5;
  gzip_min_length 512;
  gzip_proxied any;   # mặc định nginx KHÔNG nén response đi qua proxy
  gzip_vary on;
  gzip_types application/json text/plain text/css application/javascript image/svg+xml application/manifest+json;
  ```

  `nginx -t && systemctl reload nginx`. Kiểm: `curl -s -D - -o /dev/null -H "Accept-Encoding: gzip" -b "access_token=…" https://<domain>/api/expenses?page=1` phải có `Content-Encoding: gzip`.

## MCP (agent ngoài đọc dữ liệu)

- Dependency: `@modelcontextprotocol/sdk` (server + client cho test) và `zod` (schema input tool). Nghiệp vụ: [business/mcp.md](../business/mcp.md).
- `package.json` có `overrides.zod` ghim **một** bản zod cho cả project lẫn SDK. **Không gỡ:** SDK kéo zod 4 lồng riêng thì `tsc`/`next build` tràn bộ nhớ (TS2589) do so sánh kiểu zod v3/v4 chéo bản. Sau khi đổi dependency, kiểm tra `find node_modules -maxdepth 4 -path "*node_modules/zod/package.json"` chỉ ra đúng 1 dòng (bun không tự dọn thư mục lồng cũ; xóa tay rồi `bun install`).
- Kiểm tra tay: `bun dev` → Cài đặt tạo token → `bunx @modelcontextprotocol/inspector`, chọn Streamable HTTP, URL `http://localhost:3000/api/mcp`, header `X-API-Key: mm_pat_…`.
- Thêm vào agent (Claude Code, Codex, Copilot VS Code, Antigravity): UI Cài đặt copy sẵn snippet cho từng client; định dạng từng client ghi ở [business/mcp.md](../business/mcp.md#kết-nối).

## shadcn

CLI `shadcn` nằm trong devDependencies (chạy local, cần Node ≥ 22.12; bun không có `node`, dùng nvm: `export PATH="$HOME/.nvm/versions/node/v26.1.0/bin:$PATH"`).

1. Thêm component: `yes n | ./node_modules/.bin/shadcn add --yes <tên>` (`yes n` trả lời "không ghi đè" cho component đã có, nếu không CLI treo ở prompt).
2. CLI resolve sai alias utils: file mới có thể `import { cn } from "cn"` và tự thêm package `cn` → sửa thành `@/libs/shadcn/utils` và `bun remove cn`. Không dùng `next-themes` (theme đọc từ class `dark`, xem `sonner.tsx`).
3. Component sinh ra dùng `radix-ui` + class `tw-animate-css` là đúng; **không** nối sang Animate UI/`motion` (đã gỡ ở plan 20 để tiết kiệm dữ liệu).
