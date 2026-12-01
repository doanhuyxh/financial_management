"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import dayjs from "dayjs";
import { CalendarClock } from "lucide-react";
import type { IActionMenuItem } from "@/components/common/action-menu";
import Money from "@/components/common/money";
import Tag from "@/components/common/tag";
import TransactionRow from "@/components/common/grouped-transaction-list/components/transaction-row";
import { Button } from "@/components/shadcn/ui/button";
import { useExpensesContext } from "@/components/features/expenses/context";
import { getExpenseCategory, getExpenseSource } from "@/components/features/expenses/utils";
import { getCategoryColor } from "@/libs/utils/categoryColor";
import { useIsDarkMode } from "@/libs/hooks/useIsDarkMode";
import type { IPlannedExpensesData } from "@/libs/interfaces/plannedExpensesData";
import { useGetSourcesOfMoney } from "@/libs/hooks/customHooks/useSourcesOfMoney";
import { buildPlannedShortfalls } from "@/libs/utils/plannedForecast";
import { buildTransactionsUrl } from "@/libs/utils/transactionsUrl";
import { formatMoney } from "@/libs/utils/formatMoney";
import { getRefId } from "@/components/features/expenses/utils";

const ROW_ACTIONS: IActionMenuItem[] = [
    { key: "edit", label: "Sửa" },
    { key: "cancel", label: "Hủy khoản này", danger: true },
];

function isDue(record: IPlannedExpensesData) {
    return !dayjs(record.plannedAt).isAfter(dayjs(), "day");
}

/**
 * Khoản chi dự kiến đang giữ chỗ tiền (giữ chỗ mềm). Tới ngày thì hiện nút Xác nhận (thành chi tiêu);
 * Hủy được bất cứ lúc nào. Khoản nào nguồn không còn đủ tiền (trừ dần theo ngày, sớm trước) thì gắn
 * "Thiếu X" + nút "Chuyển tiền vào". Ẩn khi không có khoản nào.
 */
export default function PlannedExpensesPanel() {
    const isDark = useIsDarkMode();
    const router = useRouter();
    const { plannedItems, openEditPlanned, handleConfirmPlanned, handleCancelPlanned } =
        useExpensesContext();
    const { data: sourcesData } = useGetSourcesOfMoney({ page: 1, limit: 100 });
    const sources = sourcesData?.data?.items;
    const shortfalls = useMemo(
        () => buildPlannedShortfalls(sources ?? [], plannedItems),
        [sources, plannedItems],
    );

    if (plannedItems.length === 0) return null;
    const total = plannedItems.reduce((sum, item) => sum + item.amount, 0);
    const dueCount = plannedItems.filter(isDue).length;
    const shortCount = shortfalls.size;

    // Nạp thêm vào nguồn của khoản thiếu: mở form chuyển tiền điền sẵn nguồn nhận và số còn thiếu
    const fundSource = (record: IPlannedExpensesData, amount: number) => {
        router.push(
            buildTransactionsUrl("transfer", {
                action: "create",
                toSourceId: getRefId(record.sourceOfMoneyId),
                amount: Math.round(amount),
            }),
        );
    };

    return (
        <section className="rounded-xl border bg-card">
            <header className="flex flex-wrap items-center gap-2 border-b px-4 py-3">
                <CalendarClock className="size-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold">Chi dự kiến</h2>
                {/* Plan 25 P9: một badge tổng hợp mức cao nhất (thiếu tiền > đến hạn) */}
                {shortCount > 0 ? (
                    <Tag tone="danger">{shortCount} khoản thiếu tiền</Tag>
                ) : dueCount > 0 ? (
                    <Tag tone="warn">{dueCount} khoản đến hạn</Tag>
                ) : null}
                <span className="ml-auto text-sm text-muted-foreground">
                    Đang giữ chỗ <Money value={total} kind="out" />
                </span>
            </header>
            <div className="divide-y">
                {plannedItems.map((record) => {
                    const category = getExpenseCategory(record);
                    const source = getExpenseSource(record);
                    const name = category?.name ?? "—";
                    const due = isDue(record);
                    const shortfall = shortfalls.get(record._id) ?? 0;
                    return (
                        // Mobile: nút Xác nhận xuống dòng riêng, nếu không tên danh mục bị số tiền đè lên
                        <div key={record._id} className="flex flex-col pr-3 sm:flex-row sm:items-center sm:gap-2">
                            <div className="min-w-0 sm:flex-1">
                                <TransactionRow
                                    color={getCategoryColor(category?._id, category?.color, isDark)}
                                    icon={category?.icon || name.charAt(0).toUpperCase()}
                                    // Plan 25 P9: dòng chỉ còn tối đa 1 badge (thiếu tiền); ngày đến hạn là chữ màu cảnh báo
                                    title={
                                        <>
                                            <span className="truncate">{name}</span>
                                            {shortfall > 0 ? (
                                                <Tag tone="danger">
                                                    <span className="money-value">Thiếu {formatMoney(shortfall)}</span>
                                                </Tag>
                                            ) : null}
                                        </>
                                    }
                                    subtitle={
                                        <>
                                            <span className={due ? "font-medium text-warn" : undefined}>
                                                {/* Ngày ngắn DD/MM để không bị cắt trên mobile */}
                                                {due ? "Đến hạn " : ""}
                                                {dayjs(record.plannedAt).format("DD/MM")}
                                            </span>
                                            {[source?.name, record.note].filter(Boolean).map((part) => ` · ${part}`).join("")}
                                        </>
                                    }
                                    columns={[source?.name, record.note]}
                                    amount={<Money value={-record.amount} kind="out" signed />}
                                    onClick={() => openEditPlanned(record)}
                                    actions={
                                        shortfall > 0
                                            ? [{ key: "fund", label: "Chuyển tiền vào" }, ...ROW_ACTIONS]
                                            : ROW_ACTIONS
                                    }
                                    onAction={(key) => {
                                        if (key === "fund") fundSource(record, shortfall);
                                        else if (key === "edit") openEditPlanned(record);
                                        else handleCancelPlanned(record);
                                    }}
                                />
                            </div>
                            {due ? (
                                // "Chuyển tiền vào" nằm trong menu "⋯" của dòng; ngoài chỉ còn Xác nhận
                                <div className="mb-2.5 flex self-end sm:mb-0 sm:self-auto">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant={shortfall > 0 ? "outline" : "default"}
                                        onClick={() => handleConfirmPlanned(record)}
                                    >
                                        Xác nhận
                                    </Button>
                                </div>
                            ) : null}
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
