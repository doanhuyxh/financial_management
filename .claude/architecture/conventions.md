# Conventions — style, đặt tên, type safety

> Ngôn ngữ, định dạng tiền / ngày, màu, số tiền, nút, modal: [ui.md](ui.md).

## Next.js

Đây là **Next.js 16** (App Router), có breaking change so với kiến thức cũ. Đọc guide tương ứng trong `node_modules/next/dist/docs/` trước khi viết code dùng API của Next, và chú ý các deprecation notice. Ví dụ: middleware nay là `src/proxy.ts`.

## Component

- **1 component = 1 folder có `index.tsx`.** Không tạo file `.tsx` đứng lẻ. File `.ts` đứng lẻ thì được (types, schemas, utils).
- **Tên folder `kebab-case`** (ví dụ `category-form-modal`). Không dùng `PascalCase`.
- **Import bỏ đuôi `.tsx`**: `import Header from "@/components/features/categories/components/header";`
- **UI library**: trước khi tự dựng UI, tìm component có sẵn trong **shadcn UI** (`src/components/shadcn/ui`, style `radix-nova`; thêm component mới xem [commands.md](commands.md#shadcn)). Icon dùng **lucide-react**. Component dùng chung nhiều feature đặt ở `src/components/common/`.
- **Không còn antd** (gỡ xong 07/11/2026). **Tiết kiệm dữ liệu 4G (plan 20):** không thêm thư viện animation JS (`motion`…) hay thư viện biểu đồ; hiệu ứng dùng class `tw-animate-css` (`data-open:animate-in fade-in-0 zoom-in-95`…) hoặc CSS trong `globals.css` (tôn trọng `prefers-reduced-motion`); biểu đồ cột dùng `common/bar-chart`. Thư viện nặng chỉ dùng ở một màn hình thì tải bằng `next/dynamic`. Giữ prefetch mặc định của `next/link`. Web font duy nhất là Be Vietnam Pro (`next/font`, tự host lúc build, chỉ 4 độ đậm 400–700); không thêm web font khác.
- Query param dùng một lần (`?action=create`…): đọc rồi xóa bằng `libs/hooks/useConsumeSearchParams`.
- **Bộ component dùng chung thay antd** (`src/components/common/`): `form-field` (`FormField` label/error/extra/tooltip + `useFieldStatus()` cho ô nhập tự tô lỗi), `combobox` (chọn có tìm kiếm, option nhóm `SelectOptionOrGroup` từ `libs/interfaces/selectOption.ts`), `date-picker` (giá trị `Dayjs`, `picker="date" | "month"`), `segmented` (`variant="primary"`: mục đang chọn nền màu chính, cho tab chính của một khối), `tag`, `pagination` (`AppPagination`, `IPaginationProps`, `IPageChange`), `data-table` (`IDataTableColumn`: render/width/align/fixed/responsive/onCell colSpan) và `sortable-table` trên nền nó, `action-menu` (menu "⋯" `{ key, label, danger }`), `empty-state`, `loading-overlay`, `input/DebouncedNumberInput` (số có nhóm nghìn, debounce). QR: tạo bằng `qrcode.react`; đọc QR bằng `BarcodeDetector` của trình duyệt, chỉ khi không có mới `import("jsqr")` động (`features/scan-pay/hooks/qrDecoder.ts`).
- **Khung giao diện (plan 25)**: tiêu đề trang dùng `common/page-header` (mobile chỉ còn mô tả + hành động, vì header app đã có tên trang); khối có tiêu đề dùng `common/section-card` (`flush` khi bên trong là danh sách); dòng danh sách dùng `common/list-row` (icon · tiêu đề/phụ đề · giá trị · menu, cao ≥ 56px, cả dòng là vùng bấm); ô số liệu `common/stat-tile`. Badge mới dùng `Tag tone="neutral" | "warn" | "danger"`, tối đa một badge màu mỗi thẻ. Chữ mới dùng thang `text-display` / `text-title` / `text-body` / `text-label` / `text-caption` (khai báo trong `@theme` ở `globals.css`, có sẵn line-height) thay cho `text-xs`…`text-2xl` tùy chỗ.
- **Vùng chạm**: nút/ô nhập có cỡ cảm ứng bằng `pointer-coarse:` cạnh cỡ desktop (`h-8 pointer-coarse:h-11`); không ép `h-8`/`size-8` cứng trong `className`; nhiều nút chia một hàng dùng `min-w-0 flex-1`, không `w-full` (Button có `shrink-0`). Header mobile chỉ giữ nút ẩn số dư; Làm mới + Theme ở chân sidebar (`layout/sidebar-quick-settings`).
- **Form**: react-hook-form (`useForm` + `Controller`, `rules` hoặc zod `zodResolver`) + `FormField`; không tự viết validation thủ công khi rhf làm được. Modal có `onOk` thì gọi `handleSubmit(onValid)()`.
- **Loading**: `common/loading` là splash toàn màn hình khi boot app (HTML tĩnh trước khi JS chạy → chỉ CSS + SVG inline, class `.boot-*` trong `globals.css`); chỉ dùng ở `client-app`, `app/loading.tsx` và trang ngoài layout (`share/[token]`). Trang trong `(protected)` dùng `common/route-loading` với `variant="dashboard" | "list" | "form"` cho cả `loading.tsx` lẫn `Suspense fallback`. Skeleton mới dùng `Skeleton` + `skeleton-shimmer animate-none`.
- **Thông báo & xác nhận**: `useAppFeedback()` (`src/libs/hooks/useAppFeedback.tsx`) → `notification.success/error/warning({ title, description?, duration? })` (sonner) và `modal.confirm({ title, content, okText, okType: "danger", onOk })` (`common/confirm-dialog`). Không dùng `window.alert`/`confirm`.

> Một số file cũ trong `src/components/layout/`, `src/components/providers/` và `common/input/DebouncedNumberInput.tsx` vẫn là `.tsx` đứng lẻ. Không bắt chước; code mới theo quy tắc trên.

## Feature module (`src/components/features/<feature>/`)

Mẫu tham chiếu: `src/components/features/categories/`.

```text
features/<feature>/
  index.tsx                 # Chỉ compose: Provider + component con (không business logic)
  context/
    index.tsx               # <Feature>ContextProvider + use<Feature>Context()
    type.ts                 # Kiểu của context value (I<Feature>ContextProps)
  components/
    <child>/index.tsx       # UI; đọc/ghi qua use<Feature>Context()
  hooks/                    # Tùy chọn: hook riêng của feature
  schemas/                  # Tùy chọn: zod/schema riêng của feature
```

- `index.tsx`: chỉ ghép layout. **Không** đặt fetch, mutation hay state modal ở đây.
- `context/`: giữ state của feature, gọi query/mutation hook, chứa handler. Mọi thứ component con cần đều expose qua context.
- `components/`: UI liên quan lồng dưới `components/<kebab-name>/index.tsx`. Ưu tiên context thay vì truyền prop qua nhiều tầng.
- Component con gọi `use<Feature>Context()`; hook này **throw** nếu dùng ngoài Provider.

## Function & hook

- **Kiểm tra trùng trước khi tạo mới**: tìm trong `src/libs/hooks/` (gồm `customHooks/`), `hooks/` của feature, và `src/libs/utils/`.
- Hook dữ liệu dùng chung (React Query gọi `networkApi`) đặt ở `src/libs/hooks/customHooks/`.
- Hook UI/state chỉ dùng trong một feature đặt ở `features/<feature>/hooks/`.
- Util dùng chung client + server (ví dụ `getTrackedAmount`, `filterCategoriesByKind`, `formatMoney`, `getNextDueDate` trong `dueDate.ts`) đặt ở `src/libs/utils/`. Util chỉ dùng phía server đặt ở `src/server/utils/`.

## Hằng số và key

- Query key React Query: `configQueryKey` trong `src/libs/constants/configKey.ts`. Không viết chuỗi key trực tiếp.
- localStorage / cookie key: `configLocalStorageKey`, `configCookieKey` (cùng file).
- Route key của menu: `src/libs/constants/menuKey.ts`.

## TypeScript & lint

- `strict: true`. Alias `@/*` → `src/*`.
- ESLint đang **tắt**: `no-explicit-any`, `no-empty-object-type`, `react-hooks/exhaustive-deps`, `react-hooks/set-state-in-effect`. Được phép nhưng hạn chế `any` trong code mới.
- Kiểu dữ liệu API dùng chung (client + server) nằm ở `src/libs/interfaces/<entity>Data.ts`.

## Git

- Commit theo Conventional Commits: `feat(scope): ...`, `fix: ...`, `chore(scripts): ...`.
- Làm việc trên nhánh `developer`; push `main` sẽ deploy (xem [commands.md](commands.md#deploy)).
- **Đổi business rule thì cập nhật file tương ứng trong [business/](../business/README.md) trong cùng commit.**
