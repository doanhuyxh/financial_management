import { fetcherBackEnd } from "@/libs/fetchFromBackEnd";
import type ApiResponse from "@/libs/interfaces/ApiResponseData";
import type {
    ICreatedMonthlyReportShareLinkData,
    IFromCloseMonthlyReport,
    IFromMonthlyReportReflection,
    IFromMonthlyReportShareLink,
    IMonthlyReportData,
    IMonthlyReportListItem,
    IMonthlyReportPreview,
    IMonthlyReportShareLinkData,
    IPublicMonthlyReportData,
} from "@/libs/interfaces/monthlyReportsData";

export const getMonthlyReports = async () => {
    return fetcherBackEnd<ApiResponse<IMonthlyReportListItem[]>>("/monthly-reports", { method: "GET" });
};

export const getMonthlyReportPreview = async (year: number, month: number) => {
    return fetcherBackEnd<ApiResponse<IMonthlyReportPreview>>(
        `/monthly-reports/preview?year=${year}&month=${month}`,
        { method: "GET" },
    );
};

export const getMonthlyReport = async (id: string) => {
    return fetcherBackEnd<ApiResponse<IMonthlyReportData>>(`/monthly-reports/${id}`, { method: "GET" });
};

/** `idempotencyKey`: bấm đúp không chốt hai lần */
export const closeMonthlyReport = async (body: IFromCloseMonthlyReport, idempotencyKey?: string) => {
    return fetcherBackEnd<ApiResponse<IMonthlyReportData>>("/monthly-reports", {
        method: "POST",
        body,
        headers: idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined,
    });
};

export const updateMonthlyReportReflection = async (id: string, body: IFromMonthlyReportReflection) => {
    return fetcherBackEnd<ApiResponse<IMonthlyReportData>>(`/monthly-reports/${id}`, {
        method: "PUT",
        body,
    });
};

export const getMonthlyReportShares = async (id: string) => {
    return fetcherBackEnd<ApiResponse<IMonthlyReportShareLinkData[]>>(`/monthly-reports/${id}/shares`, {
        method: "GET",
    });
};

export const createMonthlyReportShare = async (id: string, body: IFromMonthlyReportShareLink) => {
    return fetcherBackEnd<ApiResponse<ICreatedMonthlyReportShareLinkData>>(`/monthly-reports/${id}/shares`, {
        method: "POST",
        body,
    });
};

// Người xem link không đăng nhập: không tự redirect về trang đăng nhập khi gặp 401.
export const getPublicMonthlyReport = async (token: string) => {
    return fetcherBackEnd<ApiResponse<IPublicMonthlyReportData>>(
        `/public/reports/${encodeURIComponent(token)}`,
        { method: "GET", skipAuthRedirect: true },
    );
};
