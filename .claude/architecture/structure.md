# Architecture — cây thư mục, ranh giới, luồng dữ liệu

Ứng dụng quản lý tài chính cá nhân (tiếng Việt, VND). Frontend và API chung **một app Next.js 16**. Mỗi user chỉ thấy dữ liệu của chính mình: mọi query đều lọc theo `userId` lấy từ JWT.

**Stack:** Next.js 16 (App Router) + React 19 (React Compiler), MongoDB/Mongoose, React Query, Redux Toolkit (chỉ cho auth/navigation), shadcn (radix-nova, Radix `radix-ui` + hiệu ứng CSS `tw-animate-css`; drawer dùng `vaul`) + sonner (không còn antd, không còn `motion`/Animate UI); biểu đồ cột tự vẽ bằng div (`common/bar-chart`, không thư viện biểu đồ), font **Be Vietnam Pro** tự host qua `next/font` (`src/app/layout.tsx`: latin + vietnamese, 400–700, `display: swap`, biến `--font-sans`; không gọi Google khi chạy), `qrcode.react` cho mã VietQR, react-hook-form + zod, `@dnd-kit` cho kéo-thả.

## Cây thư mục

```
src/
  proxy.ts                    # Thay middleware: chặn route chưa đăng nhập (xem business/auth.md)
  app/
    (protected)/<page>/       # Các trang cần đăng nhập; mỗi page chỉ render features/<feature>
    api/<resource>/route.ts   # API route: parse request → gọi Service → trả response
  server/                     # CHỈ chạy phía server
    connectDb.ts              # Kết nối Mongo (cache global)
    models/*.model.ts         # Mongoose schema (xem database.md)
    services/*.service.ts     # Toàn bộ business logic — nguồn sự thật
    mcp/                      # MCP server cho agent ngoài: tool đọc + tool tạo (scope write), mỏng, gọi service (business/mcp.md, mcp-write.md)
    utils/                    # responseServer, pagination, monthRange, jwtUtil, getCurrentUser, authContext (userId cho request MCP), archived, money, ledgerBalance, safeRollback, idempotency, ledgerLock, transactionAudit, depositRates/ (fetch + parse trang lãi suất ngân hàng, business/deposit-rate-compare.md)...
    __tests__/                # bun test + Mongo in-memory (commands.md)
  libs/                       # Dùng phía client (một số utils dùng chung với server)
    networkApi/*.api.ts       # Hàm gọi API
    hooks/customHooks/        # React Query hook dùng chung (gọi networkApi)
    hooks/                    # Hook chung khác (useDebounce, useLocalStorage, useLogout...)
    interfaces/               # Kiểu dữ liệu API dùng chung client + server
    constants/                # configKey.ts (env, query key, storage key), menuKey.ts, brandColors.ts (hex `--card` cho meta theme-color/manifest), buttonStyles.ts (class nút phụ `ACCENT_BUTTON_CLASS`)
    redux/                    # authSlice, navigationSlice
    utils/                    # Util thuần, dùng được cả client và server
  components/
    features/<feature>/       # Module theo trang (cấu trúc: conventions.md)
    common/                   # Component dùng chung nhiều feature (money: hiển thị số tiền theo màu nghĩa)
    layout/                   # Khung trang, menu (navigation-config.tsx), mobile-bottom-nav
    providers/                # client-app (gate ssr:false), app-providers (redux, tanstack, ConfirmDialogProvider, Toaster sonner), auth-bootstrap
    shadcn/ui/                # Component shadcn đã sinh
scripts/                      # Script một lần + deploy.sh
plan_all/                     # Kế hoạch + mockup/thiết kế UI (chỉ lưu local, không publish cloud — luật 7 AGENTS.md); không phải nguồn sự thật
```

## Mô hình render (SPA phía client)

App chỉ có một người dùng nên render như SPA React: server không SSR giao diện.

