import { SourcesOfMoneyType } from "@/libs/interfaces/sourcesOfMoneyData";

/**
 * Dự báo theo chi dự kiến (giữ chỗ mềm, `.claude/business/planned-expenses.md`). Dùng chung server + client.
 *
 * - Số còn chi được (`getSpendableAmount`): nguồn thường = số dư; thẻ = hạn mức − dư nợ. Đây là giới hạn
 *   THẬT của mọi khoản trừ tiền — giữ chỗ không chặn gì.
 * - Số dư dự kiến (`getForecastAmount`) = số còn chi được − tổng đang giữ cho chi dự kiến. Được phép âm:
 *   âm nghĩa là tới ngày sẽ thiếu tiền cho các khoản chi dự kiến.
 * - Khoản nào thiếu (`allocatePlanned`): trừ dần số còn chi được cho các khoản chờ theo ngày dự kiến
 *   (sớm trước); khoản bị trừ quá thì thiếu phần vượt.
 */

export type ForecastSource = {
    _id?: string;
    type: SourcesOfMoneyType;
    balance?: number | null;
    reservedAmount?: number | null;
    creditDetails?: { creditLimit?: number | null; currentDebt?: number | null } | null;
};

type RefLike = string | { _id: string } | null | undefined;

export interface IForecastPlanned {
    _id: string;
    amount: number;
    plannedAt: string | Date;
    sourceOfMoneyId: RefLike;
    status?: string;
    createdAt?: string | Date;
}

export interface IPlannedAllocation<T extends IForecastPlanned = IForecastPlanned> {
    item: T;
    /** Phần của khoản này không còn tiền để chi (0 = đủ) */
    shortfall: number;
}

const PENDING = "PENDING";

function refId(ref: RefLike) {
    if (!ref) return "";
    return typeof ref === "string" ? ref : ref._id;
}

function time(value: string | Date | undefined) {
    return value ? new Date(value).getTime() : 0;
}

/** Số còn chi được thật: số dư (nguồn thường) hoặc hạn mức − dư nợ (thẻ). Có thể âm nếu dữ liệu lệch. */
export function getSpendableAmount(source: ForecastSource) {
    if (source.type === SourcesOfMoneyType.CREDIT_CARD) {
        return (source.creditDetails?.creditLimit ?? 0) - (source.creditDetails?.currentDebt ?? 0);
    }
    return source.balance ?? 0;
}

/** Số dư dự kiến sau mọi khoản chi dự kiến đang chờ: số còn chi được − đang giữ. Có thể âm. */
export function getForecastAmount(source: ForecastSource) {
    return getSpendableAmount(source) - (source.reservedAmount ?? 0);
}

/** Các khoản đang chờ của một nguồn, theo ngày dự kiến tăng dần. */
export function pendingOfSource<T extends IForecastPlanned>(sourceId: string, planned: readonly T[]) {
    return planned
        .filter((item) => (item.status ?? PENDING) === PENDING && refId(item.sourceOfMoneyId) === sourceId)
        .sort(
            (a, b) =>
                time(a.plannedAt) - time(b.plannedAt) || time(a.createdAt) - time(b.createdAt),
        );
}

/**
 * Phân bổ số còn chi được (trừ `extraSpend` nếu đang tính trước một khoản chi) cho các khoản chờ
 * của nguồn, sớm trước.
 */
export function allocatePlanned<T extends IForecastPlanned>(
    source: ForecastSource & { _id: string },
    planned: readonly T[],
    extraSpend = 0,
): IPlannedAllocation<T>[] {
    const room = Math.max(0, getSpendableAmount(source) - extraSpend);
    let used = 0;
    return pendingOfSource(source._id, planned).map((item) => {
        used += item.amount;
        const shortfall = Math.min(item.amount, Math.max(0, used - room));
        return { item, shortfall };
    });
}

/** id khoản chi dự kiến → số tiền thiếu (chỉ khoản thiếu > 0), trên mọi nguồn. */
export function buildPlannedShortfalls<T extends IForecastPlanned>(
    sources: readonly (ForecastSource & { _id: string })[],
    planned: readonly T[],
) {
    const result = new Map<string, number>();
    for (const source of sources) {
        for (const { item, shortfall } of allocatePlanned(source, planned)) {
            if (shortfall > 0) result.set(item._id, shortfall);
        }
    }
    return result;
}

export interface ISpendImpact<T extends IForecastPlanned = IForecastPlanned> {
    reserved: number;
    /** Số còn chi được sau khoản này */
    spendableAfter: number;
    /** Số dư dự kiến sau khoản này (âm) */
    forecastAfter: number;
    /** Các khoản chi dự kiến sẽ thiếu tiền, sớm trước */
    shortItems: IPlannedAllocation<T>[];
}

/**
 * Tác động của việc trừ `spend` khỏi nguồn lên các khoản chi dự kiến. Chỉ trả khi khoản này lấn vào phần
 * đang giữ (số dư dự kiến sau khi chi âm) nhưng vẫn trong số còn chi được thật; ngoài ra trả null
 * (không có giữ chỗ, hoặc vượt số dư thật — server sẽ từ chối với lỗi riêng).
 * `spend` là phần trừ THÊM (sửa trên cùng nguồn thì truyền chênh lệch).
 */
export function getSpendImpact<T extends IForecastPlanned>(
    source: (ForecastSource & { _id: string }) | null | undefined,
    planned: readonly T[],
    spend: number,
): ISpendImpact<T> | null {
    if (!source || !(spend > 0)) return null;
    const reserved = source.reservedAmount ?? 0;
    if (reserved <= 0) return null;
    const spendable = getSpendableAmount(source);
    if (spend > spendable) return null;
    const forecastAfter = spendable - spend - reserved;
    if (forecastAfter >= 0) return null;
    return {
        reserved,
        spendableAfter: spendable - spend,
        forecastAfter,
        shortItems: allocatePlanned(source, planned, spend).filter((entry) => entry.shortfall > 0),
    };
}
