"use client";

import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { Button } from "@/components/shadcn/ui/button";
import { useGetMonthlyReports } from "@/libs/hooks/customHooks/useMonthlyReports";
import {
    formatPeriodLabel,
    getPreviousMonthVN,
    isReportReminderWindow,
    reportUrl,
    toPeriodKey,
} from "@/libs/utils/reportPeriod";

/** Từ ngày 1 đến 5 hằng tháng: nhắc chốt báo cáo tháng trước nếu chưa chốt. Không có thì ẩn. */
export default function ReportReminder() {
    const { data } = useGetMonthlyReports();
    if (!data?.data || !isReportReminderWindow()) return null;

    const previous = getPreviousMonthVN();
    if (data.data.some((item) => toPeriodKey(item) === toPeriodKey(previous))) return null;

    return (
        <div className="flex max-w-full items-center gap-2 self-start rounded-full border border-warn/25 bg-warn-soft py-1 pl-3 pr-1 text-xs">
            <span className="font-medium">Chốt báo cáo tháng {formatPeriodLabel(previous)}</span>
            <Button variant="outline" size="xs" className="rounded-full bg-card" asChild>
                <Link href={reportUrl(previous)}>
                    <FilePlus2 data-icon="inline-start" />
                    Chốt tháng
                </Link>
            </Button>
        </div>
    );
}
