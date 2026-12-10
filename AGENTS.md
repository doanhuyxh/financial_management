# Money Manager — Agent Hub

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

App quản lý tài chính cá nhân (tiếng Việt, VND): Next.js 16 + React 19 + MongoDB/Mongoose, frontend và API chung một app. Package manager: **bun**.

File này chỉ là bộ định tuyến. Tài liệu thật nằm trong `.claude/architecture/` (kỹ thuật chung) và `.claude/business/` (nghiệp vụ theo domain) — **đọc file tương ứng trước khi làm việc**.

| Khi bạn cần... | Đọc |
| --- | --- |
| Mục lục tài liệu kỹ thuật | [.claude/architecture/README.md](.claude/architecture/README.md) |
| Chạy, build, lint, env, script, deploy | [.claude/architecture/commands.md](.claude/architecture/commands.md) |
| Viết/sửa component, hook, đặt tên, cấu trúc feature | [.claude/architecture/conventions.md](.claude/architecture/conventions.md) |
| Màu, số tiền, định dạng tiền/ngày, nút, modal | [.claude/architecture/ui.md](.claude/architecture/ui.md) |
| Hiểu cây thư mục, mô hình render, ranh giới client/server | [.claude/architecture/structure.md](.claude/architecture/structure.md) |
| Luồng dữ liệu, response chuẩn, cache React Query, checklist CRUD | [.claude/architecture/data-flow.md](.claude/architecture/data-flow.md) |
| Thêm/sửa trang, URL, query param, menu, điều hướng mobile | [.claude/architecture/pages.md](.claude/architecture/pages.md) |
| Sửa model, schema, index | [.claude/architecture/database.md](.claude/architecture/database.md) |
| Query ghi số dư, viết migration | [.claude/architecture/database-writes.md](.claude/architecture/database-writes.md) |
| Nguyên tắc nghiệp vụ chung, nợ kỹ thuật | [.claude/business/README.md](.claude/business/README.md) |
| Sửa expense / income / transfer, cập nhật số dư | [.claude/business/balance-rules.md](.claude/business/balance-rules.md) |
| Đối soát số dư, ghi vết rollback lỗi, chống gửi trùng, kiểm tiền/ngày đầu vào | [.claude/business/balance-integrity.md](.claude/business/balance-integrity.md) |
| Khóa sổ theo ngày, lịch sử sửa/xóa giao dịch, trang Cài đặt | [.claude/business/ledger-lock-audit.md](.claude/business/ledger-lock-audit.md) |
| Sửa nguồn tiền (CRUD, điều chỉnh số dư, VietQR) | [.claude/business/sources-of-money.md](.claude/business/sources-of-money.md) |
| Sửa lịch sử giao dịch nguồn tiền, link chia sẻ public | [.claude/business/source-history.md](.claude/business/source-history.md) |
| Sửa phí thẻ, kỳ sao kê, lãi | [.claude/business/credit-card-fees.md](.claude/business/credit-card-fees.md) |
| Sửa đáo hạn thẻ (ghi/xóa lần đáo hạn, phí đáo hạn) | [.claude/business/card-rollover.md](.claude/business/card-rollover.md) |
| Sửa hành trình đáo hạn (`/rollover-journey`, mô phỏng) | [.claude/business/card-rollover-journey.md](.claude/business/card-rollover-journey.md) |
| Sửa chi dự kiến (chi trong tương lai, giữ chỗ mềm `reservedAmount`, số dư dự kiến, khoản thiếu tiền) | [.claude/business/planned-expenses.md](.claude/business/planned-expenses.md) |
| Sửa quét QR trả tiền (VietQR → chi tiêu → deeplink app ngân hàng) | [.claude/business/scan-pay.md](.claude/business/scan-pay.md) |
| Sửa danh mục | [.claude/business/categories.md](.claude/business/categories.md) |
| Sửa dashboard (chi tiêu, dòng tiền, biểu đồ, bố cục) | [.claude/business/dashboard.md](.claude/business/dashboard.md) |
| Sửa tài sản ròng, khối thẻ tín dụng, "Cần chú ý" trên dashboard | [.claude/business/dashboard-assets-cards.md](.claude/business/dashboard-assets-cards.md) |
| Sửa bảng phí thẻ trên dashboard | [.claude/business/dashboard-card-fees.md](.claude/business/dashboard-card-fees.md) |
| Sửa trang so sánh thẻ | [.claude/business/card-compare.md](.claude/business/card-compare.md) |
| Sửa so sánh lãi suất tiết kiệm, bộ lấy lãi suất từ trang ngân hàng | [.claude/business/deposit-rate-compare.md](.claude/business/deposit-rate-compare.md) |
| Sửa đăng nhập, JWT, proxy | [.claude/business/auth.md](.claude/business/auth.md) |
| Sửa gợi ý "thường dùng" trong form | [.claude/business/suggestions.md](.claude/business/suggestions.md) |
| Sửa báo cáo tháng ("Chốt tháng"), chia sẻ báo cáo có hạn | [.claude/business/monthly-report.md](.claude/business/monthly-report.md) |
| Sửa MCP server cho agent đọc dữ liệu, token cá nhân (`/api/mcp`) | [.claude/business/mcp.md](.claude/business/mcp.md) |
| Sửa tool MCP ghi dữ liệu (scope `write`, tạo chi tiêu/thu nhập) | [.claude/business/mcp-write.md](.claude/business/mcp-write.md) |

