---
name: new-feature
description: Làm một tính năng full-stack (model + service + API route + giao diện) theo đúng thứ tự và quy ước của Money Manager. Dùng khi tính năng mới chạm cả server và client.
argument-hint: "[mô tả tính năng]"
---

Tính năng: $ARGUMENTS

## 1. Hiểu yêu cầu

- Đọc file `.claude/business/` liên quan (bảng định tuyến trong `AGENTS.md`), `.claude/architecture/data-flow.md` (luồng dữ liệu, checklist CRUD), `.claude/architecture/pages.md` nếu có trang mới.
- Còn mơ hồ (quy tắc số dư, giới hạn, thông điệp lỗi, hành vi khi khóa sổ) → hỏi người dùng bằng câu hỏi có lựa chọn.
- Viết kế hoạch ngắn: file tạo / sửa, endpoint (method + route), thay đổi schema, màn hình, test. **Chờ người dùng duyệt.**

## 2. Server

1. Model `src/server/models/*.model.ts` (lọc theo `userId`, index cho filter mới) → cập nhật `.claude/architecture/database.md`. Dữ liệu cũ cần sửa → skill `/data-migration`.
2. Kiểu dùng chung `src/libs/interfaces/<entity>Data.ts`.
3. Service `src/server/services/*.service.ts`: toàn bộ quy tắc; `getCurrentUser` → `userId`; ghi số dư theo `balance-rules.md` (`$inc` có điều kiện, rollback thủ công, không transaction).
4. Test `src/server/__tests__/` cho service ghi số dư (ca hợp lệ, ca biên, rollback), kết thúc bằng `expectLedgerMatches`. Chạy `bun run test`.
5. Route `src/app/api/<resource>/route.ts`: chỉ parse → gọi service → `responseServer`.
6. Biến môi trường mới → skill `/add-env-var`.

## 3. Client

1. `src/libs/networkApi/<x>.api.ts` gọi qua `fetcherBackEnd`.
2. Hook React Query `src/libs/hooks/customHooks/useXxx.ts`; key mới thêm vào `configQueryKey`; mutation invalidate các key bị ảnh hưởng (số dư, dashboard…).
3. Feature `src/components/features/<feature>/` theo mẫu `categories/`: `index.tsx` compose, `context/`, `components/<kebab>/index.tsx`.
4. Trang `src/app/(protected)/<page>/page.tsx` chỉ render feature; menu / route key / điều hướng mobile theo `.claude/architecture/pages.md`.

## 4. Hoàn tất

- Cập nhật `.claude/business/<domain>.md` (≤ ~8 KB; mới thì thêm dòng vào bảng `AGENTS.md`) và các file `.claude/architecture/` khác bị ảnh hưởng.
- Chạy `/verify`, kiểm UI trên trình duyệt.
- Gọi subagent `reviewer` cho các file đã đổi; sửa mục "Phải sửa".
- Tóm tắt cho người dùng: endpoint mới, màn hình mới, thay đổi schema / script, việc còn lại.
