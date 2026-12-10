---
description: Tra quy tắc nghiệp vụ của một domain (expense/income/transfer, số dư, nguồn tiền, thẻ, chi dự kiến, báo cáo tháng, MCP…).
argument-hint: "[domain hoặc câu hỏi, vd. card-rollover / khóa sổ]"
---

Tra nghiệp vụ: $ARGUMENTS

1. Dùng bảng định tuyến trong `AGENTS.md` (hoặc `.claude/business/README.md`) để chọn đúng file; CHỈ mở file đó (và file nó liên kết nếu cần).
2. Trả lời ngắn: quy tắc liên quan, API + nơi đặt code (service, route, component), quyết định đã chốt, nợ kỹ thuật nếu có.
3. Cần xác nhận hành vi → đọc service tương ứng trong `src/server/services/`. File tài liệu không trả lời được → nói rõ là chưa có, không tự bịa.
4. Phát hiện tài liệu khác code → tin code và cảnh báo `⚠️ Tài liệu lệch code: …` (file, tài liệu ghi gì, code ở đâu làm gì);
   đề xuất sửa file, không tự sửa vì người dùng chỉ hỏi.