- `app/layout.tsx` không đọc cookie/headers → mọi trang là **static** (`○` khi `bun run build`), HTML build sẵn chỉ chứa màn loading.
- Toàn bộ providers (React Query, Redux) và page nằm trong `ClientApp` (`components/providers/client-app`, `next/dynamic` với `ssr: false`) → chỉ render trên trình duyệt.
- Theme: inline script trong `<head>` đọc cookie `theme`, gắn class `dark` và tạo thẻ meta `theme-color` trước lần paint đầu (`useThemeToggle` trong `layout/theme-toggle.tsx` cập nhật cả hai; dùng cho nút trên header desktop và mục trong chân sidebar mobile `layout/sidebar-quick-settings`); `useIsDarkMode` theo dõi class đó (sonner).
- Màu: token CSS ở `src/app/globals.css`, bảng màu "Hồng Cake" (`plan_all/24`, thay "Sổ chi tiêu ấm"): nền xám ánh tím (sáng `--background #f8f4fa` + thẻ trắng, chữ navy `#071a38`; tối `#110f20` / thẻ `#1b1930`), `--primary` hồng Cake `#db1f86`, gradient thương hiệu hồng → tím `--brand-deep #6d28d9`, màu nghĩa `--money-in` xanh lá, `--money-out` đỏ san hô, `--debt`, `--warn`, `--credit` tím. Đây là nguồn duy nhất: mọi chỗ (cả biểu đồ `common/bar-chart`) dùng class Tailwind theo token; chỉ `brandColors.ts` chép hex — `THEME_SURFACE` (= `--card` từng chế độ, test `theme-tokens.test.ts`) và `BOOT_COLORS` (= `--background`/`--primary` chế độ tối cho ảnh khởi động iOS, test `startup-images.test.ts`). Màu danh mục / nguồn trong biểu đồ: `CATEGORY_PALETTE` 8 màu + `CATEGORY_PALETTE_DARK` (`libs/utils/categoryColor.ts`, xem [business/categories.md](business/categories.md)).
- Server chỉ làm 3 việc: trả file tĩnh, `proxy.ts` kiểm tra JWT, và `/api/*` (gồm `POST /api/mcp` cho agent ngoài, xác thực bằng token cá nhân thay cookie: [business/mcp.md](business/mcp.md)).
- **Không** thêm `cookies()`/`headers()`/`await` dữ liệu vào layout/page: trang sẽ quay lại SSR động. Dữ liệu luôn lấy qua React Query.

## Ranh giới

- `src/server/**` không được import từ component client. Client chỉ nói chuyện với server qua HTTP (`networkApi`).
- `route.ts` **mỏng**: không chứa business logic, chỉ parse input, gọi `XxxService`, trả response.
- Business rule chỉ nằm trong `src/server/services/`. Nếu tài liệu khác code, tin code và sửa tài liệu.
- Validate phía client (form) chỉ để UX; server luôn validate lại.

## Luồng dữ liệu

```
UI component ──use<Feature>Context()──▶ feature context
  ──▶ React Query hook (libs/hooks/customHooks/useXxx.ts)
  ──▶ networkApi (libs/networkApi/xxx.api.ts, fetcherBackEnd)
  ──HTTP──▶ proxy.ts (kiểm tra JWT)
  ──▶ app/api/xxx/route.ts
  ──▶ server/services/xxx.service.ts (getCurrentUser → userId)
  ──▶ server/models (Mongoose) ──▶ MongoDB

Agent MCP ──POST /api/mcp (X-API-Key: mm_pat_…)──▶ server/mcp/handleMcpRequest (verify token, rate-limit)
  ──runWithAuth({ userId })──▶ server/mcp/tools/* ──▶ cùng XxxService (getCurrentUser đọc auth context trước cookie)
  ──▶ server/models (Mongoose) ──▶ MongoDB
```

### Response chuẩn

- Mọi API trả `{ status, message, data, statusCode }` (`src/server/utils/responseServer.ts`).
- Danh sách phân trang: `data: { items, pagination: { total, page, limit, totalPages } }`. Danh sách chi tiêu / thu nhập / chuyển tiền trả thêm `summary: { count, totalAmount, totalFee? }` (toàn bộ kết quả lọc) `dayTotals: [{ date: "YYYY-MM-DD", total }]` (giờ VN, các ngày có trong trang) và `breakdown: [{ id, name, icon, color, total, count }]` (top 8 theo danh mục; chuyển tiền theo nơi nhận `toSourceId`; phần còn lại client tự tính "Khác") — `buildListSummary` ở `server/utils/listSummary.ts`, kiểu `ITransactionListResponse`. `aggregate()` không tự ép chuỗi sang ObjectId: util tự chuyển các field id.
- `page`/`limit` chuẩn hóa qua `normalizePagination` (`src/server/utils/pagination.ts`): page ≥ 1, 1 ≤ limit ≤ 100, giá trị sai dùng mặc định.
- Mọi response 401 (`unauthorizedResponse`) cố xóa cookie `access_token` (best-effort; proxy kiểm tra `tokenVersion` cho request trang nên không phụ thuộc việc xóa cookie).

### Cache React Query

