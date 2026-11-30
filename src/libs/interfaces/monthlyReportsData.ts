import type { SourcesOfMoneyType } from "./sourcesOfMoneyData";

/** Các khối của báo cáo tháng; link chia sẻ chỉ trả về khối được chọn. */
export type ReportSectionKey =
    | "summary"
    | "assets"
    | "expense"
    | "sources"
    | "cards"
    | "integrity"
    | "nextMonth"
    | "note";

export interface IReportSectionOption {
    key: ReportSectionKey;
    label: string;
    /** Bật sẵn khi tạo link chia sẻ */
    defaultShared: boolean;
}

export const REPORT_SECTION_OPTIONS: IReportSectionOption[] = [
    { key: "summary", label: "Tóm tắt thu chi", defaultShared: true },
    { key: "expense", label: "Chi tiêu theo danh mục", defaultShared: true },
    { key: "sources", label: "Theo nguồn tiền", defaultShared: true },
    { key: "cards", label: "Thẻ tín dụng", defaultShared: true },
    { key: "nextMonth", label: "Việc tháng tới", defaultShared: true },
    { key: "assets", label: "Tài sản và số dư từng nguồn", defaultShared: false },
    { key: "integrity", label: "Độ tin cậy số liệu", defaultShared: false },
    { key: "note", label: "Ghi chú của tôi", defaultShared: false },
];

/** Hạn link chia sẻ báo cáo: bắt buộc có hạn, không có "không hạn". */
export const REPORT_SHARE_EXPIRY_OPTIONS = [
    { value: 7, label: "7 ngày" },
    { value: 30, label: "30 ngày" },
] as const;
export const DEFAULT_REPORT_SHARE_EXPIRY_DAYS = 7;
export type ReportShareExpiryDays = (typeof REPORT_SHARE_EXPIRY_OPTIONS)[number]["value"];

export const REPORT_NOTE_MAX_LENGTH = 2000;
export const REPORT_SHARE_PATH = "/share/report";

export function buildReportShareUrl(origin: string, token: string) {
    return `${origin}${REPORT_SHARE_PATH}/${token}`;
}

export interface IReportMoneyPair {
    income: number;
    expense: number;
    net: number;
}

export interface IReportCategoryItem {
    categoryId: string;
    name: string;
    total: number;
    /** Tổng của cùng danh mục ở tháng trước (0 nếu không có) */
    previousTotal: number;
}

export interface IReportSourceFlow {
    sourceId: string;
    name: string;
    type: SourcesOfMoneyType | null;
    expense: number;
    income: number;
}

export interface IReportTopTransaction {
    amount: number;
    /** ISO */
    date: string;
    note: string;
    categoryName: string;
    sourceName: string;
}

export interface IReportAssetSource {
    sourceId: string;
    name: string;
    type: SourcesOfMoneyType;
    /** Số dư (nguồn thường) hoặc dư nợ (thẻ) tại lúc chốt */
    amount: number;
}

export interface IReportCard {
    sourceId: string;
    name: string;
    debt: number;
    creditLimit: number;
    /** Tổng phí thẻ ghi trong tháng (expense có cardFeeType) */
    feeTotal: number;
    rolloverCount: number;
    rolloverFee: number;
}

export interface IReportReconcileItem {
    sourceId: string;
    name: string;
    stored: number;
    ledger: number;
    diff: number;
    ledgerComplete: boolean;
}

export interface IReportDueCard {
    sourceId: string;
    name: string;
    debt: number;
    /** YYYY-MM-DD */
    dueDate: string;
}

export interface IReportPlannedItem {
    amount: number;
    /** ISO */
    plannedAt: string;
    note: string;
    categoryName: string;
}

export interface IReportSnapshot {
    period: { from: string; to: string; daysInMonth: number };
    summary: IReportMoneyPair & {
        /** null khi tháng không có thu nhập */
        savingsRate: number | null;
        previous: IReportMoneyPair | null;
    };
    assets: {
        /** ISO: thời điểm lấy số dư */
        asOf: string;
        /** Chốt sau khi sang tháng mới quá 1 ngày: số có thể đã lẫn giao dịch tháng sau */
        estimated: boolean;
        cash: number;
        debt: number;
        availableCredit: number;
        netWorth: number;
        /** Tài sản ròng cuối tháng trước (từ báo cáo tháng trước đã chốt), null nếu chưa có */
        startNetWorth: number | null;
        bySource: IReportAssetSource[];
    };
    expense: {
        byCategory: IReportCategoryItem[];
        top: IReportTopTransaction[];
        avgPerDay: number;
        peakDay: { day: number; total: number } | null;
    };
    sources: IReportSourceFlow[];
    cards: IReportCard[];
    integrity: {
        reconcile: IReportReconcileItem[];
        mismatchCount: number;
        openIssues: number;
        editCount: number;
        deleteCount: number;
    };
    nextMonth: {
        dueCards: IReportDueCard[];
        planned: IReportPlannedItem[];
        plannedTotal: number;
    };
}

export interface IReportAnswer {
    key: string;
    answer: string;
}

export interface IReportReflection {
    note: string;
    /** Chừa chỗ cho câu hỏi gợi ý (REPORT_PROMPTS), bản đầu luôn rỗng */
    answers: IReportAnswer[];
}

export interface IMonthlyReportData {
    _id: string;
    year: number;
    month: number;
    snapshot: IReportSnapshot;
    reflection: IReportReflection;
    revision: number;
    firstClosedAt: string;
    closedAt: string;
    /** Server tính khi xem: tổng thu/chi hiện tại khác snapshot (có sửa giao dịch sau khi chốt) */
    changedSinceClose?: boolean;
    /** Server tính khi xem: sổ đã khóa tới hết tháng chưa */
    ledgerLockedThroughMonth?: boolean;
}

export interface IMonthlyReportListItem {
    _id: string;
    year: number;
    month: number;
    income: number;
    expense: number;
    net: number;
    savingsRate: number | null;
    revision: number;
    closedAt: string;
}

export interface IMonthlyReportPreview {
    year: number;
    month: number;
    snapshot: IReportSnapshot;
    /** Đã có báo cáo chốt của tháng này (preview dùng cho chốt lại) */
    closedReportId: string | null;
    ledgerLockedThroughMonth: boolean;
}

export interface IFromCloseMonthlyReport {
    year: number;
    month: number;
    note?: string;
}

export interface IFromMonthlyReportReflection {
    note?: string;
    answers?: IReportAnswer[];
}

export interface IMonthlyReportShareLinkData {
    _id: string;
    monthlyReportId: string;
    label?: string;
    sections: ReportSectionKey[];
    expiresAt?: string | null;
    isExpired: boolean;
    viewCount: number;
    lastViewedAt?: string | null;
    createdAt: string;
}

export interface ICreatedMonthlyReportShareLinkData extends IMonthlyReportShareLinkData {
    token: string;
}

export interface IFromMonthlyReportShareLink {
    label?: string;
    expiresInDays: ReportShareExpiryDays;
    sections: ReportSectionKey[];
}

/** Dữ liệu public: chỉ các khối được chọn, không có ghi chú trừ khi bật `note`. */
export interface IPublicMonthlyReportData {
    year: number;
    month: number;
    closedAt: string;
    expiresAt: string | null;
    sections: ReportSectionKey[];
    snapshot: Partial<IReportSnapshot>;
    note: string | null;
}
