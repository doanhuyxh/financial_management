---
paths:
  - "src/components/**"
  - "src/libs/**"
  - "src/app/**/*.tsx"
  - "src/app/globals.css"
---

# Luật phía client (component, hook, trang)

Nguồn sự thật: `.claude/architecture/conventions.md` (component, form, hook), `ui.md` (màu, số tiền, nút, modal), `pages.md` (URL, menu, điều hướng mobile),
`structure.md` (mô hình SPA), `data-flow.md` (React Query, invalidate). Next.js 16 khác dữ liệu huấn luyện — đọc `node_modules/next/dist/docs/` trước khi dùng API Next.

## Kiểm nhanh trước khi viết

- 1 component = 1 folder `kebab-case/index.tsx`; feature theo mẫu `src/components/features/categories/` (index chỉ compose, logic ở `context/`).
- Tìm trước trong `src/components/common/`, `src/components/shadcn/ui/`, `src/libs/hooks/`, `src/libs/utils/`, `hooks/` của feature. Icon lucide-react. **Không antd**.
- Không import `src/server/**` từ client; gọi API qua `libs/networkApi` + hook React Query (`configQueryKey`, không viết chuỗi key).
- Không thêm `cookies()` / `headers()` / dữ liệu `await` vào layout / page (mất static).
- Tiền: `Money` / `formatMoney` + token màu (`text-money-in`, `text-debt`…), không màu Tailwind thô. Ngày: `formatDate`.
- Xác nhận / thông báo: `useAppFeedback()`, không `window.alert` / `confirm`. Modal: `ResponsiveModal`.
- Vùng chạm cảm ứng `pointer-coarse:`; tối đa một nút đặc mỗi khối. Không thêm thư viện animation / biểu đồ / web font (tiết kiệm 4G).
- Thêm package → hỏi người dùng trước.

## Kiểm tra

- Hook `format-on-edit` chạy `eslint --fix` sau mỗi lần sửa và báo lỗi còn lại — sửa ngay, không `eslint-disable`.
- Đổi giao diện → tự kiểm trên trình duyệt (desktop + mobile) trước khi báo xong.
