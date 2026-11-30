/**
 * Màu ổn định cho danh mục / nguồn tiền trong biểu đồ và danh sách: cùng một id luôn ra cùng một màu,
 * không phụ thuộc thứ tự hay tháng đang xem.
 *
 * 8 màu dịu, thứ tự cố định (Ăn uống, Di chuyển, Hóa đơn, Mua sắm, Tiết kiệm, Giải trí, Nhà cửa, Sức khỏe).
 * Thứ tự đã kiểm tra mù màu cho từng cặp đứng cạnh nhau, kể cả cặp cuối–đầu khi vòng quanh biểu đồ tròn,
 * nên đừng đổi chỗ. Mỗi màu có một bản cho nền tối (cùng chỉ số) sáng hơn một chút để nổi trên nền than.
 * Màu lưu trong DB luôn là bản sáng; bản tối chỉ được đổi lúc hiển thị (getCategoryColor(..., isDark)).
 * Vài màu sáng chỉ đạt ~2.6:1 trên nền trắng: dùng cho lát biểu đồ / icon kèm tên, không dùng cho chữ.
 */
export const CATEGORY_PALETTE = [
    "#e0844a", // Ăn uống — cam mơ
    "#4c8fd6", // Di chuyển — xanh trời
    "#c99a1e", // Hóa đơn — vàng mù tạt
    "#d2689a", // Mua sắm — hồng
    "#7a9a2e", // Tiết kiệm — xanh ô liu
    "#8e6fd8", // Giải trí — oải hương
    "#b8733c", // Nhà cửa — nâu đất
    "#2fa59a", // Sức khỏe — xanh ngọc
] as const;

/** Bản cho chế độ tối, cùng chỉ số với CATEGORY_PALETTE. */
export const CATEGORY_PALETTE_DARK = [
    "#d8834f",
    "#629fe1",
    "#bf942b",
    "#d976a4",
    "#8aa94a",
    "#9c81e2",
    "#c58453",
    "#3bb0a3",
] as const;

/** Màu cho nhóm "Khác" / "Không xác định". */
export const OTHER_COLOR = "#a8a39a";

/**
 * Màu của bảng 10 màu cũ mà người dùng có thể đã lưu vào danh mục: hiển thị bằng màu gần nhất trong bảng mới
 * để mọi danh mục cùng một tông. Không sửa dữ liệu trong DB.
 */
const LEGACY_COLORS: Record<string, string> = {
    "#2563eb": "#4c8fd6",
    "#0891b2": "#4c8fd6",
    "#0d9488": "#2fa59a",
    "#059669": "#2fa59a",
    "#9333ea": "#8e6fd8",
    "#4f46e5": "#8e6fd8",
    "#ca8a04": "#c99a1e",
    "#db2777": "#d2689a",
    "#65a30d": "#7a9a2e",
    "#c2410c": "#b8733c",
    "#a8a29e": OTHER_COLOR,
};

function hashString(value: string) {
    let hash = 0;
    for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) | 0;
    }
    return Math.abs(hash);
}

/** Đổi một màu của bảng (bản sáng) sang bản tối; màu tự chọn ngoài bảng giữ nguyên. */
export function toThemeColor(color: string, isDark: boolean) {
    const normalized = LEGACY_COLORS[color.toLowerCase()] ?? color;
    if (!isDark) return normalized;
    const index = (CATEGORY_PALETTE as readonly string[]).indexOf(normalized.toLowerCase());
    return index === -1 ? normalized : CATEGORY_PALETTE_DARK[index];
}

/**
 * `color` do người dùng chọn (nếu có) được ưu tiên; không có thì băm `id` vào bảng màu.
 * Truyền `isDark` (useIsDarkMode) để nhận bản màu cho nền tối.
 */
export function getCategoryColor(id: string | null | undefined, color?: string | null, isDark = false) {
    if (color) return toThemeColor(color, isDark);
    if (!id) return OTHER_COLOR;
    return toThemeColor(CATEGORY_PALETTE[hashString(id) % CATEGORY_PALETTE.length], isDark);
}
