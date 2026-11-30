"use client";

import { useMemo } from "react";
import { History, MoreHorizontal, QrCode } from "lucide-react";
import ActionMenu, { type IActionMenuItem } from "@/components/common/action-menu";
import type { IDataTableColumn } from "@/components/common/data-table";
import Money from "@/components/common/money";
import SortableTable from "@/components/common/sortable-table";
import { Button } from "@/components/shadcn/ui/button";
import { Progress } from "@/components/shadcn/ui/progress";
import { useSourcesOfMoneyContext } from "@/components/features/sources-of-money/context";
import CardFeeDetails from "@/components/features/sources-of-money/components/sources-of-money-table/components/card-fee-details";
import {
    SOURCES_OF_MONEY_TYPE_LABELS,
    SourcesOfMoneyType,
    type ISourcesOfMoneyData,
} from "@/libs/interfaces/sourcesOfMoneyData";
import { useRouter } from "next/navigation";
import { MENU_KEY } from "@/libs/constants/menuKey";
import { useIsMobile } from "@/libs/hooks/use-mobile";
import { cn } from "@/libs/shadcn/utils";
import { formatMoney } from "@/libs/utils/formatMoney";
import { getForecastAmount } from "@/libs/utils/plannedForecast";
import { maskAccountNumber } from "@/libs/utils/maskAccountNumber";
import { buildSourceHistoryUrl } from "@/libs/utils/sourceHistoryUrl";

const isCredit = (record: ISourcesOfMoneyData) => record.type === SourcesOfMoneyType.CREDIT_CARD;

/** "Ngân hàng · Techcombank ••••0345" */
function describeSource(record: ISourcesOfMoneyData) {
    const parts = [SOURCES_OF_MONEY_TYPE_LABELS[record.type]];
    if (record.bankAccount) {
        parts.push(
            `${record.bankAccount.bankName} ${maskAccountNumber(record.bankAccount.accountNumber)}`,
        );
    }
    return parts.join(" · ");
}

/**
 * Phần đang giữ chỗ cho chi dự kiến (chưa trừ vào số dư/dư nợ, không chặn chi tiêu) và số dư dự kiến
 * sau các khoản đó. Âm = tới ngày sẽ thiếu tiền.
 */
function ReservedNote({ record }: { record: ISourcesOfMoneyData }) {
    const reserved = record.reservedAmount ?? 0;
    if (reserved <= 0) return null;
    const forecast = getForecastAmount(record);
    return (
        <div className="money-value text-xs text-muted-foreground">
            Giữ chỗ chi dự kiến {formatMoney(reserved)} · dự kiến còn{" "}
            <span className={cn(forecast < 0 && "font-medium text-debt")}>{formatMoney(forecast)}</span>
        </div>
    );
}

function BalanceCell({ record }: { record: ISourcesOfMoneyData }) {
    if (!isCredit(record)) {
        return (
            <div className="leading-5">
                <Money value={record.balance} mutedZero className="font-semibold" />
                <ReservedNote record={record} />
            </div>
        );
    }
    const limit = record.creditDetails?.creditLimit ?? 0;
    const debt = record.creditDetails?.currentDebt ?? 0;
    const available = record.availableCreditLimit ?? Math.max(0, limit - debt);
    const usedPercent = limit ? Math.round((debt / limit) * 100) : 0;
    return (
        <div className="min-w-48 text-sm leading-5">
            <div className="flex items-baseline justify-between gap-3">
                {debt ? (
                    <span className="font-semibold">
                        {/* Plan 21 D: chỉ đỏ khi dùng ≥ 90% hạn mức */}
                        Nợ <Money value={debt} kind={usedPercent >= 90 ? "debt" : "neutral"} />
                    </span>
                ) : (
                    <span className="font-medium text-muted-foreground">Không dư nợ</span>
                )}
                <span className="money-value text-xs text-muted-foreground">
                    còn {formatMoney(available)}
                </span>
            </div>
            <Progress
                value={usedPercent}
                aria-label="Tỷ lệ dùng hạn mức"
                className={cn(
                    "my-1 h-1.5",
                    usedPercent >= 90
                        ? "[&>[data-slot=progress-indicator]]:bg-debt"
                        : "[&>[data-slot=progress-indicator]]:bg-credit",
                )}
            />
            <ReservedNote record={record} />
            <CardFeeDetails record={record} />
        </div>
    );
}

interface IGroupProps {
    title: string;
    items: ISourcesOfMoneyData[];
    /** Số nguồn 0 ₫ đang bị ẩn trong nhóm */
    hiddenCount?: number;
}

