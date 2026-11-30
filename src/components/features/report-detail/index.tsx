"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Printer, RefreshCw, Share2, TriangleAlert } from "lucide-react";
import EmptyState from "@/components/common/empty-state";
import MonthlyReportView from "@/components/common/monthly-report-view";
import Tag from "@/components/common/tag";
import ReportShareModal from "@/components/features/report-detail/components/report-share-modal";
import { Alert, AlertDescription, AlertTitle } from "@/components/shadcn/ui/alert";
import { Button } from "@/components/shadcn/ui/button";
import { Spinner } from "@/components/shadcn/ui/spinner";
import { Textarea } from "@/components/shadcn/ui/textarea";
import { MENU_KEY } from "@/libs/constants/menuKey";
import {
    useCloseMonthlyReport,
    useGetMonthlyReport,
    useGetMonthlyReportPreview,
    useGetMonthlyReports,
    useUpdateReportReflection,
} from "@/libs/hooks/customHooks/useMonthlyReports";
import { useAppFeedback } from "@/libs/hooks/useAppFeedback";
import { REPORT_NOTE_MAX_LENGTH } from "@/libs/interfaces/monthlyReportsData";
import { formatDate } from "@/libs/utils/formatDate";
import { formatPeriodLabel, isPeriodEnded, parseReportPeriod } from "@/libs/utils/reportPeriod";

function errorMessage(error: unknown, fallback: string) {
    if (error && typeof error === "object" && "message" in error) {
        return String((error as { message?: string }).message);
    }
    return fallback;
}

