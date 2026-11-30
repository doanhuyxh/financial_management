"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { configQueryKey, QUERY_STALE_TIME } from "@/libs/constants/configKey";
import { useIdempotencyKey } from "@/libs/hooks/useIdempotencyKey";
import type {
    IFromCloseMonthlyReport,
    IFromMonthlyReportReflection,
    IFromMonthlyReportShareLink,
} from "@/libs/interfaces/monthlyReportsData";
import {
    closeMonthlyReport,
    createMonthlyReportShare,
    getMonthlyReport,
    getMonthlyReportPreview,
    getMonthlyReportShares,
    getMonthlyReports,
    getPublicMonthlyReport,
    updateMonthlyReportReflection,
} from "@/libs/networkApi/monthly-reports.api";
import { revokeShareLink } from "@/libs/networkApi/sources-of-money.api";

export const useGetMonthlyReports = () => {
    return useQuery({
        queryKey: [configQueryKey.MONTHLY_REPORTS, "list"],
        queryFn: () => getMonthlyReports(),
        staleTime: QUERY_STALE_TIME.TRANSACTION,
    });
};

/** Bản xem trước chỉ dựng khi cần (tháng chưa chốt): không cache lâu vì số liệu đổi theo giao dịch. */
export const useGetMonthlyReportPreview = (year: number, month: number, enabled: boolean) => {
    return useQuery({
        queryKey: [configQueryKey.MONTHLY_REPORTS, "preview", year, month],
        queryFn: () => getMonthlyReportPreview(year, month),
        enabled,
        staleTime: 0,
    });
};

export const useGetMonthlyReport = (id: string | undefined) => {
    return useQuery({
        queryKey: [configQueryKey.MONTHLY_REPORTS, "detail", id],
        queryFn: () => getMonthlyReport(id as string),
        enabled: Boolean(id),
        staleTime: QUERY_STALE_TIME.TRANSACTION,
    });
};

export const useCloseMonthlyReport = () => {
    const queryClient = useQueryClient();
    const idempotencyKey = useIdempotencyKey();

    return useMutation({
        mutationFn: (body: IFromCloseMonthlyReport) => closeMonthlyReport(body, idempotencyKey.get()),
        onSuccess: () => {
            idempotencyKey.rotate();
            queryClient.invalidateQueries({ queryKey: [configQueryKey.MONTHLY_REPORTS] });
        },
    });
};

export const useUpdateReportReflection = (id: string | undefined) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: IFromMonthlyReportReflection) =>
            updateMonthlyReportReflection(id as string, body),
        onSuccess: (response) => {
            queryClient.setQueryData([configQueryKey.MONTHLY_REPORTS, "detail", id], response);
        },
    });
};

export const useGetReportShares = (id: string | undefined, enabled: boolean) => {
    return useQuery({
        queryKey: [configQueryKey.MONTHLY_REPORTS, "shares", id],
        queryFn: () => getMonthlyReportShares(id as string),
        enabled: Boolean(id) && enabled,
    });
};

export const useCreateReportShare = (id: string | undefined) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (body: IFromMonthlyReportShareLink) => createMonthlyReportShare(id as string, body),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [configQueryKey.MONTHLY_REPORTS, "shares", id] });
        },
    });
};

export const useRevokeReportShare = (id: string | undefined) => {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (shareId: string) => revokeShareLink(shareId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [configQueryKey.MONTHLY_REPORTS, "shares", id] });
        },
    });
};

/** Link không hợp lệ trả 404: không retry. */
export const useGetPublicMonthlyReport = (token: string) => {
    return useQuery({
        queryKey: [configQueryKey.PUBLIC_REPORT, token],
        queryFn: () => getPublicMonthlyReport(token),
        enabled: Boolean(token),
        retry: false,
    });
};
