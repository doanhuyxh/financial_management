"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import dayjs, { type Dayjs } from "dayjs";
import {
    useGetDashboardCashflow,
    useGetDashboardExpensesSummary,
} from "@/libs/hooks/customHooks/useDashboard";
import {
    useGetCreditCardFeeProgress,
    useGetSourcesOfMoney,
} from "@/libs/hooks/customHooks/useSourcesOfMoney";
import { CardFeeType } from "@/libs/interfaces/expensesData";
import { useCardRollover } from "@/libs/hooks/useCardRollover";
import { useGetRolloverJourneys } from "@/libs/hooks/customHooks/useRolloverJourneys";
import { useGetPlannedExpenses } from "@/libs/hooks/customHooks/usePlannedExpenses";
import { buildPlannedShortfalls } from "@/libs/utils/plannedForecast";
import { buildTransactionsUrl } from "@/libs/utils/transactionsUrl";
import {
    buildAttentionItems,
    buildCreditCardFees,
    buildCreditCardsOverview,
    type ICreditCardFeeItem,
    type IPlannedShortfallItem,
} from "@/components/features/dashboard/utils";
import { buildAssetsSummary } from "@/libs/utils/assetsSummary";
import type { IDashboardContextProps } from "./type";

interface IDashboardContextProviderProps {
    children: React.ReactNode;
}

const DashboardContext = createContext<IDashboardContextProps | undefined>(undefined);

