export const MENU_KEY = {
    DASHBOARD: "/dashboard",
    SOURCES_OF_MONEY: "/sources-of-money",
    /** Lịch sử giao dịch một nguồn tiền: `/source-history/<id>` (xem libs/utils/sourceHistoryUrl) */
    SOURCE_HISTORY: "/source-history",
    CREDIT_CARD_COMPARE: "/credit-card-compare",
    /** So sánh lãi suất gửi tiết kiệm giữa các ngân hàng */
    DEPOSIT_RATE_COMPARE: "/deposit-rate-compare",
    /** Hành trình đáo hạn thẻ: `?cardId=` chọn thẻ */
    ROLLOVER_JOURNEY: "/rollover-journey",
    /** Chi tiêu / thu nhập / chuyển tiền: `?type=expense|income|transfer` (xem libs/utils/transactionsUrl) */
    TRANSACTIONS: "/transactions",
    /** Quét VietQR → ghi chi tiêu → mở app ngân hàng */
    SCAN_PAY: "/scan-pay",
    CATEGORIES: "/categories",
    /** Báo cáo tài chính tháng đã chốt: `/reports`, chi tiết `/reports/<yyyy-mm>` */
    REPORTS: "/reports",
    /** Khóa sổ + lịch sử sửa/xóa giao dịch */
    SETTINGS: "/settings",
}