---
paths:
  - "**/*.md"
---

# Luật viết Markdown (markdownlint)

File `.md` mới hoặc đoạn mới viết phải sạch cảnh báo markdownlint theo `.markdownlint.jsonc` ở gốc repo
(tắt MD013 độ dài dòng và MD033 HTML nội tuyến). Không tắt luật bằng comment `<!-- markdownlint-disable -->` — sửa nội dung.
Không reformat cả file cũ khi chỉ sửa một đoạn (trừ bảng: hook tự sửa). Bỏ qua `.claude/skills/` (skill bên thứ ba).

## Bảng (MD055, MD056, MD058, MD060 — kiểu "compact")

- Mỗi ô có đúng **một dấu cách** hai bên dấu `|`, kể cả dòng phân cách: `| --- | --- |`, không viết `|---|---|`.
- Dòng nào cũng mở và đóng bằng `|`; số cột mọi dòng bằng số cột dòng tiêu đề.
- Có một dòng trống trước và sau bảng. Cần ký tự `|` trong ô → viết `\|`.

```markdown
| Việc | Lệnh |
| --- | --- |
| Lint | `bun run lint` |
```

## Cấu trúc

- Một tiêu đề `#` duy nhất ở đầu file (MD025, MD041) — ngoại lệ: file lệnh / skill / agent / rule trong `.claude/` có front matter.
- Cấp tiêu đề tăng từng bậc (MD001); tiêu đề không kết thúc bằng `.:;` (MD026).
- Dòng trống trước và sau tiêu đề, danh sách, khối code (MD022, MD031, MD032); không 2 dòng trống liền nhau (MD012).

## Nội dung

- Danh sách không thứ tự dùng `-`, thụt danh sách con 2 dấu cách (MD004, MD007).
- Khối code rào 3 backtick và luôn ghi ngôn ngữ: `bash`, `ts`, `tsx`, `json`, `markdown`, `text`, `nginx` (MD040, MD046).
- Không để URL trần — bọc `<https://...>` hoặc `[nhãn](url)` (MD034).
- Không dấu cách cuối dòng (MD009), không tab (MD010); file kết thúc bằng đúng một dòng trống (MD047).
- Nhấn mạnh dùng `**đậm**`, `_nghiêng_`; không dùng đoạn in đậm thay tiêu đề (MD036).
