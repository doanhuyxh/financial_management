"use client";

import DashboardContextProvider from "@/components/features/dashboard/context";
import ReportReminder from "@/components/features/dashboard/components/report-reminder";
import AttentionStrip from "@/components/features/dashboard/components/attention-strip";
import NetWorthHero from "@/components/features/dashboard/components/net-worth-hero";
import MonthSummary from "@/components/features/dashboard/components/month-summary";
import CashflowPanel from "@/components/features/dashboard/components/cashflow-panel";
import CreditCardsPanel from "@/components/features/dashboard/components/credit-cards-panel";
import CardRolloverModal from "@/components/features/dashboard/components/card-rollover-modal";

/**
 * Bố cục: Cần chú ý (chip, ẩn khi trống) → Tháng này → Tài sản ròng (+ chi tiết theo nguồn, mở sẵn)
 * → Thẻ tín dụng → Khối biểu đồ (tab Ngày / Danh mục / Nguồn / Tháng) cuối cùng.
 */
export default function DashboardComponent() {
    return (
        <DashboardContextProvider>
            <div className="flex flex-col gap-4">
                <ReportReminder />
                <AttentionStrip />
                <MonthSummary />
                <NetWorthHero />
                <CreditCardsPanel />
                <CashflowPanel />
            </div>
            <CardRolloverModal />
        </DashboardContextProvider>
    );
}
