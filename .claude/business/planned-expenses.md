# Chi dự kiến (chi trong tương lai) — giữ chỗ mềm

> Nguồn sự thật là code (`planned-expenses.service.ts`, `server/utils/reservation.ts`, `libs/utils/plannedForecast.ts`); nếu code khác tài liệu, tin code và sửa tài liệu. Quy tắc `$inc`/rollback: [balance-rules.md](balance-rules.md).

Quyết định của user (23/11/2026): đến ngày **không tự trừ**, chờ bấm Xác nhận; áp dụng cả thẻ tín dụng; được sửa; UI nằm trong form Chi tiêu.
Quyết định của user (30/11/2026): **giữ chỗ mềm** — giữ chỗ không chặn khoản chi nào. Tài khoản còn tiền thì vẫn chi được dù lấn vào tiền đang giữ; app cảnh báo, hỏi lại và hiển thị số dư dự kiến âm. (Trước đó giữ chỗ khóa cứng: chi tiêu / chuyển đi chỉ trong `balance − reserved`.)

## Mô hình

- Collection `plannedExpenses`: `categoryId`, `sourceOfMoneyId`, `amount`, `note`, `plannedAt` (12:00 giờ VN của ngày dự kiến), `status` `PENDING` / `CONFIRMED` / `CANCELLED`, `expenseId` (chi tiêu tạo khi xác nhận), `confirmedAt`, `cancelledAt`.
- `SourceOfMoney.reservedAmount`: tổng `amount` của các khoản PENDING trên nguồn. **Không thuộc sổ cái**: số dư/dư nợ chưa đổi, đối soát không tính nó.
- `libs/utils/plannedForecast.ts` (dùng chung server + client):
  - **Số còn chi được** `getSpendableAmount`: nguồn thường `balance`; thẻ `creditLimit − currentDebt`. Đây là giới hạn thật duy nhất của mọi khoản trừ.
  - **Số dư dự kiến** `getForecastAmount` = số còn chi được − `reservedAmount`. **Được phép âm** (tới ngày sẽ thiếu).
  - **Khoản nào thiếu** `allocatePlanned` / `buildPlannedShortfalls`: trừ dần số còn chi được cho các khoản PENDING của nguồn theo `plannedAt` (sớm trước); khoản bị trừ quá thì thiếu phần vượt.
  - `getSpendImpact(source, planned, spend)`: khoản trừ `spend` có lấn vào giữ chỗ (số dư dự kiến sau khi chi âm) mà vẫn ≤ số còn chi được không; null nếu không cần báo.

## Luật

| Thao tác | Điều kiện / tác động |
| --- | --- |
| Tạo | Ngày dự kiến **sau hôm nay** (giờ VN), tối đa 5 năm; danh mục chi tiêu đang dùng; nguồn chưa lưu trữ; `$inc reservedAmount` **không kiểm số dư** (được giữ nhiều hơn số đang có) |
| Sửa (chỉ PENDING) | Cùng nguồn: giữ thêm / bỏ bớt theo chênh lệch. Đổi nguồn: giữ chỗ nguồn mới trước, rồi bỏ nguồn cũ. Giữ nguyên ngày (kể cả đã tới hạn) thì cho qua; đổi ngày thì phải sau hôm nay. Ghi doc filter `status: PENDING`, lỗi thì bù trừ ngược |
| Hủy (PENDING, bất cứ lúc nào) | Chiếm trạng thái `CANCELLED` trước, rồi bỏ giữ chỗ (`releaseOnSource` kẹp về 0, không bao giờ âm). Không tạo giao dịch |
| Xác nhận (PENDING, từ ngày dự kiến) | Chiếm `CONFIRMED` → một `$inc` đổi giữ chỗ thành trừ thật (thường: `balance −`, `reserved −`, filter `balance ≥ amount`; thẻ: `debt +`, `reserved −`, filter `debt + amount ≤ limit`) → tạo Expense (ngày chi = `plannedAt`, hoặc bây giờ nếu xác nhận trước 12:00 của chính ngày đó; kiểm khóa sổ). Không đủ số dư / hạn mức thật → 400 "… không còn đủ để xác nhận. Hãy sửa số tiền hoặc hủy". Lỗi: xóa expense → hoàn `$inc` → trả về PENDING |
| Chi tiêu / chuyển tiền đi (tạo, sửa) | Chỉ chặn theo số dư / hạn mức thật (`spendableBalanceFilter` / `spendableCreditFilter`, gồm cả tự trả của đáo hạn). Thông báo lỗi giữ câu cũ ("Số dư nguồn tiền không đủ" / "Vượt hạn mức tín dụng còn lại"). Nếu sau khi ghi số dư dự kiến âm: response kèm `reservationWarning` (câu tiếng Việt, `getReservationWarning`) — `POST/PUT /api/expenses`, `POST /api/transfers`; agent MCP đọc được |

