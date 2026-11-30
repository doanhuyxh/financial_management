"use client";

import { TriangleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/shadcn/ui/alert";
import type { IPlannedExpensesData } from "@/libs/interfaces/plannedExpensesData";
import type { ISpendImpact } from "@/libs/utils/plannedForecast";
import { formatDate } from "@/libs/utils/formatDate";
import { formatMoney } from "@/libs/utils/formatMoney";

type Impact = ISpendImpact<IPlannedExpensesData>;

function plannedName(item: IPlannedExpensesData) {
    const category = typeof item.categoryId === "string" ? null : item.categoryId;
    return item.note?.trim() || category?.name || "Chi dự kiến";
}

/** Một câu mô tả tác động, dùng chung cho cảnh báo trong form và hộp thoại xác nhận. */
export function describeSpendImpact(impact: Impact) {
    const first = impact.shortItems[0];
    const target = first
        ? `${plannedName(first.item)} (${formatDate(first.item.plannedAt)})${
              impact.shortItems.length > 1 ? ` và ${impact.shortItems.length - 1} khoản khác` : ""
          }`
        : "chi dự kiến";
    return `Khoản này lấn vào ${formatMoney(impact.reserved)} đang giữ cho ${target}. Sau khi chi còn ${formatMoney(
        impact.spendableAfter,
    )}, dự kiến thiếu ${formatMoney(-impact.forecastAfter)}.`;
}

/**
 * Cảnh báo (không chặn) khi khoản chi / chuyển đi lấn vào tiền đang giữ cho chi dự kiến:
 * giữ chỗ mềm, vẫn ghi được, chỉ báo số dư dự kiến âm và khoản nào sẽ thiếu.
 */
export default function PlannedShortfallAlert({ impact }: { impact: Impact | null }) {
    if (!impact) return null;
    return (
        <Alert className="border-warn/40 bg-warn-soft text-warn">
            <TriangleAlert />
            <AlertTitle>Lấn vào tiền đang giữ cho chi dự kiến</AlertTitle>
            <AlertDescription className="money-value">
                {describeSpendImpact(impact)} Vẫn ghi được; nhớ nạp thêm hoặc sửa chi dự kiến trước ngày chi.
            </AlertDescription>
        </Alert>
    );
}