function SourceGroup({ title, items, hiddenCount = 0 }: IGroupProps) {
    const {
        isLoading,
        isReordering,
        canReorder,
        handleReorder,
        handleHideEmpty,
        openEditModal,
        openQr,
        handleDelete,
        openRollover,
    } = useSourcesOfMoneyContext();
    const isMobile = useIsMobile();
    const router = useRouter();

    const columns: IDataTableColumn<ISourcesOfMoneyData>[] = useMemo(() => {
        const hasQr = (record: ISourcesOfMoneyData) =>
            record.type === SourcesOfMoneyType.BANK && Boolean(record.bankAccount);

        // Đáo hạn chỉ có nghĩa khi thẻ còn dư nợ
        const canRollover = (record: ISourcesOfMoneyData) =>
            isCredit(record) && (record.creditDetails?.currentDebt ?? 0) > 0;

        const menuItems = (record: ISourcesOfMoneyData): IActionMenuItem[] => [
            ...(isMobile
                ? [
                      { key: "history", label: "Lịch sử giao dịch" },
                      ...(hasQr(record) ? [{ key: "qr", label: "Mã QR nhận tiền" }] : []),
                  ]
                : []),
            ...(canRollover(record)
                ? [
                      { key: "rollover", label: "Đáo hạn thẻ" },
                      { key: "journey", label: "Hành trình đáo hạn" },
                  ]
                : []),
            { key: "edit", label: "Sửa" },
            { key: "delete", label: "Xóa", danger: true },
        ];

        const onMenuClick = (record: ISourcesOfMoneyData, key: string) => {
            if (key === "history") router.push(buildSourceHistoryUrl(record._id));
            else if (key === "qr") openQr(record);
            else if (key === "rollover") openRollover(record._id);
            else if (key === "journey")
                router.push(`${MENU_KEY.ROLLOVER_JOURNEY}?cardId=${record._id}`);
            else if (key === "edit") openEditModal(record);
            else handleDelete(record);
        };

        const nameCell = (record: ISourcesOfMoneyData) => (
            <div className="min-w-0 leading-5">
                <div className="truncate font-medium">{record.name}</div>
                <div className="truncate text-xs text-muted-foreground">{describeSource(record)}</div>
            </div>
        );

        const actions = (record: ISourcesOfMoneyData) => (
            <div className="flex items-center justify-end gap-1">
                {!isMobile && hasQr(record) ? (
                    <Button type="button" variant="outline" size="sm" onClick={() => openQr(record)}>
                        <QrCode data-icon="inline-start" className="size-3.5" />
                        QR
                    </Button>
                ) : null}
                {!isMobile ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(buildSourceHistoryUrl(record._id))}
                    >
                        <History data-icon="inline-start" className="size-3.5" />
                        Lịch sử
                    </Button>
                ) : null}
                <ActionMenu items={menuItems(record)} onClick={(key) => onMenuClick(record, key)}>
                    <Button
                        type="button"
                        variant="ghost"
                        size={isMobile ? "icon" : "icon-sm"}
                        aria-label="Thao tác"
                        className={isMobile ? "size-10" : undefined}
                    >
                        <MoreHorizontal className="size-4" />
                    </Button>
                </ActionMenu>
            </div>
        );

        if (isMobile) {
            return [
                {
                    title: "Nguồn tiền",
                    key: "source",
                    render: (_value, record) => (
                        <div className="flex flex-col gap-1.5">
                            {nameCell(record)}
                            <BalanceCell record={record} />
                        </div>
                    ),
                },
                { title: "", key: "actions", width: 52, render: (_value, record) => actions(record) },
            ];
        }

        return [
            { title: "Tên", key: "name", width: "34%", render: (_value, record) => nameCell(record) },
            {
                title: "Số dư / Hạn mức",
                key: "balance",
                render: (_value, record) => <BalanceCell record={record} />,
            },
            { title: "", key: "actions", width: 200, render: (_value, record) => actions(record) },
        ];
    }, [isMobile, openEditModal, openQr, handleDelete, openRollover, router]);

    if (!isLoading && items.length === 0 && hiddenCount === 0) return null;

    return (
        <section className="flex flex-col gap-2">
            <h2 className="flex items-baseline gap-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {title}
                <span className="font-normal normal-case">· {items.length}</span>
            </h2>
            <div className="overflow-hidden rounded-xl border border-border bg-card">
                <SortableTable<ISourcesOfMoneyData>
                    items={items}
                    columns={columns}
                    size={isMobile ? "small" : "middle"}
                    loading={isLoading || isReordering}
                    onReorder={handleReorder}
                    reorderDisabled={!canReorder}
                    showHeader={!isMobile}
                />
                {hiddenCount > 0 ? (
                    <div className="border-t border-dashed border-border px-4 py-2.5 text-sm text-muted-foreground">
                        {hiddenCount} nguồn đang 0 ₫ đã ẩn ·{" "}
                        <button
                            type="button"
                            className="cursor-pointer font-medium text-accent-text hover:underline"
                            onClick={() => handleHideEmpty(false)}
                        >
                            Hiện
                        </button>
                    </div>
                ) : null}
            </div>
        </section>
    );
}

/** Nguồn tiền chia 2 nhóm: tiền (ngân hàng, ví, tiền mặt, khác) và thẻ tín dụng / trả sau. */
export default function SourcesOfMoneyTable() {
    const { items, hiddenCount } = useSourcesOfMoneyContext();
    const cashItems = items.filter((item) => !isCredit(item));
    const creditItems = items.filter(isCredit);

    return (
        <div className="flex flex-col gap-5">
            <SourceGroup
                title="Ngân hàng, ví & tiền mặt"
                items={cashItems}
                hiddenCount={hiddenCount}
            />
            <SourceGroup title="Thẻ tín dụng & trả sau" items={creditItems} />
        </div>
    );
}
