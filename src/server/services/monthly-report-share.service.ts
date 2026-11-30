import { randomBytes } from "crypto";
import mongoose from "mongoose";
import dbConnect from "@/server/connectDb";
import ShareLinksModel, { ShareLinkKind, type IShareLink } from "@/server/models/share-links.model";
import MonthlyReportsModel, { type IMonthlyReport } from "@/server/models/monthly-reports.model";
import {
    DEFAULT_REPORT_SHARE_EXPIRY_DAYS,
    REPORT_SECTION_OPTIONS,
    REPORT_SHARE_EXPIRY_OPTIONS,
    type IMonthlyReportShareLinkData,
    type IPublicMonthlyReportData,
    type IReportSnapshot,
    type ReportSectionKey,
} from "@/libs/interfaces/monthlyReportsData";
import {
    errorResponseWithStatusCode,
    successResponse,
    unauthorizedResponse,
} from "../utils/responseServer";
import { getCurrentUser } from "../utils/getCurrentUser";
import {
    DAY_MS,
    LABEL_MAX_LENGTH,
    NOT_FOUND_MESSAGE,
    TOKEN_PATTERN,
    hashToken,
    publicResponse,
} from "./share-links.service";

const VALID_SECTIONS = new Set<string>(REPORT_SECTION_OPTIONS.map((option) => option.key));

function toShareLinkData(link: IShareLink): IMonthlyReportShareLinkData {
    return {
        _id: String(link._id),
        monthlyReportId: String(link.monthlyReportId ?? ""),
        label: link.label ?? "",
        sections: (link.sections ?? []) as ReportSectionKey[],
        expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null,
        isExpired: Boolean(link.expiresAt && link.expiresAt.getTime() <= Date.now()),
        viewCount: link.viewCount ?? 0,
        lastViewedAt: link.lastViewedAt ? link.lastViewedAt.toISOString() : null,
        createdAt: link.createdAt.toISOString(),
    };
}

/**
 * Cắt snapshot theo các khối được chia sẻ **ở server**: khối không được chọn không có trong response.
 * Ghi chú từng giao dịch (chi lớn, chi dự kiến) luôn bị bỏ khỏi bản public.
 */
export function sanitizeSnapshotForShare(
    snapshot: IReportSnapshot,
    sections: ReportSectionKey[],
): Partial<IReportSnapshot> {
    const picked = new Set(sections);
    const result: Partial<IReportSnapshot> = { period: snapshot.period };
    if (picked.has("summary")) result.summary = snapshot.summary;
    if (picked.has("expense")) {
        result.expense = {
            ...snapshot.expense,
            top: snapshot.expense.top.map((item) => ({ ...item, note: "" })),
        };
    }
    if (picked.has("sources")) result.sources = snapshot.sources;
    if (picked.has("cards")) result.cards = snapshot.cards;
    if (picked.has("nextMonth")) {
        result.nextMonth = {
            ...snapshot.nextMonth,
            planned: snapshot.nextMonth.planned.map((item) => ({ ...item, note: "" })),
        };
    }
    if (picked.has("assets")) result.assets = snapshot.assets;
    if (picked.has("integrity")) result.integrity = snapshot.integrity;
    return result;
}

export class MonthlyReportShareService {
    static async getShareLinks(reportId: string) {
        await dbConnect();
        const user = await getCurrentUser();
        if (!user?.userId) return unauthorizedResponse();
        if (!mongoose.isValidObjectId(reportId)) {
            return errorResponseWithStatusCode("Không tìm thấy báo cáo", 404);
        }

        const links = await ShareLinksModel.find({
            userId: user.userId,
            kind: ShareLinkKind.MONTHLY_REPORT,
            monthlyReportId: reportId,
            revokedAt: null,
        })
            .sort({ createdAt: -1 })
            .lean<IShareLink[]>();
        return successResponse(links.map(toShareLinkData));
    }