/** Trang `/reports/<yyyy-mm>`: báo cáo đã chốt, hoặc bản xem trước + nút chốt nếu tháng chưa chốt. */
export default function ReportDetailComponent() {
    const params = useParams<{ period: string }>();
    const period = parseReportPeriod(params?.period);
    const { notification, modal } = useAppFeedback();

    const { data: listResponse, isLoading: isListLoading } = useGetMonthlyReports();
    const closedItem = period
        ? listResponse?.data?.find((item) => item.year === period.year && item.month === period.month)
        : undefined;

    const { data: reportResponse, isLoading: isReportLoading } = useGetMonthlyReport(closedItem?._id);
    const { data: previewResponse, isLoading: isPreviewLoading } = useGetMonthlyReportPreview(
        period?.year ?? 0,
        period?.month ?? 0,
        Boolean(period) && !isListLoading && !closedItem,
    );
    const { mutateAsync: closeReport, isPending: isClosing } = useCloseMonthlyReport();
    const { mutateAsync: saveReflection, isPending: isSavingNote } = useUpdateReportReflection(closedItem?._id);

    const report = reportResponse?.data;
    const preview = previewResponse?.data;

    const [note, setNote] = useState("");
    const [shareOpen, setShareOpen] = useState(false);
    useEffect(() => {
        setNote(report?.reflection.note ?? "");
    }, [report?._id, report?.reflection.note]);

    if (!period) {
        return <EmptyState description="Kỳ báo cáo không hợp lệ" />;
    }
    const label = formatPeriodLabel(period);
    const ended = isPeriodEnded(period);

    if (isListLoading || isReportLoading || isPreviewLoading) {
        return (
            <div className="flex justify-center py-20">
                <Spinner className="size-6 text-primary" />
            </div>
        );
    }

    const lockedThroughMonth = report?.ledgerLockedThroughMonth ?? preview?.ledgerLockedThroughMonth ?? false;
    const snapshot = report?.snapshot ?? preview?.snapshot;
    if (!snapshot) return <EmptyState description="Không dựng được báo cáo" />;

    const doClose = async () => {
        try {
            await closeReport({ year: period.year, month: period.month, note: closedItem ? undefined : note });
            notification.success({ title: closedItem ? "Đã chốt lại báo cáo" : "Đã chốt báo cáo tháng" });
        } catch (error) {
            notification.error({ title: errorMessage(error, "Chốt báo cáo thất bại") });
        }
    };

    const handleClose = () => {
        modal.confirm({
            title: closedItem ? `Chốt lại báo cáo tháng ${label}?` : `Chốt báo cáo tháng ${label}?`,
            content: (
                <div className="flex flex-col gap-2">
                    <p>Số liệu hiện tại sẽ được lưu thành báo cáo, sửa giao dịch sau đó không làm đổi báo cáo.</p>
                    {lockedThroughMonth ? null : (
                        <p className="text-warn">
                            Sổ chưa khóa tới hết tháng {label}: giao dịch cũ vẫn sửa, xóa được. Có thể khóa ở Cài đặt.
                        </p>
                    )}
                </div>
            ),
            okText: closedItem ? "Chốt lại" : "Chốt tháng",
            onOk: doClose,
        });
    };

    const handleSaveNote = async () => {
        try {
            await saveReflection({ note });
            notification.success({ title: "Đã lưu ghi chú" });
        } catch (error) {
            notification.error({ title: errorMessage(error, "Lưu ghi chú thất bại") });
        }
    };

    const mismatch = snapshot.integrity.mismatchCount > 0;

    return (
        <div className="flex flex-col gap-4 print:gap-2">
            <div className="flex flex-wrap items-center gap-2 print:hidden">
                <Button variant="ghost" size="sm" asChild>
                    <Link href={MENU_KEY.REPORTS}>
                        <ArrowLeft data-icon="inline-start" />
                        Báo cáo
                    </Link>
                </Button>
            </div>

            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-lg font-semibold">Báo cáo tháng {label}</h1>
                    <p className="flex flex-wrap items-center gap-1.5 text-sm text-muted-foreground">
                        {report ? (
                            <>
                                <Tag color="success">Đã chốt</Tag>
                                {formatDate(report.closedAt, "DD/MM/YYYY HH:mm")}
                                {report.revision > 1 ? ` · chốt lần ${report.revision}` : ""}
                            </>
                        ) : (
                            <>
                                <Tag color="warning">Bản xem trước</Tag>
                                Chưa chốt, số liệu tính tại thời điểm xem
                            </>
                        )}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2 print:hidden">
                    {report ? (
                        <>
                            <Button variant="outline" onClick={() => setShareOpen(true)}>
                                <Share2 data-icon="inline-start" />
                                Chia sẻ
                            </Button>
                            <Button variant="outline" onClick={() => window.print()}>
                                <Printer data-icon="inline-start" />
                                In / PDF
                            </Button>
                        </>
                    ) : null}
                    <Button
                        variant={report ? "outline" : "default"}
                        disabled={isClosing || !ended}
                        onClick={handleClose}
                    >
                        {isClosing ? <Spinner data-icon="inline-start" /> : <RefreshCw data-icon="inline-start" />}
                        {report ? "Chốt lại" : "Chốt tháng"}
                    </Button>
                </div>
            </div>

            {!ended ? (
                <Alert>
                    <TriangleAlert />
                    <AlertTitle>Tháng {label} chưa kết thúc</AlertTitle>
                    <AlertDescription>Xem trước được, nhưng chỉ chốt được từ ngày 1 tháng sau.</AlertDescription>
                </Alert>
            ) : null}
            {report?.changedSinceClose ? (
                <Alert className="border-warn/30 bg-warn-soft">
                    <TriangleAlert />
                    <AlertTitle>Có thay đổi sau khi chốt</AlertTitle>
                    <AlertDescription>
                        Tổng thu hoặc chi của tháng này đã khác lúc chốt (có giao dịch được sửa, xóa hoặc thêm). Báo
                        cáo bên dưới vẫn là số lúc chốt; bấm “Chốt lại” nếu muốn cập nhật.
                    </AlertDescription>
                </Alert>
            ) : null}
            {mismatch ? (
                <Alert className="border-debt/30 bg-debt-soft">
                    <TriangleAlert />
                    <AlertTitle>Có nguồn tiền lệch sổ cái</AlertTitle>
                    <AlertDescription>
                        Số dư lưu và sổ cái đang khác nhau ở {snapshot.integrity.mismatchCount} nguồn; xem khối “Độ tin
                        cậy” và đối soát ở trang lịch sử nguồn tiền trước khi tin các con số tài sản.
                    </AlertDescription>
                </Alert>
            ) : null}
            {!lockedThroughMonth && report ? (
                <p className="text-xs text-muted-foreground print:hidden">
                    Sổ chưa khóa tới hết tháng {label}; giao dịch tháng này vẫn sửa được (báo cáo đã chốt không bị đổi).
                </p>
            ) : null}

            <MonthlyReportView snapshot={snapshot} />

            <section className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 print:break-inside-avoid">
                <h2 className="text-sm font-semibold">Ghi chú của tôi</h2>
                <Textarea
                    value={note}
                    maxLength={REPORT_NOTE_MAX_LENGTH}
                    placeholder="Viết gì đó về tháng này (tùy chọn)"
                    onChange={(event) => setNote(event.target.value)}
                    className="print:hidden"
                />
                {note ? <p className="hidden text-sm whitespace-pre-wrap print:block">{note}</p> : null}
                {report ? (
                    <div className="flex justify-end print:hidden">
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={isSavingNote || note.trim() === (report.reflection.note ?? "")}
                            onClick={handleSaveNote}
                        >
                            {isSavingNote ? <Spinner data-icon="inline-start" /> : null}
                            Lưu ghi chú
                        </Button>
                    </div>
                ) : (
                    <p className="text-xs text-muted-foreground print:hidden">Ghi chú được lưu cùng lúc khi chốt tháng.</p>
                )}
            </section>

            {report ? (
                <ReportShareModal
                    reportId={report._id}
                    open={shareOpen}
                    onClose={() => setShareOpen(false)}
                />
            ) : null}
        </div>
    );
}
