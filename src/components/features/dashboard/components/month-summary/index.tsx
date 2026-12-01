"use client";

import { useMemo } from "react";
import { ArrowDownLeft, ArrowUpRight, ChevronLeft, ChevronRight, PiggyBank, Scale } from "lucide-react";
import { Button } from "@/components/shadcn/ui/button";
import DatePicker from "@/components/common/date-picker";
import Tag from "@/components/common/tag";
import { Skeleton } from "@/components/shadcn/ui/skeleton";
import { Spinner } from "@/components/shadcn/ui/spinner";
import { useDashboardContext } from "@/components/features/dashboard/context";
import StatTile from "@/components/common/stat-tile";
import ChangeText from "@/components/features/dashboard/components/month-summary/components/change-text";
import { formatMoney, formatPercent } from "@/libs/utils/formatMoney";

/** % thay đổi; null khi kỳ so sánh bằng 0 (không so được). */
function getChangeRatio(current: number, previous: number | undefined) {
    if (!previous) return null;
    return (current - previous) / Math.abs(previous);
}

/**
 * Thu / chi / ròng / tỷ lệ tiết kiệm của tháng đang chọn.
 * Tháng đang chạy so với cùng kỳ tháng trước (ngày 1 → cùng ngày); tháng đã qua so với cả tháng trước.
 */
export default function MonthSummary() {
    const {
        monthValue,
        summary,
        isLoading,
        cashflow,
        isCashflowLoading,
        handleChangeMonth,
    } = useDashboardContext();

    const samePeriod = cashflow?.samePeriodPrevious ?? null;
    const compare = samePeriod ?? cashflow?.previous ?? undefined;
    const prevMonth = monthValue.subtract(1, "month");
    const compareLabel = samePeriod
        ? `cùng kỳ (01–${String(samePeriod.toDay).padStart(2, "0")}/${prevMonth.format("MM")})`
        : "tháng trước";

    const extra = useMemo(() => {
        if (!summary || !cashflow) return null;
        const days = cashflow.period.daysElapsed;
        const peakDay = summary.byDay.reduce<(typeof summary.byDay)[number] | null>(
            (peak, item) => (item.total > (peak?.total ?? 0) ? item : peak),
            null,
        );
        return {
            avgPerDay: days ? cashflow.totalExpense / days : 0,
            peakDay,
        };
    }, [summary, cashflow]);

    const money = (value: number | undefined) =>
        isCashflowLoading || value === undefined ? (
            <Skeleton className="skeleton-shimmer h-6 w-28 animate-none" />
        ) : (
            formatMoney(value)
        );

    const net = cashflow?.net ?? 0;
    const savingsRate = cashflow?.savingsRate ?? null;

    let subtitle = "";
    if (cashflow) {
        const { daysElapsed, daysInMonth, isCurrentMonth } = cashflow.period;
        subtitle = isCurrentMonth
            ? `Đã qua ${daysElapsed}/${daysInMonth} ngày · so với ${compareLabel}`
            : "So với cả tháng trước";
    }

    return (
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
            {/*
             * Plan 25 P4: đổi tháng bằng ‹ › (ô chọn tháng ở giữa để nhảy xa), không viền hồng.
             * Mobile: hàng đổi tháng thay cho tiêu đề (tiêu đề chỉ còn cho trình đọc màn hình).
             */}
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <div className="order-2 min-w-0 sm:order-1">
                    <h2 className="max-sm:sr-only text-title">Tháng {monthValue.format("MM/YYYY")}</h2>
                    <p className="text-caption text-muted-foreground">{subtitle || " "}</p>
                </div>
                <div className="order-1 flex w-full items-center gap-1.5 sm:order-2 sm:w-auto">
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Tháng trước"
                        onClick={() => handleChangeMonth(monthValue.subtract(1, "month"))}
                    >
                        <ChevronLeft />
                    </Button>
                    <DatePicker
                        picker="month"
                        value={monthValue}
                        onChange={handleChangeMonth}
                        format="MM/YYYY"
                        allowClear={false}
                        aria-label="Chọn tháng"
                        className="flex-1 font-semibold sm:w-28 sm:flex-none max-sm:[&>span]:text-center"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label="Tháng sau"
                        onClick={() => handleChangeMonth(monthValue.add(1, "month"))}
                    >
                        <ChevronRight />
                    </Button>
                    {isLoading || isCashflowLoading ? <Spinner className="shrink-0 text-primary" /> : null}
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <StatTile
                    label="Thu nhập"
                    icon={<ArrowDownLeft className="size-4 text-money-in" />}
                    value={money(cashflow?.totalIncome)}
                    description={
                        cashflow ? (
                            <ChangeText
                                ratio={getChangeRatio(cashflow.totalIncome, compare?.totalIncome)}
                                higherIsBetter
                                compareLabel={compareLabel}
                            />
                        ) : null
                    }
                />
                <StatTile
                    label="Chi tiêu"
                    icon={<ArrowUpRight className="size-4 text-money-out" />}
                    value={money(cashflow?.totalExpense)}
                    description={
                        cashflow ? (
                            <ChangeText
                                ratio={getChangeRatio(cashflow.totalExpense, compare?.totalExpense)}
                                higherIsBetter={false}
                                compareLabel={compareLabel}
                            />
                        ) : null
                    }
                />
                <StatTile
                    label="Dòng tiền ròng"
                    icon={<Scale className="size-4 text-muted-foreground" />}
                    value={money(cashflow?.net)}
                    // Số lớn trung tính (plan 21); chỉ tô khi âm
                    valueClassName={net < 0 ? "text-debt" : undefined}
                    description={
                        extra ? (
                            <>
                                TB chi <span className="money-value">{formatMoney(extra.avgPerDay)}</span>/ngày
                                {extra.peakDay ? (
                                    <>
                                        {" · "}nhiều nhất {extra.peakDay.label}/
                                        {monthValue.format("MM")}
                                    </>
                                ) : null}
                            </>
                        ) : null
                    }
                />
                <StatTile
                    label="Tỷ lệ tiết kiệm"
                    icon={<PiggyBank className="size-4 text-muted-foreground" />}
                    value={
                        isCashflowLoading || !cashflow ? (
                            <Skeleton className="skeleton-shimmer h-6 w-28 animate-none" />
                        ) : savingsRate === null ? (
                            "—"
                        ) : (
                            formatPercent(savingsRate)
                        )
                    }
                    valueClassName={(savingsRate ?? 0) < 0 ? "text-warn" : undefined}
                    description={
                        savingsRate === null ? (
                            "Chưa có thu nhập trong tháng"
                        ) : savingsRate < 0 ? (
                            <span className="flex flex-wrap items-center gap-1">
                                Chi nhiều hơn thu
                                <Tag color="warning">Cảnh báo</Tag>
                            </span>
                        ) : (
                            <>
                                Tiết kiệm{" "}
                                <span className="money-value">{formatMoney(cashflow?.net ?? 0)}</span>
                                {" · "}trên{" "}
                                <span className="money-value">{formatMoney(cashflow?.totalIncome ?? 0)}</span>
                                {" thu nhập"}
                            </>
                        )
                    }
                />
            </div>
        </section>
    );
}
