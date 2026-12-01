"use client";

import Link from "next/link";
import PageHeader from "@/components/common/page-header";
import { ChevronRight, FilePlus2, FileText } from "lucide-react";
import EmptyState from "@/components/common/empty-state";
import LoadingOverlay from "@/components/common/loading-overlay";
import Money from "@/components/common/money";
import { Button } from "@/components/shadcn/ui/button";
import { useGetMonthlyReports } from "@/libs/hooks/customHooks/useMonthlyReports";
import { formatPercent } from "@/libs/utils/formatMoney";
import { formatDate } from "@/libs/utils/formatDate";
import {
    formatPeriodLabel,
    getCurrentMonthVN,
    getPreviousMonthVN,
    reportUrl,
    toPeriodKey,
} from "@/libs/utils/reportPeriod";

/** Danh sách báo cáo tháng đã chốt + lối vào chốt tháng vừa qua / xem trước tháng này. */
export default function ReportsComponent() {
    const { data, isLoading } = useGetMonthlyReports();
    const reports = data?.data ?? [];
    const previous = getPreviousMonthVN();
    const current = getCurrentMonthVN();
    const previousClosed = reports.some((item) => toPeriodKey(item) === toPeriodKey(previous));

    return (
        <div className="flex flex-col gap-4">
            <PageHeader
                title="Báo cáo tài chính tháng"
                description="Chốt bức tranh tài chính mỗi tháng. Số liệu được lưu lại, sửa giao dịch sau đó không làm đổi báo cáo."
            />

            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-4">
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                        {previousClosed
                            ? `Tháng ${formatPeriodLabel(previous)} đã chốt`
                            : `Chưa chốt báo cáo tháng ${formatPeriodLabel(previous)}`}
                    </p>
                    <p className="text-xs text-muted-foreground">
                        Chốt vào đầu tháng để số dư cuối tháng chưa lẫn giao dịch tháng mới.
                    </p>
                </div>
                {previousClosed ? null : (
                    <Button asChild>
                        <Link href={reportUrl(previous)}>
                            <FilePlus2 data-icon="inline-start" />
                            Chốt tháng {formatPeriodLabel(previous)}
                        </Link>
                    </Button>
                )}
                <Button variant="outline" asChild>
                    <Link href={reportUrl(current)}>Xem trước tháng này</Link>
                </Button>
            </div>

            <LoadingOverlay loading={isLoading}>
                {reports.length === 0 ? (
                    <EmptyState icon={<FileText />} description="Chưa có báo cáo nào được chốt" />
                ) : (
                    <ul className="flex flex-col gap-2">
                        {reports.map((item) => (
                            <li key={item._id}>
                                <Link
                                    href={reportUrl(item)}
                                    // Plan 25 P10: 2 tầng — tháng + ngày chốt ở trên, 3 cột Thu | Chi | Tiết kiệm ở dưới
                                    className="flex flex-col gap-3 rounded-xl border border-border bg-card p-3 hover:bg-muted/50"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium">Tháng {formatPeriodLabel(item)}</p>
                                            <p className="text-xs text-muted-foreground">
                                                Chốt {formatDate(item.closedAt)}
                                                {item.revision > 1 ? ` · lần ${item.revision}` : ""}
                                            </p>
                                        </div>
                                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                                    </div>
                                    <dl className="grid grid-cols-3 gap-2 text-sm">
                                        <div className="flex min-w-0 flex-col gap-0.5">
                                            <dt className="text-xs text-muted-foreground">Thu</dt>
                                            <dd className="truncate font-medium">
                                                <Money value={item.income} kind="in" />
                                            </dd>
                                        </div>
                                        <div className="flex min-w-0 flex-col gap-0.5">
                                            <dt className="text-xs text-muted-foreground">Chi</dt>
                                            <dd className="truncate font-medium">
                                                <Money value={item.expense} />
                                            </dd>
                                        </div>
                                        <div className="flex min-w-0 flex-col gap-0.5">
                                            <dt className="text-xs text-muted-foreground">
                                                Tiết kiệm
                                                {item.savingsRate === null ? "" : ` · ${formatPercent(item.savingsRate)}`}
                                            </dt>
                                            <dd className="truncate font-medium">
                                                <Money value={item.net} kind={item.net < 0 ? "debt" : "neutral"} />
                                            </dd>
                                        </div>
                                    </dl>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </LoadingOverlay>
        </div>
    );
}
