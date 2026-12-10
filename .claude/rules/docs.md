---
paths:
  - ".agents/**"
  - "AGENTS.md"
  - "CLAUDE.md"
---

# Luật tài liệu agent (`.agents/`)

## Mỗi file tối đa ~8 KB — vượt thì tách theo domain con

- Trước khi thêm nội dung, kiểm kích thước (`wc -c`). Sẽ vượt 8 KB (8192 byte) → tách TRƯỚC, rồi mới thêm.
- Tách theo nhóm chủ đề, không cắt giữa một bảng / một quy tắc (vd. `dashboard.md` + `dashboard-card-fees.md`); xoá phần đã chuyển khỏi file cũ.
- Thêm dòng vào bảng định tuyến trong `AGENTS.md`; sửa mọi liên kết chéo tới phần đã chuyển.
- Hook `format-on-edit` báo khi một file `.agents/` vượt; `/verify` cũng kiểm.

## Code và tài liệu khác nhau → tin code, cảnh báo người dùng

- Làm theo hành vi của **code**, không sửa code cho khớp tài liệu.
- **Cảnh báo** ngay trong câu trả lời: `⚠️ Tài liệu lệch code: <file>.md ghi "…", còn code <đường-dẫn:dòng> làm "…".`
- Sau đó sửa tài liệu theo code trong cùng lượt / cùng commit và nói rõ đã sửa gì.
- Ngoại lệ: code có vẻ sai (trái luật `AGENTS.md` hoặc là lỗi rõ ràng) → KHÔNG sửa tài liệu theo code; cảnh báo và hỏi nên sửa code hay tài liệu.
- Người dùng chỉ hỏi (không yêu cầu sửa) → chỉ cảnh báo + đề xuất, không tự sửa file.