    static async createShareLink(
        reportId: string,
        data: { label?: string; expiresInDays?: number; sections?: string[] },
    ) {
        await dbConnect();
        const user = await getCurrentUser();
        if (!user?.userId) return unauthorizedResponse();
        if (!mongoose.isValidObjectId(reportId)) {
            return errorResponseWithStatusCode("Không tìm thấy báo cáo", 404);
        }
        const exists = await MonthlyReportsModel.exists({ _id: reportId, userId: user.userId });
        if (!exists) return errorResponseWithStatusCode("Không tìm thấy báo cáo", 404);

        // Link báo cáo bắt buộc có hạn: chỉ 7 hoặc 30 ngày, không nhận null/undefined "không hạn"
        const expiresInDays =
            data?.expiresInDays === undefined ? DEFAULT_REPORT_SHARE_EXPIRY_DAYS : data.expiresInDays;
        if (!REPORT_SHARE_EXPIRY_OPTIONS.some((option) => option.value === expiresInDays)) {
            return errorResponseWithStatusCode("Hạn dùng không hợp lệ (chọn 7 hoặc 30 ngày)", 400);
        }

        const sections = Array.isArray(data?.sections)
            ? [...new Set(data.sections.filter((key) => VALID_SECTIONS.has(key)))]
            : [];
        if (sections.length === 0) {
            return errorResponseWithStatusCode("Chọn ít nhất một khối để chia sẻ", 400);
        }

        const label = typeof data?.label === "string" ? data.label.trim() : "";
        if (label.length > LABEL_MAX_LENGTH) {
            return errorResponseWithStatusCode(`Tên link tối đa ${LABEL_MAX_LENGTH} ký tự`, 400);
        }

        const token = randomBytes(32).toString("base64url");
        const created = await ShareLinksModel.create({
            userId: user.userId,
            kind: ShareLinkKind.MONTHLY_REPORT,
            monthlyReportId: reportId,
            tokenHash: hashToken(token),
            label,
            sections,
            expiresAt: new Date(Date.now() + (expiresInDays as number) * DAY_MS),
        });

        return successResponse(
            { ...toShareLinkData(created), token },
            "Tạo link chia sẻ thành công",
        );
    }

    /** Public: `userId` và báo cáo lấy từ ShareLink theo token (không nhận id từ URL/query). */
    static async getPublicReport(token: string) {
        await dbConnect();
        if (!TOKEN_PATTERN.test(token)) {
            return publicResponse(errorResponseWithStatusCode(NOT_FOUND_MESSAGE, 404));
        }
        const link = await ShareLinksModel.findOne({
            tokenHash: hashToken(token),
            kind: ShareLinkKind.MONTHLY_REPORT,
            revokedAt: null,
            expiresAt: { $gt: new Date() },
        }).lean<IShareLink>();
        if (!link?.monthlyReportId) {
            return publicResponse(errorResponseWithStatusCode(NOT_FOUND_MESSAGE, 404));
        }
        const report = await MonthlyReportsModel.findOne({
            _id: link.monthlyReportId,
            userId: link.userId,
        }).lean<IMonthlyReport>();
        if (!report) {
            return publicResponse(errorResponseWithStatusCode(NOT_FOUND_MESSAGE, 404));
        }

        await ShareLinksModel.updateOne(
            { _id: link._id },
            { $inc: { viewCount: 1 }, $set: { lastViewedAt: new Date() } },
        );

        const sections = (link.sections ?? []) as ReportSectionKey[];
        const note = sections.includes("note") ? (report.reflection?.note ?? "") : null;
        const result: IPublicMonthlyReportData = {
            year: report.year,
            month: report.month,
            closedAt: report.closedAt.toISOString(),
            expiresAt: link.expiresAt ? link.expiresAt.toISOString() : null,
            sections,
            snapshot: sanitizeSnapshotForShare(report.snapshot, sections),
            note,
        };
        return publicResponse(successResponse(result));
    }
}
