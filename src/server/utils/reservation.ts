import SourcesOfMoneyModel from "@/server/models/sources-of-money.model";
import { SourcesOfMoneyType } from "@/libs/interfaces/sourcesOfMoneyData";
import { formatMoney } from "@/libs/utils/formatMoney";
import { getForecastAmount, getSpendableAmount } from "@/libs/utils/plannedForecast";

/**
 * Giữ chỗ MỀM cho chi dự kiến (`SourceOfMoney.reservedAmount`), quyết định của user 30/11/2026.
 * Giữ chỗ chỉ là dự báo: số dư/dư nợ chưa đổi và giữ chỗ KHÔNG chặn khoản trừ tiền nào.
 * Chi tiêu / chuyển tiền đi chỉ bị chặn bởi số dư thật (nguồn thường) hoặc hạn mức thật (thẻ):
 * - nguồn thường: balance ≥ amount
 * - thẻ: currentDebt + amount ≤ creditLimit
 * Lấn vào phần đang giữ thì vẫn ghi được; "số dư dự kiến" (số còn chi được − đang giữ) có thể âm,
 * client cảnh báo + hỏi xác nhận, response kèm `reservationWarning` (agent MCP đọc được).
 * Điều kiện nằm trong filter của `findOneAndUpdate` để request đồng thời không vượt. Dữ liệu cũ thiếu trường coi là 0.
 */
const EPSILON = 0.0001;

/** Filter: nguồn thường còn đủ số dư thật để trừ `amount`. */
export function spendableBalanceFilter(amount: number) {
    return { balance: { $gte: amount - EPSILON } };
}

/** Filter: thẻ còn đủ hạn mức thật để tăng dư nợ thêm `amount`. */
export function spendableCreditFilter(amount: number) {
    return {
        $expr: {
            $lte: [
                { $add: [{ $ifNull: ["$creditDetails.currentDebt", 0] }, amount] },
                { $add: [{ $ifNull: ["$creditDetails.creditLimit", 0] }, EPSILON] },
            ],
        },
    };
}

type ReservableSource = {
    type: SourcesOfMoneyType;
    balance?: number | null;
    reservedAmount?: number | null;
    creditDetails?: { creditLimit?: number | null; currentDebt?: number | null } | null;
};

export function getReserved(source: ReservableSource) {
    return source.reservedAmount ?? 0;
}

/** Thông báo khi số dư / hạn mức thật không đủ để trừ (giữ chỗ không bao giờ là lý do). */
export function insufficientMessage(source: ReservableSource) {
    return source.type === SourcesOfMoneyType.CREDIT_CARD
        ? "Vượt hạn mức tín dụng còn lại"
        : "Số dư nguồn tiền không đủ";
}

/**
 * Cảnh báo sau khi trừ tiền: còn giữ chỗ chi dự kiến mà số dư dự kiến âm. Null khi không cần báo.
 * `source` là bản SAU khi ghi.
 */
export function reservationWarningOf(source: ReservableSource & { name?: string | null }) {
    const reserved = getReserved(source);
    if (reserved <= 0) return null;
    const forecast = getForecastAmount(source);
    if (forecast >= 0) return null;
    const what = source.type === SourcesOfMoneyType.CREDIT_CARD ? "hạn mức" : "số dư";
    const name = source.name ? ` "${source.name}"` : "";
    return `Nguồn${name} đang giữ ${formatMoney(reserved)} cho chi dự kiến nhưng chỉ còn ${formatMoney(
        Math.max(0, getSpendableAmount(source)),
    )} ${what}: dự kiến thiếu ${formatMoney(-forecast)}. Cần nạp thêm hoặc sửa/hủy chi dự kiến trước ngày chi.`;
}

/** Đọc lại nguồn sau khi ghi và trả cảnh báo giữ chỗ (null nếu không có / không đọc được). */
export async function getReservationWarning(userId: string, sourceId: unknown) {
    try {
        const source = await SourcesOfMoneyModel.findOne({ _id: sourceId, userId })
            .select("name type balance reservedAmount creditDetails.creditLimit creditDetails.currentDebt")
            .lean<ReservableSource & { name?: string }>();
        return source ? reservationWarningOf(source) : null;
    } catch (error) {
        console.warn("Không đọc được cảnh báo giữ chỗ", error);
        return null;
    }
}

/**
 * Giữ chỗ `amount` trên nguồn. Giữ chỗ mềm: không kiểm số dư / hạn mức (được giữ nhiều hơn số đang có,
 * số dư dự kiến âm). Nguồn đã lưu trữ thì không giữ chỗ được. Lỗi thì throw với thông báo cho người dùng.
 */
export async function reserveOnSource(userId: string, sourceId: string, amount: number) {
    const updated = await SourcesOfMoneyModel.findOneAndUpdate(
        { _id: sourceId, userId, archivedAt: null },
        { $inc: { reservedAmount: amount } },
        { returnDocument: "after" },
    );
    if (!updated) {
        const exists = await SourcesOfMoneyModel.exists({ _id: sourceId, userId });
        throw new Error(exists ? "Nguồn tiền đã bị xóa" : "Không tìm thấy nguồn tiền");
    }
    return updated;
}

/**
 * Bỏ giữ chỗ `amount` (hủy, sửa, rollback). Không bao giờ xuống dưới 0 (dữ liệu lệch thì kẹp về 0
 * thay vì kẹt khoản dự kiến). Nguồn không còn thì bỏ qua.
 */
export async function releaseOnSource(userId: string, sourceId: string, amount: number) {
    return SourcesOfMoneyModel.findOneAndUpdate(
        { _id: sourceId, userId },
        [
            {
                $set: {
                    reservedAmount: {
                        $max: [0, { $subtract: [{ $ifNull: ["$reservedAmount", 0] }, amount] }],
                    },
                },
            },
        ],
        { returnDocument: "after", updatePipeline: true },
    );
}