Key ở `configQueryKey`. Mặc định (`tanstack-provider.tsx`): staleTime 5 phút (plan 20, tiết kiệm 4G; chỉ trong RAM, không persister), gcTime 5 phút, không refetch khi focus lại tab, retry 1 lần, không giữ dữ liệu query trước ở mức global (chỉ list phân trang dùng `keepPreviousData`). `QUERY_STALE_TIME.REFERENCE` và `.TRANSACTION` đều 5 phút; nút **Làm mới** trên header (`layout/refresh-button`) gọi `invalidateQueries({ refetchType: "active" })`. Client gọi API mặc định `cache: "no-store"` (`fetchFromBackEnd`); riêng `GET /api/deposit-rates` dùng `cache: "no-cache"` + ETag/304 (`withEtag` ở `responseServer.ts`) — ngoại lệ duy nhất được cache HTTP. Dữ liệu đổi chủ yếu qua mutation của chính app, nên dựa vào invalidate (ngoại lệ: agent MCP có scope write tạo giao dịch từ ngoài → `useGetSourcesOfMoney` bật `refetchOnWindowFocus`):

| Mutation | Invalidate |
|---|---|
| expense | `EXPENSES`, `SOURCES_OF_MONEY`, `DASHBOARD_EXPENSES_SUMMARY`, `DASHBOARD_CASHFLOW` |
| income | `INCOMES`, `SOURCES_OF_MONEY`, `DASHBOARD_CASHFLOW` |
| transfer | `TRANSFERS`, `SOURCES_OF_MONEY`, `EXPENSES`, `DASHBOARD_EXPENSES_SUMMARY`, `DASHBOARD_CASHFLOW` |
| transfer (thêm) | `ROLLOVER_JOURNEYS` (chuyển tiền vào thẻ là "tự trả" của hành trình) |
| card rollover (đáo hạn) | `CARD_ROLLOVERS`, `ROLLOVER_JOURNEYS`, `TRANSFERS`, `SOURCES_OF_MONEY`, `EXPENSES`, `DASHBOARD_EXPENSES_SUMMARY`, `DASHBOARD_CASHFLOW` |
| rollover journey (kết thúc, sửa gốc) | `ROLLOVER_JOURNEYS` |
| expense / income / transfer / card rollover (thêm) | `TRANSACTION_AUDITS` · cài đặt khóa sổ: `setQueryData(SETTINGS)` |
| token MCP (tạo / thu hồi) | `MCP_TOKENS` |

Query key gợi ý nằm dưới `[EXPENSES|INCOMES|TRANSFERS, "suggestions"]`; lịch sử giao dịch và link chia sẻ của nguồn nằm dưới `SOURCES_OF_MONEY`, nên tự làm mới theo các invalidate trên. **Thêm mutation mới thì phải thêm invalidate tương ứng.**

## Trang và menu

Bảng URL → feature, query param của từng trang, menu và điều hướng mobile: [pages.md](pages.md).

## Thêm một tính năng CRUD mới (checklist)

1. Model: `src/server/models/<entity>.model.ts` (xem [database.md](database.md)).
2. Interface: `src/libs/interfaces/<entity>Data.ts`.
3. Service: `src/server/services/<entity>.service.ts`, lọc theo `userId`.
4. Route: `src/app/api/<entity>/route.ts` và `[id]/route.ts`.
5. Client: `networkApi/<entity>.api.ts` → `customHooks/use<Entity>.ts` → query key mới trong `configQueryKey`.
6. UI: `components/features/<entity>/` theo [conventions.md](conventions.md), page ở `app/(protected)/<entity>/`, thêm menu + `menuKey`, cập nhật [pages.md](pages.md).
7. Thêm file nghiệp vụ trong [business/](business/README.md) và dòng định tuyến tương ứng trong `AGENTS.md`.

## Mở app từ Màn hình chính (iOS)

iOS hiện ảnh `apple-touch-startup-image` trong lúc chờ HTML + CSS (nếu không có thì trắng). Khai ở `app/layout.tsx` (`appleWebApp.startupImage`, kèm thẻ `apple-mobile-web-app-capable` vì Next 16 không sinh; thiếu thẻ này iOS bỏ qua ảnh). Danh sách cỡ máy: `libs/constants/startupImages.ts`; ảnh tĩnh ở `public/startup/` (luôn nền tối, logo trùng vị trí splash `common/loading`), cache 1 năm, `proxy.ts` cho tải không cần đăng nhập. iOS tải đúng một ảnh khớp máy lúc thêm vào Màn hình chính.
