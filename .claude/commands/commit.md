---
description: Kiểm tra rồi commit thay đổi hiện tại theo quy ước của Money Manager (không push).
argument-hint: "[ghi chú thêm cho commit, tuỳ chọn]"
---

Commit thay đổi hiện tại. Ghi chú thêm: $ARGUMENTS

1. `git status` + `git diff --stat`: xem có file lạ không. Không commit `.env*`, `.claude/settings.local.json`, `plan_all/`, `.next*`, ảnh / script tạm. File không phải do mình tạo → hỏi người dùng có đưa vào không.
2. Chưa chạy `/verify` cho thay đổi này → chạy trước (luật 6). Fail → dừng, báo.
3. Đổi nghiệp vụ / schema / lệnh mà chưa cập nhật `.claude/architecture/` + `.claude/business/` tương ứng → cập nhật trước, đưa vào cùng commit.
4. Tách commit theo chủ đề nếu thay đổi lẫn nhiều việc (vd. cấu hình Claude riêng, tính năng riêng).
5. Message theo Conventional Commits: `feat(scope): …`, `fix: …`, `chore(scripts): …`, `docs: …`; dòng đầu ≤ 72 ký tự (tiếng Việt được),
   thân liệt kê ý chính (server, client, test, tài liệu); cuối có dòng attribution theo hướng dẫn hiện hành.
6. Nhánh làm việc là `developer`. KHÔNG commit thẳng lên `main` (push `main` = deploy). Lệnh này KHÔNG push — push là bước riêng, hỏi người dùng.
7. Báo lại: hash, tiêu đề, số file.
