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
 * Bố cục: Tài sản ròng (trên cùng) → Nhắc chốt báo cáo → Cần chú ý (ẩn khi trống) → Tháng này →
 * Khối biểu đồ (tab Ngày / Danh mục / Nguồn / Tháng) → Thẻ tín dụng.
 */
export default function DashboardComponent() {
    return (
        <DashboardContextProvider>
            <div className="flex flex-col gap-4">
                <NetWorthHero />
                <ReportReminder />
                <AttentionStrip />
                <MonthSummary />
                <CashflowPanel />
                <CreditCardsPanel />
            </div>
            <CardRolloverModal />
        </DashboardContextProvider>
    );
}
