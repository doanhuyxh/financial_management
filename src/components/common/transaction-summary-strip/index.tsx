import type { Dayjs } from "dayjs";
import Money, { type MoneyKind } from "@/components/common/money";
import type { IListSummary } from "@/libs/interfaces/ApiResponseData";
import { formatMoney } from "@/libs/utils/formatMoney";
import { cn } from "@/libs/shadcn/utils";

interface ITransactionSummaryStripProps {
    summary?: IListSummary;
    /** VD: "khoản chi", "khoản thu", "giao dịch" */
    unit: string;
    kind: MoneyKind;
    /** Khoảng ngày đang lọc: có đủ 2 đầu thì hiện trung bình / ngày */
    dateRange?: [Dayjs | null, Dayjs | null] | null;
    className?: string;
}

/** Dải tổng của toàn bộ kết quả lọc, đặt ngay trên danh sách giao dịch. */
export default function TransactionSummaryStrip({
    summary,
    unit,
    kind,
    dateRange,
    className,
}: ITransactionSummaryStripProps) {
    if (!summary) return null;
    const [from, to] = dateRange ?? [];
    const days = from && to ? to.startOf("day").diff(from.startOf("day"), "day") + 1 : 0;
    const signedValue = kind === "out" ? -summary.totalAmount : summary.totalAmount;

    return (
        <div
            className={cn(
                // Mobile (plan 25 P8): một dòng chữ phụ, không khung thẻ; từ md là dải có khung
                "flex flex-wrap items-baseline gap-x-4 gap-y-0.5 px-1 md:gap-x-5 md:gap-y-1 md:rounded-xl md:border md:border-border md:bg-card md:px-4 md:py-3",
                className,
            )}
        >
            <span className="text-xs text-muted-foreground">
                {summary.count.toLocaleString("vi-VN")} {unit}
                {days ? ` trong ${days} ngày` : ""}
            </span>
            <Money
                value={signedValue}
                kind={kind}
                signed={kind === "out" || kind === "in"}
                className="text-base font-bold md:text-lg"
            />
            {summary.totalFee ? (
                <span className="text-xs text-muted-foreground">
                    Phí: <Money value={summary.totalFee} kind="fee" />
                </span>
            ) : null}
            {days ? (
                <span className="money-value text-xs text-muted-foreground">
                    TB {formatMoney(summary.totalAmount / days)}/ngày
                </span>
            ) : null}
        </div>
    );
}
