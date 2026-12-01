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
 * Bố cục (plan 25 P3): Cần chú ý (ẩn khi trống) → Tháng này → Khối biểu đồ (tab Ngày / Danh mục /
 * Nguồn / Tháng, dùng nhiều nên ngay sau số liệu tháng) → Tài sản ròng → Thẻ tín dụng.
 */
export default function DashboardComponent() {
    return (
        <DashboardContextProvider>
            <div className="flex flex-col gap-4">
                <ReportReminder />
                <AttentionStrip />
                <MonthSummary />
                <CashflowPanel />
                <NetWorthHero />
                <CreditCardsPanel />
            </div>
            <CardRolloverModal />
        </DashboardContextProvider>
    );
}
