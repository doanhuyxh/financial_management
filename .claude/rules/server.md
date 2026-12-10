---
paths:
  - "src/server/**"
  - "src/app/api/**"
  - "src/proxy.ts"
  - "scripts/**"
---

# Luật phía server (API route, service, model, script)

Nguồn sự thật là `.agents/` — mở đúng file trước khi sửa: ranh giới + luồng dữ liệu `.agents/architecture.md`, schema + migration `.agents/database.md`,
nghiệp vụ `.agents/business/README.md` rồi CHỈ file domain liên quan (bảng định tuyến trong `AGENTS.md`).

## Kiểm nhanh trước khi viết

- `route.ts` chỉ parse → gọi `XxxService` → trả `responseServer`. Logic nghiệp vụ chỉ ở `src/server/services/`.
- `userId` lấy qua `getCurrentUser` (JWT / `runWithAuth` của MCP), không bao giờ từ body / query. Ngoại lệ `/api/public/*` theo ShareLink.
- Số dư: `$inc` có điều kiện trong filter + rollback thủ công qua `safeRollback`; **không** Mongo transaction; giữ nguyên thứ tự rollback
  (`.agents/business/balance-rules.md`, `balance-integrity.md`). Ghi giao dịch có kiểm khóa sổ (`ledgerLock`) và ghi vết (`transactionAudit`).
- Danh sách: `normalizePagination`, response chuẩn `{ status, message, data, statusCode }`. Thông báo lỗi tiếng Việt.
- Ngày giờ theo Asia/Ho_Chi_Minh; không đọc `process.env` rải rác — qua `EnvsConfig` (`src/libs/constants/configKey.ts`).
- Đổi schema → cập nhật `.agents/database.md` + `src/libs/interfaces/`; code đọc phải chịu được dữ liệu cũ thiếu trường.

## Test

- Service ghi số dư có test trong `src/server/__tests__/` (`bun run test`, Mongo in-memory — không chạm `MONGODB_URI`).
- Kịch bản kết thúc bằng `expectLedgerMatches`. Đổi nhánh rollback → thêm test cho nhánh đó.
- Không sửa / skip / xoá test để cho pass.