- Số dư thật **không bao giờ âm**: giữ chỗ mềm chỉ cho phép số dư **dự kiến** âm.
- Nguồn còn khoản PENDING: **không xóa được** ("Hãy hủy hoặc xác nhận trước khi xóa"). Danh mục có chi dự kiến (mọi trạng thái) chỉ lưu trữ, không xóa hẳn, không đổi loại.
- Mỗi bước bù trừ bọc `safeRollback`, giữ nguyên thứ tự.
- Xác nhận không ghi `transactionAudits` (như tạo chi tiêu trên web). MCP chưa có tool cho chi dự kiến ([mcp-write.md](mcp-write.md)); `list_sources_of_money` có sẵn `reservedAmount`.

## API

| | |
| --- | --- |
| `GET /api/planned-expenses?status=` | mặc định `PENDING` (sắp theo `plannedAt` tăng, tối đa 200); trạng thái khác: 50 bản mới nhất |
| `POST /api/planned-expenses` `{ categoryId, sourceOfMoneyId, amount, note?, plannedDate: "YYYY-MM-DD" }` | có `withIdempotency` (`planned-expense.create`) |
| `PUT /api/planned-expenses/[id]` | cùng body |
| `POST /api/planned-expenses/[id]/cancel` · `/confirm` | |

## UI

- Form chi tiêu (tạo mới, không mở từ phí thẻ): công tắc **"Chi trong tương lai"** → ô "Ngày dự kiến chi" chỉ cho ngày sau hôm nay; ẩn phí quốc tế và cảnh báo phí sử dụng thẻ; nút "Tạo chi dự kiến". Số dư dự kiến sau khoản này âm → cảnh báo "Số dư hiện có chưa đủ cho khoản này: dự kiến thiếu X" (vẫn lưu được).
- Ô nguồn trong form chi tiêu: "Số dư / Hạn mức còn lại X · đang giữ Y cho chi dự kiến, dự kiến còn Z".
- **Chi lấn vào tiền đang giữ** (`common/planned-shortfall-alert`, `getSpendImpact`): form chi tiêu và form chuyển tiền hiện cảnh báo vàng (khoản nào sẽ thiếu, số dư dự kiến) và khi lưu hỏi lại "Vẫn chi" / "Vẫn chuyển" — "Quay lại sửa". Trang `/scan-pay` **chỉ cảnh báo, không hỏi lại** (hộp thoại làm mất cử chỉ người dùng → Safari chặn copy số TK / mở app ngân hàng).
- Trang chi tiêu: khối **"Chi dự kiến"** (`expenses/components/planned-expenses-panel`) trên danh sách, ẩn khi trống: tổng đang giữ chỗ; đầu khối **một** badge mức cao nhất ("N khoản thiếu tiền" đỏ, nếu không có thì "N khoản đến hạn" vàng); mỗi dòng chỉ còn tag đỏ **"Thiếu X"** (`buildPlannedShortfalls`), ngày dự kiến DD/MM ở dòng phụ (đã tới ngày: chữ màu cảnh báo "Đến hạn DD/MM"); nút **Xác nhận** khi tới ngày; menu "⋯": **"Chuyển tiền vào"** (khi thiếu; form chuyển tiền điền sẵn nguồn nhận + số thiếu) / Sửa / Hủy; bấm dòng để sửa (plan 25).
- Trang nguồn tiền: dòng nhỏ "Giữ chỗ chi dự kiến X · dự kiến còn Y" dưới số dư / dư nợ (Y đỏ khi âm).
- Dashboard "Cần chú ý": chip "<tên> <ngày> đang thiếu X" cho khoản PENDING thiếu tiền còn ≤ 7 ngày (gồm khoản đã tới hạn chưa xác nhận), nút "Chuyển tiền vào" ([dashboard-assets-cards.md](dashboard-assets-cards.md)).
- Hook `usePlannedExpenses` (query key `PLANNED_EXPENSES`): mọi mutation làm mới nguồn tiền; xác nhận làm mới thêm chi tiêu + dashboard. Form chuyển tiền, `/scan-pay` và dashboard cũng đọc danh sách PENDING này.

Test: `src/server/__tests__/planned-expenses.test.ts` (service, cần Mongo in-memory), `planned-forecast.test.ts` (util thuần).
