# Conventions — style, đặt tên, type safety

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

```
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

## Ngôn ngữ & định dạng

- UI, thông báo lỗi từ server và comment nghiệp vụ viết **tiếng Việt**. Tiền tệ VND, định dạng bằng `formatMoney` (`src/libs/utils/formatMoney.ts`). Ngày hiển thị bằng `formatDate` (`src/libs/utils/formatDate.ts`, mặc định `DD/MM/YYYY`), không dùng `toLocaleDateString`.
- Ngày giờ tính theo **Asia/Ho_Chi_Minh (+07:00)**.

## Màu & số tiền

- Số tiền hiển thị bằng `Money` (`src/components/common/money`, tự có class `money-value` để chế độ ẩn số dư làm mờ; số tiền hiển thị bằng `formatMoney` trực tiếp mà là số dư/tổng thì thêm class `money-value` vào phần tử bao) hoặc class token: `text-money-in` (thu), `text-money-out` (phí, tiền mất thật), `text-debt` (dư nợ, số âm), `text-warn` (cảnh báo), `text-credit` (thẻ tín dụng: hạn mức, đáo hạn, phí thẻ — màu tím). **Không** dùng màu Tailwind thô (`text-red-500`, `text-green-600`…) cho số tiền.
- **Trung tính trước, màu khi cần chú ý** (plan 21): chi tiêu thường **không tô đỏ** — `Money kind="out"` là màu chữ thường, dùng kèm `signed` để có dấu "−"; phí/tiền mất thật dùng `kind="fee"` (đỏ hồng). Số lớn trong ô thống kê để màu chữ thường, màu (xanh tốt / `text-warn` xấu đi) chỉ ở dòng so sánh nhỏ; chỉ tô khi âm/bất thường. Danh mục: ô icon tông nhạt (`color-mix` với `--muted-foreground`), thanh phân bổ (`common/bar-list`) một màu trung tính — không vẽ cầu vồng. Biểu đồ: cột chi `bg-chart-out` (ngày bất thường `bg-chart-out-strong` qua `IBarGroup.colorClassNames`), cột thu `bg-chart-in`; không dùng `bg-money-out` cho cột chi. Dư nợ thẻ chỉ `kind="debt"` khi dùng ≥ 90% hạn mức hoặc sắp/quá hạn trả. Mỗi khối tối đa một nút đặc (VD "Trả nợ" đặc chỉ khi sắp tới hạn); tab chính `Segmented variant="primary"` là nền nhạt, không nền đặc.
- Màu nhấn (`primary`, hồng Cake `#db1f86`) chỉ dành cho hành động (nút chính, mục đang chọn, focus). Chữ màu nhấn dùng `text-accent-text` (sáng hơn ở nền tối). Bảng màu: "Hồng Cake" (`plan_all/24`, lấy ý tưởng Cake by VPBank) — nền xám ánh tím, chữ navy, thu xanh lá, chi đỏ san hô; thay "Sổ chi tiêu ấm" (commit 47d614a).
- Màu danh mục: chỉ dùng `getCategoryColor(id, color, isDark)` / `toThemeColor` (`libs/utils/categoryColor.ts`) và truyền `isDark` (`useIsDarkMode`) để có bản màu cho nền tối; không tự chọn hex.
- Nút: hành động chính của một khối (Thêm, Ghi giao dịch; "Trả nợ" chỉ khi thẻ sắp tới hạn) dùng `Button` mặc định (nền màu nhấn đặc), **tối đa một nút đặc mỗi khối** (plan 21); hành động phụ cần nổi (Đáo hạn, Lấy lại, So sánh thẻ…) dùng `variant="outline"` + `ACCENT_BUTTON_CLASS` (`libs/constants/buttonStyles.ts`); còn lại `outline`/`ghost`.
- Khối nội dung dạng thẻ dùng `bg-card`, không dùng `bg-background`.
- Màu chỉ khai báo ở `src/app/globals.css` (`:root` + `.dark` + `--color-*` trong `@theme inline`; test `theme-tokens.test.ts` bắt thiếu). Biểu đồ (`common/bar-chart`) nhận class token (`bg-money-in`…). Tag `purple` (đáo hạn, phí thẻ) dùng `credit`, tag `blue` dùng `primary-soft`. Không dùng palette Tailwind thô (`green-600`, `violet-700`…) cho nghĩa đã có token.
- Kéo-thả trên danh sách đã lọc phía client (tab, ẩn mục trống): ghép thứ tự bằng `mergeSubsetOrder` (`src/libs/utils/reorder.ts`) vì API reorder cần đủ toàn bộ ID.
- Modal/Drawer qua `ResponsiveModal` (Dialog trên desktop, Drawer vaul trên mobile): đặt `className={MODAL_AUTOFOCUS_CLASS}` lên `FormField` cần focus khi mở (mặc định Dialog focus nút đóng). Chỉ áp dụng desktop: trên mobile (Drawer) không tự focus để bàn phím không che form; Drawer tự đẩy lên trên bàn phím hệ thống (`useKeyboardInset`). Footer mobile luôn 1 hàng.
- Ô số tiền của form giao dịch dùng `AmountInput` (`common/amount-input`): desktop là ô nhập số, mobile là ô hiển thị + bàn phím số riêng portal vào footer Drawer (`ModalFooterSlotContext`). Phần tử bấm vào mà không muốn ẩn bàn phím số thì gắn `KEEP_AMOUNT_KEYPAD_ATTR`.

## Git

- Commit theo Conventional Commits: `feat(scope): ...`, `fix: ...`, `chore(scripts): ...`.
- Làm việc trên nhánh `developer`; push `main` sẽ deploy (xem [commands.md](commands.md#deploy)).
- **Đổi business rule thì cập nhật file tương ứng trong [business/](business/README.md) trong cùng commit.**
