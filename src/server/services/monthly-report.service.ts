import mongoose from "mongoose";
import dbConnect from "@/server/connectDb";
import ExpensesModel from "@/server/models/expenses.model";
import IncomesModel from "@/server/models/incomes.model";
import CategoriesModel from "@/server/models/categories.model";
import SourcesOfMoneyModel, { type ISourcesOfMoney } from "@/server/models/sources-of-money.model";
import CardRolloversModel from "@/server/models/card-rollovers.model";
import IntegrityIssuesModel from "@/server/models/integrity-issues.model";
import PlannedExpensesModel from "@/server/models/planned-expenses.model";
import TransactionAuditsModel from "@/server/models/transaction-audits.model";
import UserModel from "@/server/models/users.model";
import MonthlyReportsModel, { type IMonthlyReport } from "@/server/models/monthly-reports.model";
import { SourcesOfMoneyType } from "@/libs/interfaces/sourcesOfMoneyData";
import { PlannedExpenseStatus } from "@/libs/interfaces/plannedExpensesData";
import { TransactionAuditAction } from "@/libs/interfaces/transactionAuditsData";
import {
    REPORT_NOTE_MAX_LENGTH,
    type IFromCloseMonthlyReport,
    type IFromMonthlyReportReflection,
    type IMonthlyReportData,
    type IMonthlyReportListItem,
    type IMonthlyReportPreview,
    type IReportMoneyPair,
    type IReportReflection,
    type IReportSnapshot,
} from "@/libs/interfaces/monthlyReportsData";
import { REPORT_PROMPTS } from "@/libs/constants/reportPrompts";
import {
    errorResponseWithStatusCode,
    successResponse,
    unauthorizedResponse,
} from "../utils/responseServer";
import { getCurrentUser } from "../utils/getCurrentUser";
import { getMonthRange, isValidMonth, pad2 } from "../utils/monthRange";
import { inspectSourceBalance } from "./balance-reconcile.service";

const TIMEZONE = "Asia/Ho_Chi_Minh";
const DAY_MS = 24 * 60 * 60 * 1000;
const TOP_TRANSACTIONS = 5;
const TOP_CATEGORIES = 10;
/** Chốt quá ngày này (sau khi hết tháng) thì tài sản cuối tháng chỉ là ước tính */
const ESTIMATED_AFTER_MS = DAY_MS;

type Id = mongoose.Types.ObjectId;

