# UI — màu, số tiền, nút, modal

> Component, feature module, hook, đặt tên: [conventions.md](conventions.md).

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
