---
name: data-migration
description: Đổi schema Mongoose hoặc sửa dữ liệu cũ của Money Manager — chọn backfill lười khi GET hay script một lần trong scripts/ (dry-run mặc định, --apply để ghi).
argument-hint: "[mô tả thay đổi dữ liệu]"
---

Thay đổi: $ARGUMENTS

Dự án không có framework migration. Đọc mục "Migration" trong `.claude/architecture/database-writes.md` rồi chọn:

## a. Backfill lười khi GET

Dùng khi trường mới suy ra được từ dữ liệu sẵn có. Code đọc phải chịu được bản ghi cũ thiếu trường (vd. thiếu `currentDebt` coi là 0).

## b. Script một lần `scripts/<dong-tu>-<doi-tuong>.ts`

Dùng khi cần sửa dữ liệu mà UI chặn hoặc cần quyết định không suy ra tự động được. Theo mẫu `scripts/migrate-income-category-kind.ts`:

1. Comment đầu file: lý do + cách chạy.
2. Mặc định **dry-run** (chỉ in báo cáo); ghi DB khi có `--apply`; hỗ trợ `--user <id>` nếu hợp lý.
3. Dùng lại `dbConnect` và model trong `src/server/`; đóng kết nối khi xong.
4. Idempotent: chạy lại không hỏng dữ liệu. Chạm số dư → sau khi chạy, `bun scripts/reconcile-balances.ts` phải không còn lệch.
5. Thêm dòng vào bảng script trong `.claude/architecture/commands.md`.

## Luôn làm

- Cập nhật `.claude/architecture/database.md` (bảng schema), `src/libs/interfaces/`, file `.claude/business/` nếu đổi nghiệp vụ.
- Chỉ chạy dry-run. **Không tự chạy `--apply`** — đưa lệnh cho người dùng (lệnh có `--apply` bị đặt "ask" trong settings).
- `/verify`.