function shiftMonth(year: number, month: number, offset: number) {
    const index = year * 12 + (month - 1) + offset;
    return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

export function emptyReflection(): IReportReflection {
    return { note: "", answers: [] };
}

/** Chuẩn hóa ghi chú/câu trả lời: cắt độ dài, chỉ nhận `key` có trong REPORT_PROMPTS. */
export function normalizeReflection(
    data: IFromMonthlyReportReflection | undefined,
    current: IReportReflection = emptyReflection(),
): { ok: true; value: IReportReflection } | { ok: false; message: string } {
    const next: IReportReflection = { note: current.note, answers: current.answers };
    if (data?.note !== undefined) {
        if (typeof data.note !== "string") return { ok: false, message: "Ghi chú không hợp lệ" };
        const note = data.note.trim();
        if (note.length > REPORT_NOTE_MAX_LENGTH) {
            return { ok: false, message: `Ghi chú tối đa ${REPORT_NOTE_MAX_LENGTH} ký tự` };
        }
        next.note = note;
    }
    if (data?.answers !== undefined) {
        if (!Array.isArray(data.answers)) return { ok: false, message: "Câu trả lời không hợp lệ" };
        const allowed = new Set(REPORT_PROMPTS.map((prompt) => prompt.key));
        next.answers = data.answers
            .filter((item) => item && allowed.has(item.key) && typeof item.answer === "string")
            .map((item) => ({ key: item.key, answer: item.answer.trim().slice(0, REPORT_NOTE_MAX_LENGTH) }));
    }
    return { ok: true, value: next };
}

async function sumOf(
    model: typeof ExpensesModel,
    dateField: "spentAt" | "receivedAt",
    userId: Id,
    start: Date,
    end: Date,
) {
    const [row] = await model.aggregate<{ total: number }>([
        { $match: { userId, [dateField]: { $gte: start, $lte: end } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
    ]);
    return row?.total ?? 0;
}

async function getMoneyPair(userId: Id, year: number, month: number): Promise<IReportMoneyPair> {
    const { start, end } = getMonthRange(year, month);
    const [income, expense] = await Promise.all([
        sumOf(IncomesModel, "receivedAt", userId, start, end),
        sumOf(ExpensesModel, "spentAt", userId, start, end),
    ]);
    return { income, expense, net: income - expense };
}

async function groupByCategory(userId: Id, start: Date, end: Date) {
    const rows = await ExpensesModel.aggregate<{ _id: Id | null; total: number }>([
        { $match: { userId, spentAt: { $gte: start, $lte: end } } },
        { $group: { _id: "$categoryId", total: { $sum: "$amount" } } },
    ]);
    return new Map(rows.map((row) => [String(row._id), row.total]));
}

async function groupBySource(
    model: typeof ExpensesModel,
    dateField: "spentAt" | "receivedAt",
    userId: Id,
    start: Date,
    end: Date,
) {
    const rows = await model.aggregate<{ _id: Id | null; total: number }>([
        { $match: { userId, [dateField]: { $gte: start, $lte: end } } },
        { $group: { _id: "$sourceOfMoneyId", total: { $sum: "$amount" } } },
    ]);
    return new Map(rows.map((row) => [String(row._id), row.total]));
}

/** Dựng snapshot số liệu của tháng, chưa lưu. `now` để test cố định thời điểm. */
export async function buildReportSnapshot(
    userId: Id,
    year: number,
    month: number,
    now = new Date(),
): Promise<IReportSnapshot> {
    const { start, end, daysInMonth } = getMonthRange(year, month);
    const prev = shiftMonth(year, month, -1);
    const next = shiftMonth(year, month, 1);
    const prevRange = getMonthRange(prev.year, prev.month);
    const nextRange = getMonthRange(next.year, next.month);

    const [
        current,
        previousPair,
        previousReport,
        categories,
        sources,
        categoryTotals,
        previousCategoryTotals,
        expenseBySource,
        incomeBySource,
        topExpenses,
        byDay,
        cardFees,
        rollovers,
        openIssues,
        auditRows,
        planned,
    ] = await Promise.all([
        getMoneyPair(userId, year, month),
        getMoneyPair(userId, prev.year, prev.month),
        MonthlyReportsModel.findOne({ userId, year: prev.year, month: prev.month })
            .select("snapshot.assets.netWorth")
            .lean<{ snapshot?: { assets?: { netWorth?: number } } }>(),
        CategoriesModel.find({ userId }).select("name").lean<{ _id: Id; name: string }[]>(),
        SourcesOfMoneyModel.find({ userId, archivedAt: null })
            .sort({ sortOrder: 1 })
            .lean<ISourcesOfMoney[]>(),
        groupByCategory(userId, start, end),
        groupByCategory(userId, prevRange.start, prevRange.end),
        groupBySource(ExpensesModel, "spentAt", userId, start, end),
        groupBySource(IncomesModel, "receivedAt", userId, start, end),
        ExpensesModel.find({ userId, spentAt: { $gte: start, $lte: end } })
            .sort({ amount: -1 })
            .limit(TOP_TRANSACTIONS)
            .lean<{ amount: number; spentAt: Date; note?: string; categoryId: Id; sourceOfMoneyId: Id }[]>(),
        ExpensesModel.aggregate<{ _id: number; total: number }>([
            { $match: { userId, spentAt: { $gte: start, $lte: end } } },
            { $group: { _id: { $dayOfMonth: { date: "$spentAt", timezone: TIMEZONE } }, total: { $sum: "$amount" } } },
            { $sort: { total: -1 } },
            { $limit: 1 },
        ]),
        ExpensesModel.aggregate<{ _id: Id; total: number }>([
            { $match: { userId, spentAt: { $gte: start, $lte: end }, cardFeeType: { $exists: true, $ne: null } } },
            { $group: { _id: "$sourceOfMoneyId", total: { $sum: "$amount" } } },
        ]),
        CardRolloversModel.aggregate<{ _id: Id; count: number; fee: number }>([
            { $match: { userId, rolledAt: { $gte: start, $lte: end } } },
            { $group: { _id: "$sourceOfMoneyId", count: { $sum: 1 }, fee: { $sum: { $ifNull: ["$feeAmount", 0] } } } },
        ]),
        IntegrityIssuesModel.countDocuments({ userId, resolvedAt: null }),
        TransactionAuditsModel.aggregate<{ _id: string; count: number }>([
            {
                $match: {
                    userId,
                    createdAt: { $gte: start, $lte: end },
                    action: { $in: [TransactionAuditAction.UPDATE, TransactionAuditAction.DELETE] },
                },
            },
            { $group: { _id: "$action", count: { $sum: 1 } } },
        ]),
        PlannedExpensesModel.find({
            userId,
            status: PlannedExpenseStatus.PENDING,
            plannedAt: { $gte: nextRange.start, $lte: nextRange.end },
        })
            .sort({ plannedAt: 1 })
            .lean<{ amount: number; plannedAt: Date; note?: string; categoryId: Id }[]>(),
    ]);

    const categoryName = new Map(categories.map((category) => [String(category._id), category.name]));
    const sourceById = new Map(sources.map((source) => [String(source._id), source]));
    const nameOfSource = (id: Id | string) => sourceById.get(String(id))?.name ?? "Không xác định";
    const nameOfCategory = (id: Id | string) => categoryName.get(String(id)) ?? "Không xác định";

    // Tài sản: số dư tại lúc chốt (xem estimated)
    let cash = 0;
    let debt = 0;
    let availableCredit = 0;
    const assetSources = sources.map((source) => {
        const isCard = source.type === SourcesOfMoneyType.CREDIT_CARD;
        const amount = isCard ? (source.creditDetails?.currentDebt ?? 0) : (source.balance ?? 0);
        if (isCard) {
            debt += amount;
            availableCredit += Math.max(0, (source.creditDetails?.creditLimit ?? 0) - amount);
        } else {
            cash += amount;
        }
        return { sourceId: String(source._id), name: source.name, type: source.type, amount };
    });

    const byCategory = [...categoryTotals.entries()]
        .map(([categoryId, total]) => ({
            categoryId,
            name: nameOfCategory(categoryId),
            total,
            previousTotal: previousCategoryTotals.get(categoryId) ?? 0,
        }))
        .sort((a, b) => b.total - a.total)
        .slice(0, TOP_CATEGORIES);

    const sourceIds = new Set([...expenseBySource.keys(), ...incomeBySource.keys()]);
    const sourceFlows = [...sourceIds]
        .map((sourceId) => ({
            sourceId,
            name: nameOfSource(sourceId),
            type: sourceById.get(sourceId)?.type ?? null,
            expense: expenseBySource.get(sourceId) ?? 0,
            income: incomeBySource.get(sourceId) ?? 0,
        }))
        .sort((a, b) => b.expense + b.income - (a.expense + a.income));

    const feeBySource = new Map(cardFees.map((row) => [String(row._id), row.total]));
    const rolloverBySource = new Map(rollovers.map((row) => [String(row._id), row]));
    const cardSources = sources.filter((source) => source.type === SourcesOfMoneyType.CREDIT_CARD);
    const cards = cardSources.map((source) => {
        const id = String(source._id);
        return {
            sourceId: id,
            name: source.name,
            debt: source.creditDetails?.currentDebt ?? 0,
            creditLimit: source.creditDetails?.creditLimit ?? 0,
            feeTotal: feeBySource.get(id) ?? 0,
            rolloverCount: rolloverBySource.get(id)?.count ?? 0,
            rolloverFee: rolloverBySource.get(id)?.fee ?? 0,
        };
    });

    const reconcile = await Promise.all(
        sources.map(async (source) => {
            const result = await inspectSourceBalance(userId, source);
            return {
                sourceId: result.sourceId,
                name: source.name,
                stored: result.stored,
                ledger: result.ledger,
                diff: result.diff,
                ledgerComplete: result.ledgerComplete,
            };
        }),
    );

    const dueCards = cardSources
        .filter((source) => (source.creditDetails?.currentDebt ?? 0) > 0 && source.creditDetails?.dueDate)
        .map((source) => {
            const nextDays = nextRange.daysInMonth;
            const day = Math.min(source.creditDetails!.dueDate!, nextDays);
            return {
                sourceId: String(source._id),
                name: source.name,
                debt: source.creditDetails?.currentDebt ?? 0,
                dueDate: `${next.year}-${pad2(next.month)}-${pad2(day)}`,
            };
        })
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

    const auditCount = (action: TransactionAuditAction) =>
        auditRows.find((row) => row._id === action)?.count ?? 0;

    const peak = byDay[0];
    const startNetWorth = previousReport?.snapshot?.assets?.netWorth ?? null;

    return {
        period: { from: start.toISOString(), to: end.toISOString(), daysInMonth },
        summary: {
            ...current,
            savingsRate: current.income > 0 ? current.net / current.income : null,
            previous: previousPair.income > 0 || previousPair.expense > 0 ? previousPair : null,
        },
        assets: {
            asOf: now.toISOString(),
            estimated: now.getTime() > end.getTime() + ESTIMATED_AFTER_MS,
            cash,
            debt,
            availableCredit,
            netWorth: cash - debt,
            startNetWorth,
            bySource: assetSources,
        },
        expense: {
            byCategory,
            top: topExpenses.map((item) => ({
                amount: item.amount,
                date: item.spentAt.toISOString(),
                note: item.note ?? "",
                categoryName: nameOfCategory(item.categoryId),
                sourceName: nameOfSource(item.sourceOfMoneyId),
            })),
            avgPerDay: Math.round(current.expense / daysInMonth),
            peakDay: peak ? { day: peak._id, total: peak.total } : null,
        },
        sources: sourceFlows,
        cards,
        integrity: {
            reconcile,
            mismatchCount: reconcile.filter((item) => item.diff !== 0).length,
            openIssues,
            editCount: auditCount(TransactionAuditAction.UPDATE),
            deleteCount: auditCount(TransactionAuditAction.DELETE),
        },
        nextMonth: {
            dueCards,
            planned: planned.map((item) => ({
                amount: item.amount,
                plannedAt: item.plannedAt.toISOString(),
                note: item.note ?? "",
                categoryName: nameOfCategory(item.categoryId),
            })),
            plannedTotal: planned.reduce((sum, item) => sum + item.amount, 0),
        },
    };
}

/** Sổ đã khóa tới hết tháng chưa: mốc khóa phải ≥ đầu tháng kế tiếp. */
async function isLockedThrough(userId: Id, year: number, month: number) {
    const user = await UserModel.findById(userId)
        .select("ledgerLockedBefore")
        .lean<{ ledgerLockedBefore?: Date | null }>();
    const lock = user?.ledgerLockedBefore;
    if (!lock) return false;
    const next = shiftMonth(year, month, 1);
    return lock.getTime() >= getMonthRange(next.year, next.month).start.getTime();
}

function parseYearMonth(yearValue: unknown, monthValue: unknown) {
    const year = Number(yearValue);
    const month = Number(monthValue);
    return isValidMonth(year, month) ? { year, month } : null;
}

function toReportData(report: IMonthlyReport): IMonthlyReportData {
    return {
        _id: String(report._id),
        year: report.year,
        month: report.month,
        snapshot: report.snapshot,
        reflection: { ...emptyReflection(), ...(report.reflection ?? {}) },
        revision: report.revision,
        firstClosedAt: report.firstClosedAt.toISOString(),
        closedAt: report.closedAt.toISOString(),
    };
}

export class MonthlyReportService {
    static async list() {
        await dbConnect();
        const user = await getCurrentUser();
        if (!user?.userId) return unauthorizedResponse();

        const reports = await MonthlyReportsModel.find({ userId: user.userId })
            .sort({ year: -1, month: -1 })
            .select("year month snapshot.summary revision closedAt")
            .lean<IMonthlyReport[]>();

        const items: IMonthlyReportListItem[] = reports.map((report) => ({
            _id: String(report._id),
            year: report.year,
            month: report.month,
            income: report.snapshot.summary.income,
            expense: report.snapshot.summary.expense,
            net: report.snapshot.summary.net,
            savingsRate: report.snapshot.summary.savingsRate,
            revision: report.revision,
            closedAt: report.closedAt.toISOString(),
        }));
        return successResponse(items);
    }

    /** Dựng báo cáo nháp (không ghi). Tháng chưa kết thúc vẫn xem trước được, chỉ không chốt được. */
    static async preview(query: { year?: unknown; month?: unknown }) {
        await dbConnect();
        const user = await getCurrentUser();
        if (!user?.userId) return unauthorizedResponse();

        const period = parseYearMonth(query.year, query.month);
        if (!period) return errorResponseWithStatusCode("Tháng/năm không hợp lệ", 400);

        const userId = new mongoose.Types.ObjectId(user.userId);
        const [snapshot, existing, locked] = await Promise.all([
            buildReportSnapshot(userId, period.year, period.month),
            MonthlyReportsModel.exists({ userId, year: period.year, month: period.month }),
            isLockedThrough(userId, period.year, period.month),
        ]);

        const data: IMonthlyReportPreview = {
            ...period,
            snapshot,
            closedReportId: existing ? String(existing._id) : null,
            ledgerLockedThroughMonth: locked,
        };
        return successResponse(data);
    }

    /** Chốt (hoặc chốt lại) báo cáo của một tháng đã kết thúc. */
    static async close(data: IFromCloseMonthlyReport) {
        await dbConnect();
        const user = await getCurrentUser();
        if (!user?.userId) return unauthorizedResponse();

        const period = parseYearMonth(data?.year, data?.month);
        if (!period) return errorResponseWithStatusCode("Tháng/năm không hợp lệ", 400);
        const { end } = getMonthRange(period.year, period.month);
        const now = new Date();
        if (now.getTime() <= end.getTime()) {
            return errorResponseWithStatusCode("Tháng này chưa kết thúc, chưa thể chốt báo cáo", 400);
        }

        const reflection = normalizeReflection({ note: data?.note });
        if (!reflection.ok) return errorResponseWithStatusCode(reflection.message, 400);

        const userId = new mongoose.Types.ObjectId(user.userId);
        const snapshot = await buildReportSnapshot(userId, period.year, period.month, now);

        const existing = await MonthlyReportsModel.findOne({ userId, ...period });
        if (existing) {
            // Chốt lại: ghi đè snapshot, giữ ghi chú cũ nếu lần này không gửi ghi chú
            const keepReflection = data?.note === undefined ? existing.reflection : reflection.value;
            existing.snapshot = snapshot;
            existing.reflection = keepReflection;
            existing.revision = (existing.revision ?? 1) + 1;
            existing.closedAt = now;
            existing.markModified("snapshot");
            existing.markModified("reflection");
            await existing.save();
            return successResponse(toReportData(existing), "Đã chốt lại báo cáo tháng");
        }

        try {
            const created = await MonthlyReportsModel.create({
                userId,
                ...period,
                snapshot,
                reflection: reflection.value,
                revision: 1,
                firstClosedAt: now,
                closedAt: now,
            });
            return successResponse(toReportData(created), "Đã chốt báo cáo tháng");
        } catch (error) {
            // Hai lần chốt đồng thời: index unique chặn lần sau
            if ((error as { code?: number })?.code === 11000) {
                return errorResponseWithStatusCode("Báo cáo tháng này vừa được chốt, hãy tải lại", 409);
            }
            throw error;
        }
    }

    static async getById(id: string) {
        await dbConnect();
        const user = await getCurrentUser();
        if (!user?.userId) return unauthorizedResponse();
        if (!mongoose.isValidObjectId(id)) {
            return errorResponseWithStatusCode("Không tìm thấy báo cáo", 404);
        }

        const report = await MonthlyReportsModel.findOne({ _id: id, userId: user.userId });
        if (!report) return errorResponseWithStatusCode("Không tìm thấy báo cáo", 404);

        const userId = new mongoose.Types.ObjectId(user.userId);
        const [current, locked] = await Promise.all([
            getMoneyPair(userId, report.year, report.month),
            isLockedThrough(userId, report.year, report.month),
        ]);
        const saved = report.snapshot.summary;
        const result: IMonthlyReportData = {
            ...toReportData(report),
            changedSinceClose: current.income !== saved.income || current.expense !== saved.expense,
            ledgerLockedThroughMonth: locked,
        };
        return successResponse(result);
    }

    /** Chỉ sửa ghi chú; snapshot số liệu không đổi. */
    static async updateReflection(id: string, data: IFromMonthlyReportReflection) {
        await dbConnect();
        const user = await getCurrentUser();
        if (!user?.userId) return unauthorizedResponse();
        if (!mongoose.isValidObjectId(id)) {
            return errorResponseWithStatusCode("Không tìm thấy báo cáo", 404);
        }

        const report = await MonthlyReportsModel.findOne({ _id: id, userId: user.userId });
        if (!report) return errorResponseWithStatusCode("Không tìm thấy báo cáo", 404);

        const reflection = normalizeReflection(data, { ...emptyReflection(), ...(report.reflection ?? {}) });
        if (!reflection.ok) return errorResponseWithStatusCode(reflection.message, 400);

        report.reflection = reflection.value;
        report.markModified("reflection");
        await report.save();
        return successResponse(toReportData(report), "Đã lưu ghi chú");
    }
}
