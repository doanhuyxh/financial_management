# Luồng dữ liệu — request, response, cache React Query

> Cây thư mục, mô hình render, ranh giới client/server: [structure.md](structure.md).

## Luồng dữ liệu

```text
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
| --- | --- |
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
7. Thêm file nghiệp vụ trong [business/](../business/README.md) và dòng định tuyến tương ứng trong `AGENTS.md`.

## Mở app từ Màn hình chính (iOS)

iOS hiện ảnh `apple-touch-startup-image` trong lúc chờ HTML + CSS (nếu không có thì trắng). Khai ở `app/layout.tsx` (`appleWebApp.startupImage`, kèm thẻ `apple-mobile-web-app-capable` vì Next 16 không sinh; thiếu thẻ này iOS bỏ qua ảnh). Danh sách cỡ máy: `libs/constants/startupImages.ts`; ảnh tĩnh ở `public/startup/` (luôn nền tối, logo trùng vị trí splash `common/loading`), cache 1 năm, `proxy.ts` cho tải không cần đăng nhập. iOS tải đúng một ảnh khớp máy lúc thêm vào Màn hình chính.
