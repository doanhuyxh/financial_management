---
name: add-env-var
description: Thêm biến môi trường mới cho Money Manager đúng quy ước (đọc tập trung qua EnvsConfig, ghi tài liệu, không đụng .env).
argument-hint: "[TEN_BIEN] [mô tả]"
---

Biến: $ARGUMENTS

1. Thêm vào `EnvsConfig` trong `src/libs/constants/configKey.ts` — không đọc `process.env` rải rác (ngoại lệ duy nhất: `next.config.ts`).
   Biến dùng ở client phải có tiền tố `NEXT_PUBLIC_` và **không** chứa secret.
2. Biến bắt buộc phía server: thiếu thì throw thông điệp rõ (theo mẫu `MONGODB_URI` trong `src/server/connectDb.ts`).
3. Thêm dòng vào bảng "Biến môi trường" trong `.claude/architecture/commands.md` (tên, dùng cho, bắt buộc hay không).
4. Cần cho production → nhắc người dùng thêm vào `.env` trên server (`/home/rocky/financial_management`) trước khi deploy.
5. **Không đọc hoặc sửa `.env`** — nhắc người dùng tự thêm giá trị thật vào `.env` của họ.
6. Test cần biến → giả lập trong `src/server/__tests__/setup.ts`, không phụ thuộc `.env`.
