"use client";

import { useParams } from "next/navigation";
import { Link2Off } from "lucide-react";
import MonthlyReportView from "@/components/common/monthly-report-view";
import { Spinner } from "@/components/shadcn/ui/spinner";
import { useGetPublicMonthlyReport } from "@/libs/hooks/customHooks/useMonthlyReports";
import { formatDate } from "@/libs/utils/formatDate";

/** Trang public `/share/report/<token>`: chỉ các khối người chia sẻ đã chọn, không sidebar. */
export default function PublicReportComponent() {
    const params = useParams<{ token: string }>();
    const token = params?.token ?? "";
    const { data, isLoading, isError } = useGetPublicMonthlyReport(token);
    const report = data?.data;

    return (
        <main className="mx-auto w-full max-w-2xl px-4 py-6">
            {isLoading ? (
                <div className="flex justify-center py-20">
                    <Spinner className="size-6 text-primary" />
                </div>
            ) : isError || !report ? (
                <div className="flex flex-col items-center gap-3 px-4 py-16 text-center">
                    <span className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
                        <Link2Off className="size-8" />
                    </span>
                    <h1 className="text-lg font-semibold">Link không tồn tại hoặc đã hết hạn</h1>
                    <p className="text-sm text-muted-foreground">Hãy liên hệ người đã gửi link cho bạn.</p>
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    <div>
                        <h1 className="text-lg font-semibold">
                            Báo cáo tài chính tháng {String(report.month).padStart(2, "0")}/{report.year}
                        </h1>
                        <p className="text-xs text-muted-foreground">
                            Chốt {formatDate(report.closedAt)}
                            {report.expiresAt ? ` · link hết hạn ${formatDate(report.expiresAt, "DD/MM/YYYY HH:mm")}` : ""}
                        </p>
                    </div>
                    <MonthlyReportView snapshot={report.snapshot} note={report.note} />
                </div>
            )}
        </main>
    );
}
