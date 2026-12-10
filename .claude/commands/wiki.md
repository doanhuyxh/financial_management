---
description: Đối soát (audit) hoặc cập nhật (update) SRS + API trên Sổ tay OfficeHub dự án WEB theo code, qua subagent wiki-docs.
argument-hint: "[audit | update] [module hoặc 'tất cả', vd. audit ROLL]"
---

Sổ tay WEB: $ARGUMENTS

1. Xác định chế độ: chữ đầu là `update` → cập nhật; còn lại (kể cả trống) → `audit` (chỉ đọc). Phạm vi: phần còn lại;
   trống → các thay đổi chưa commit / commit gần nhất (`git status`, `git log -5 --oneline`).
2. **audit:** gọi subagent `wiki-docs` (chế độ audit, phạm vi). Chuyển lại bảng chỗ lệch cho người dùng, rồi hỏi:
   sửa sổ tay theo code (`/wiki update …`), hay có chỗ nào code sai cần sửa code.
3. **update:** tóm tắt trước cho người dùng sẽ sửa những trang nào, nội dung gì (dựa trên audit nếu vừa chạy) và **chờ đồng ý rõ ràng**,
   trừ khi người dùng vừa yêu cầu đúng việc đó. Đồng ý → gọi `wiki-docs` (chế độ update, phạm vi, tóm tắt thay đổi) và báo lại trang đã sửa.
4. `wiki-docs` báo `.claude/business/` lệch code → cảnh báo `⚠️ Tài liệu lệch code: …` và đề xuất sửa file repo (theo `.claude/rules/docs.md`).
5. Không ghi tiến độ vào sổ tay; không chuyển trạng thái việc hay bình luận trên OfficeHub qua lệnh này.