export default function DashboardContextProvider({
    children,
}: IDashboardContextProviderProps) {
    const router = useRouter();
    const [monthValue, setMonthValue] = useState<Dayjs>(() => dayjs());

    const query = useMemo(
        () => ({
            year: monthValue.year(),
            month: monthValue.month() + 1,
        }),
        [monthValue],
    );

    const { data, isLoading, isFetching, isPlaceholderData } =
        useGetDashboardExpensesSummary(query);
    const {
        data: cashflowData,
        isLoading: isCashflowInitialLoading,
        isFetching: isCashflowFetching,
        isPlaceholderData: isCashflowPlaceholder,
    } = useGetDashboardCashflow(query);
    // Toàn bộ nguồn tiền: dùng cho phần Tài sản và khối Thẻ tín dụng
    const { data: sourcesData, isLoading: isSourcesLoading } = useGetSourcesOfMoney({
        page: 1,
        limit: 100,
    });
    const sources = sourcesData?.data?.items;

    const { data: feeProgressData } = useGetCreditCardFeeProgress();
    const feeProgress = feeProgressData?.data;
    const { data: journeysData } = useGetRolloverJourneys();
    const journeys = journeysData?.data;
    const creditCardFees = useMemo(
        () => buildCreditCardFees(sources ?? [], feeProgress ?? [], undefined, journeys ?? []),
        [sources, feeProgress, journeys],
    );
    const creditCards = useMemo(
        () => buildCreditCardsOverview(sources ?? [], creditCardFees),
        [sources, creditCardFees],
    );
    const assets = useMemo(() => buildAssetsSummary(sources ?? []), [sources]);
    const totalCreditDebt = useMemo(
        () => creditCards.reduce((sum, item) => sum + Math.max(0, item.currentDebt), 0),
        [creditCards],
    );
    // Chi dự kiến đang chờ mà nguồn thiếu tiền (giữ chỗ mềm): nhắc trong "Cần chú ý"
    const { data: plannedData } = useGetPlannedExpenses();
    const plannedShortfalls = useMemo((): IPlannedShortfallItem[] => {
        const planned = plannedData?.data?.items ?? [];
        if (!sources || planned.length === 0) return [];
        const shortfalls = buildPlannedShortfalls(sources, planned);
        const today = dayjs().startOf("day");
        return planned.flatMap((item) => {
            const shortfall = shortfalls.get(item._id);
            if (!shortfall) return [];
            const source = typeof item.sourceOfMoneyId === "string" ? null : item.sourceOfMoneyId;
            const category = typeof item.categoryId === "string" ? null : item.categoryId;
            const plannedAt = dayjs(item.plannedAt);
            return [
                {
                    plannedId: item._id,
                    name: item.note?.trim() || category?.name || "Chi dự kiến",
                    sourceId: source?._id ?? String(item.sourceOfMoneyId),
                    sourceName: source?.name ?? "nguồn tiền",
                    plannedAt,
                    daysLeft: plannedAt.startOf("day").diff(today, "day"),
                    shortfall,
                },
            ];
        });
    }, [plannedData, sources]);
    const attentionItems = useMemo(
        () =>
            isSourcesLoading
                ? []
                : buildAttentionItems(
                      creditCards,
                      assets.netWorth,
                      totalCreditDebt,
                      assets.cashTotal,
                      plannedShortfalls,
                  ),
        [isSourcesLoading, creditCards, assets, totalCreditDebt, plannedShortfalls],
    );

    const handleChangeMonth = useCallback((value: Dayjs | null) => {
        if (value) setMonthValue(value);
    }, []);

    // Đáo hạn thẻ: modal ghi lần dùng dịch vụ + xem/xóa các lần gần đây (dùng chung với trang Nguồn tiền)
    const rollover = useCardRollover();
    const rolloverSource = useMemo(
        () => sources?.find((source) => source._id === rollover.rolloverCardId) ?? null,
        [sources, rollover.rolloverCardId],
    );

    // Trả nợ thẻ = chuyển tiền tới thẻ: mở form chuyển tiền điền sẵn thẻ đích và số dư nợ
    const handlePayCard = useCallback(
        (cardId: string, amount: number) => {
            router.push(
                buildTransactionsUrl("transfer", {
                    action: "create",
                    toSourceId: cardId,
                    amount: Math.round(amount),
                }),
            );
        },
        [router],
    );

    // Phí thực tế có thể khác ước tính: mở form chi tiêu điền sẵn để người dùng sửa số rồi lưu.
    // Khoản chi được đánh dấu phí thẻ nên không tính vào điều kiện miễn phí.
    const handleRecordCardFee = useCallback(
        (item: ICreditCardFeeItem, feeType: CardFeeType) => {
            const cycle = `kỳ ${item.cycleStart.format("DD/MM")} – ${item.cycleEnd
                .subtract(1, "day")
                .format("DD/MM/YYYY")}`;
            const byType: Record<CardFeeType, { label: string; period: string; amount?: number | null }> = {
                [CardFeeType.ANNUAL_FEE]: {
                    label: "Phí thường niên",
                    period: String((item.nextAnnualFeeDate ?? dayjs()).year()),
                    amount: item.annualFee,
                },
                [CardFeeType.MANAGEMENT_FEE]: {
                    label: "Phí quản lý",
                    period: cycle,
                    amount: item.managementFee,
                },
                [CardFeeType.PAYMENT_FEE]: {
                    label: "Phí thanh toán dư nợ",
                    period: cycle,
                    amount: item.paymentFee?.estimatedTotal,
                },
                [CardFeeType.USAGE_FEE]: {
                    label: "Phí sử dụng",
                    period: cycle,
                    amount: item.usageFee?.fee,
                },
                [CardFeeType.FOREIGN_FEE]: { label: "Phí giao dịch quốc tế", period: cycle },
                [CardFeeType.INTEREST]: {
                    label: "Lãi thẻ",
                    period: cycle,
                    amount: item.latePenalty?.estimatedMonthlyInterest,
                },
                [CardFeeType.LATE_FEE]: {
                    label: "Phí chậm thanh toán",
                    period: cycle,
                    amount: item.latePenalty?.lateFeeMin,
                },
                // Phí đáo hạn không ghi tay: đi qua modal đáo hạn để dư nợ và lịch sử khớp nhau
                [CardFeeType.ROLLOVER_FEE]: { label: "Phí đáo hạn", period: cycle },
            };
            const { label, period, amount } = byType[feeType];
            router.push(
                buildTransactionsUrl("expense", {
                    action: "create",
                    sourceOfMoneyId: item._id,
                    cardFeeType: feeType,
                    note: `${label} ${item.name} ${period}`,
                    amount: amount || undefined,
                }),
            );
        },
        [router],
    );

    // Bấm vào một cột trong biểu đồ theo ngày -> mở trang Chi tiêu đã lọc đúng ngày đó
    const handleViewDay = useCallback(
        (day: number) => {
            const date = monthValue.date(day).format("YYYY-MM-DD");
            router.push(buildTransactionsUrl("expense", { date }));
        },
        [monthValue, router],
    );

    const value = useMemo<IDashboardContextProps>(
        () => ({
            monthValue,
            summary: data?.data,
            // Spinner only on first load or month change, not on background refetch
            // (which would unmount and re-create the charts).
            isLoading: isLoading || (isFetching && isPlaceholderData),
            cashflow: cashflowData?.data,
            isCashflowLoading:
                isCashflowInitialLoading || (isCashflowFetching && isCashflowPlaceholder),
            creditCards,
            attentionItems,
            totalCreditDebt,
            assets,
            isSourcesLoading,
            handleChangeMonth,
            handlePayCard,
            handleRecordCardFee,
            handleViewDay,
            rolloverSource,
            openRollover: rollover.openRollover,
            closeRollover: rollover.closeRollover,
            rolloverItems: rollover.rolloverItems,
            isRolloverLoading: rollover.isRolloverLoading,
            isRolloverSubmitting: rollover.isRolloverSubmitting,
            handleRolloverSubmit: rollover.handleRolloverSubmit,
            handleDeleteRollover: rollover.handleDeleteRollover,
        }),
        [
            monthValue,
            data?.data,
            isLoading,
            isFetching,
            isPlaceholderData,
            cashflowData?.data,
            isCashflowInitialLoading,
            isCashflowFetching,
            isCashflowPlaceholder,
            creditCards,
            attentionItems,
            totalCreditDebt,
            assets,
            isSourcesLoading,
            handleChangeMonth,
            handlePayCard,
            handleRecordCardFee,
            handleViewDay,
            rolloverSource,
            rollover,
        ],
    );

    return (
        <DashboardContext.Provider value={value}>{children}</DashboardContext.Provider>
    );
}

export const useDashboardContext = () => {
    const context = useContext(DashboardContext);
    if (!context) {
        throw new Error("useDashboardContext must be used within a DashboardContextProvider");
    }
    return context;
};
