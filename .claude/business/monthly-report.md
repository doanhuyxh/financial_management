# Báo cáo tài chính tháng ("Chốt tháng")

> Code: `monthly-report.service.ts`, `monthly-report-share.service.ts`, model `monthly-reports.model.ts`, kiểu `libs/interfaces/monthlyReportsData.ts`. UI: `/reports`, `/reports/<yyyy-mm>` (`features/reports`, `features/report-detail`), view dùng chung `common/monthly-report-view`, trang public `/share/report/<token>` (`features/public-report`). Test: `src/server/__tests__/monthly-report.test.ts`. Kế hoạch gốc: `plan_all/23-bao-cao-tai-chinh-thang.md`. Nguyên tắc chung: [README.md](README.md).

## Chốt tháng

- **Chốt bằng tay** (không cron). Chỉ chốt được tháng đã kết thúc (`now > cuối tháng`, giờ VN); tháng hiện tại/tương lai vẫn **xem trước** được nhưng `POST` trả 400.
- Mỗi `userId + year + month` có đúng một báo cáo (unique). Chốt lại = ghi đè `snapshot`, `revision + 1`, giữ `firstClosedAt`; không gửi `note` thì giữ ghi chú cũ.
- Báo cáo lưu **snapshot** (`IReportSnapshot`), xem lại không tính lại: sửa/xóa giao dịch sau khi chốt không đổi báo cáo. `GET /api/monthly-reports/[id]` trả thêm `changedSinceClose` (tổng thu hoặc chi hiện tại khác snapshot) và `ledgerLockedThroughMonth` (UI cảnh báo, không chặn).
- **Không tự khóa sổ**, chỉ cảnh báo ở bước xác nhận khi `ledgerLockedBefore` chưa tới đầu tháng kế tiếp.

## Nội dung snapshot (`buildReportSnapshot`)

`summary` (thu, chi, ròng, `savingsRate` null khi không thu nhập, `previous` = cả tháng trước), `assets` (số dư **tại lúc chốt**: tiền mặt, dư nợ, tín dụng còn dùng, tài sản ròng, `startNetWorth` = tài sản ròng của báo cáo tháng trước nếu đã chốt, `estimated` khi chốt quá 1 ngày sau cuối tháng), `expense` (top 10 danh mục kèm tổng tháng trước, 5 khoản chi lớn nhất, TB/ngày, ngày chi nhiều nhất), `sources` (chi/thu theo nguồn), `cards` (dư nợ, phí thẻ có `cardFeeType`, số lần và phí đáo hạn trong tháng), `integrity` (kết quả `inspectSourceBalance` từng nguồn chưa lưu trữ, số IntegrityIssue mở, số lần sửa/xóa trong `transactionAudits`), `nextMonth` (thẻ còn nợ kèm ngày hạn tháng sau, chi dự kiến PENDING của tháng sau).

Giới hạn: tài sản cuối tháng lấy số dư hiện tại chứ không tính ngược từ sổ cái, nên chốt sớm (ngày 1) mới chính xác; chốt muộn bị đánh dấu `estimated`. Chưa có phí thường niên sắp tới, ngân sách, mục tiêu tiết kiệm.

## Ghi chú

`reflection = { note (≤ 2000 ký tự, mặc định rỗng), answers[] }`. `answers` chỉ nhận `key` có trong `REPORT_PROMPTS` (`libs/constants/reportPrompts.ts`, hiện rỗng): thêm câu hỏi gợi ý sau này chỉ cần thêm vào hằng số và render, không đổi schema.

## API

- `GET /api/monthly-reports` (danh sách), `GET .../preview?year=&month=` (không ghi), `POST` (chốt, bọc `withIdempotency`), `GET/PUT .../[id]` (PUT chỉ sửa `reflection`).
- Chia sẻ: `GET/POST .../[id]/shares`, thu hồi dùng `DELETE /api/shares/[shareId]` (chung với link nguồn tiền). Public: `GET /api/public/reports/[token]`.

## Chia sẻ online có hạn

Dùng collection `shareLinks` với `kind = MONTHLY_REPORT` (link cũ không có `kind` = `SOURCE`), thêm `monthlyReportId`, `sections[]`.

- **Bắt buộc có hạn**: `expiresInDays` 7 (mặc định) hoặc 30, từ chối null/số khác; phải chọn ít nhất một khối.
- `sections` ⊂ `summary, expense, sources, cards, nextMonth, assets, integrity, note`. Mặc định UI bật 5 khối đầu; `assets` (số dư từng nguồn), `integrity`, `note` là nhạy cảm, mặc định tắt.
- Server cắt khối trước khi trả (`sanitizeSnapshotForShare`): khối không chọn không có trong JSON; ghi chú từng giao dịch (chi lớn, chi dự kiến) luôn bị xóa; `note` chỉ có khi chọn khối `note`.
- Sai token, hết hạn, thu hồi, báo cáo bị xóa đều 404. Link báo cáo **không** mở được qua API link nguồn tiền và ngược lại (`resolveShareLink` loại `MONTHLY_REPORT`). `userId` lấy từ ShareLink (ngoại lệ luật 1). Response `no-store`, `Referrer-Policy: no-referrer`.

## UI

- `/reports`: danh sách đã chốt (mỗi dòng 2 tầng: tháng + ngày chốt, rồi 3 cột Thu | Chi | Tiết kiệm) + nút chốt tháng vừa qua + xem trước tháng này; tiêu đề trang dùng `common/page-header`. Menu "Báo cáo tháng" (nhóm Sổ sách).
- `/reports/<yyyy-mm>`: đã chốt thì hiện báo cáo (Chia sẻ, In/PDF qua `window.print`, Chốt lại, sửa ghi chú), chưa chốt thì bản xem trước + nút "Chốt tháng" (vô hiệu khi tháng chưa kết thúc). Cảnh báo: tháng chưa kết thúc, có thay đổi sau khi chốt, nguồn lệch sổ cái.
- Dashboard: chip `report-reminder` từ ngày 1 đến 5 nếu tháng trước chưa chốt.
- Query key `MONTHLY_REPORTS` (+ `PUBLIC_REPORT`), invalidate khi chốt.