## Luật không được vi phạm

1. Mọi query lọc theo `userId` từ JWT; không lấy `userId` từ body. Ngoại lệ: API `/api/public/*` lấy `userId` từ ShareLink tìm theo token (xem `source-history.md`, báo cáo tháng: `monthly-report.md`); `POST /api/mcp` lấy `userId` từ Personal Access Token đã verify, đưa vào service qua `runWithAuth` (xem `mcp.md`). Lãi suất ngân hàng tự lấy (`depositRateSnapshots`) là dữ liệu công khai dùng chung, không có `userId` (xem `deposit-rate-compare.md`).
2. Không dùng Mongo transaction. Cập nhật số dư bằng `$inc` với điều kiện trong filter, có rollback thủ công — giữ nguyên thứ tự rollback khi sửa.
3. Business logic chỉ nằm trong `src/server/services/`; `route.ts` chỉ parse và gọi service.
4. 1 component = 1 folder `kebab-case` có `index.tsx`. Ưu tiên shadcn (`src/components/shadcn/ui`) + bộ component chung `src/components/common/` + lucide-react. **Không dùng antd** (đã gỡ, xem [.claude/architecture/conventions.md](.claude/architecture/conventions.md)).
5. Kiểm tra `src/libs/hooks/`, `src/libs/utils/` và `hooks/` của feature trước khi tạo hàm/hook mới.
6. Xong việc: `bun run lint` và `bun run build` không lỗi.
7. Sản phẩm thiết kế giao diện (mockup, prototype, banner, slide, design system, kế hoạch UI — kể cả khi dùng skill `design`, `ui-ux-pro-max`, `ui-styling`, `design-system`, `banner-design`, `brand`, `slides`) **chỉ lưu local trong `plan_all/`**: đặt tên `NN-ten-ngan.md` / `NN-ten-ngan-mockup.html`, thêm 1 dòng vào bảng trong `plan_all/README.md`. **Không đẩy lên đám mây**: không dùng Artifact, Claude Docs, Figma, Cloudinary, Notion, Google Drive… trừ khi user yêu cầu rõ trong tin nhắn. Asset ảnh do skill tạo cũng lưu trong `plan_all/` (thư mục con theo tên file kế hoạch), không upload.

## Giữ tài liệu đúng

- `.claude/architecture/` + `.claude/business/` là nguồn sự thật duy nhất cho agent. Không tạo tài liệu song song ở chỗ khác.
- Đổi business rule → cập nhật file tương ứng trong `.claude/business/`. Đổi schema → `.claude/architecture/database.md`. Thêm lệnh/script/env → `.claude/architecture/commands.md`. Đổi cấu trúc thư mục hoặc luồng dữ liệu → `.claude/architecture/structure.md` / `data-flow.md`.
- Mỗi file giữ ≤ ~8 KB, chỉ đọc file cần cho task. Vượt thì tách theo domain con, thêm dòng vào bảng trên và mục lục (`.claude/architecture/README.md` hoặc `.claude/business/README.md`).
- Nếu tài liệu khác code, tin code và sửa tài liệu trong cùng commit.
