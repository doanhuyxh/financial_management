---
name: verify
description: Chạy toàn bộ kiểm tra bắt buộc (luật 6 AGENTS.md) của Money Manager rồi sửa lỗi cho tới khi pass. Dùng trước khi báo xong việc hoặc trước khi commit.
---

Chạy tuần tự từ gốc repo, dừng ở bước lỗi đầu tiên, sửa nguyên nhân gốc rồi chạy lại từ bước đó:

1. `bun run lint`
2. `bun run test` (bun test + Mongo in-memory, không chạm `MONGODB_URI`)
3. `bun run build` (gồm type-check của Next)
4. Tài liệu agent ≤ ~8 KB: `find .claude/architecture .claude/business -name '*.md' -size +8192c` — file nằm trong danh sách mà lượt này có sửa → tách theo `.claude/rules/docs.md`.
   File cũ đã vượt từ trước mà không đụng tới thì chỉ nhắc, không bắt tách.
5. Đổi giao diện → kiểm trên trình duyệt thật (desktop + mobile, không lỗi console). Không chạy được thì nói rõ là chưa kiểm UI.

Quy tắc:

- Không sửa / skip / xoá test để cho pass.
- Không thêm `eslint-disable` hay `@ts-ignore` trừ khi người dùng đồng ý.
- `bun run build` ghi vào `.next` — nếu `bun dev` / `next start` đang chạy, hỏi trước hoặc build ra thư mục riêng (`NEXT_DIST_DIR=.next-build bun run build`).

Kết thúc bằng bảng ngắn: bước — pass/fail — ghi chú.
