import { beforeEach, describe, expect, test } from "bun:test";
import mongoose from "mongoose";
import UserModel from "@/server/models/users.model";
import MonthlyReportsModel from "@/server/models/monthly-reports.model";
import { ExpensesService } from "@/server/services/expenses.service";
import { IncomesService } from "@/server/services/incomes.service";
import { MonthlyReportService, normalizeReflection } from "@/server/services/monthly-report.service";
import { CategoryKind } from "@/libs/interfaces/categoriesData";
import { SourcesOfMoneyType } from "@/libs/interfaces/sourcesOfMoneyData";
import { call, makeCategory, makeSource, testAuth } from "./helpers";

// Tháng cố định trong quá khứ xa để không phụ thuộc ngày chạy test
const YEAR = 2024;
const MONTH = 3;
const day = (d: number) => `${YEAR}-03-${String(d).padStart(2, "0")}T12:00:00.000+07:00`;

beforeEach(async () => {
    await UserModel.create({ _id: new mongoose.Types.ObjectId(testAuth.userId) });
});

async function seedMonth() {
    const bank = await makeSource({ balance: 5_000_000, name: "VP Bank" });
    const card = await makeSource({ type: SourcesOfMoneyType.CREDIT_CARD, creditLimit: 20_000_000, name: "Thẻ A" });
    const food = await makeCategory(CategoryKind.EXPENSE, "Ăn uống");
    const salary = await makeCategory(CategoryKind.INCOME, "Lương");
    await call(IncomesService.createIncome({ categoryId: salary, sourceOfMoneyId: bank, amount: 10_000_000, receivedAt: day(1) }));
    await call(ExpensesService.createExpense({ categoryId: food, sourceOfMoneyId: bank, amount: 300_000, spentAt: day(2) }));
    await call(ExpensesService.createExpense({ categoryId: food, sourceOfMoneyId: card, amount: 700_000, spentAt: day(15) }));
    return { bank, card, food };
}

describe("Báo cáo tháng — dựng snapshot", () => {
    test("xem trước: thu, chi, tiết kiệm, danh mục, nguồn, thẻ khớp dữ liệu", async () => {
        await seedMonth();
        const res = await call(MonthlyReportService.preview({ year: YEAR, month: MONTH }));
        expect(res.status).toBe(200);
        const snap = res.data.snapshot;
        expect(snap.summary.income).toBe(10_000_000);
        expect(snap.summary.expense).toBe(1_000_000);
        expect(snap.summary.net).toBe(9_000_000);
        expect(snap.summary.savingsRate).toBeCloseTo(0.9);
        expect(snap.summary.previous).toBeNull();
        expect(snap.expense.byCategory[0]).toMatchObject({ name: "Ăn uống", total: 1_000_000, previousTotal: 0 });
        expect(snap.expense.top[0].amount).toBe(700_000);
        expect(snap.expense.peakDay).toEqual({ day: 15, total: 700_000 });
        expect(snap.expense.avgPerDay).toBe(Math.round(1_000_000 / 31));
        expect(snap.cards[0]).toMatchObject({ name: "Thẻ A", debt: 700_000 });
        expect(snap.integrity.mismatchCount).toBe(0);
        expect(res.data.closedReportId).toBeNull();
        // preview không ghi gì
        expect(await MonthlyReportsModel.countDocuments()).toBe(0);
    });

    test("tháng không có thu nhập: tỷ lệ tiết kiệm null, không lỗi chia 0", async () => {
        const res = await call(MonthlyReportService.preview({ year: YEAR, month: MONTH }));
        expect(res.status).toBe(200);
        expect(res.data.snapshot.summary.savingsRate).toBeNull();
    });

    test("tháng/năm không hợp lệ bị 400", async () => {
        expect((await call(MonthlyReportService.preview({ year: 2024, month: 13 }))).status).toBe(400);
    });
});

describe("Báo cáo tháng — chốt", () => {
    test("chốt tháng đã qua, lưu snapshot, danh sách có 1 dòng", async () => {
        await seedMonth();
        const closed = await call(MonthlyReportService.close({ year: YEAR, month: MONTH, note: " tháng ổn " }));
        expect(closed.status).toBe(200);
        expect(closed.data.revision).toBe(1);
        expect(closed.data.reflection.note).toBe("tháng ổn");

        const list = await call(MonthlyReportService.list());
        expect(list.data).toHaveLength(1);
        expect(list.data[0]).toMatchObject({ year: YEAR, month: MONTH, income: 10_000_000, expense: 1_000_000 });
    });

    test("tháng chưa kết thúc hoặc tương lai bị 400", async () => {
        const now = new Date(Date.now() + 7 * 3600_000);
        const current = await call(MonthlyReportService.close({ year: now.getUTCFullYear(), month: now.getUTCMonth() + 1 }));
        expect(current.status).toBe(400);
        expect(current.body.message).toContain("chưa kết thúc");
        expect((await call(MonthlyReportService.close({ year: 2999, month: 1 }))).status).toBe(400);
    });

    test("sửa giao dịch sau khi chốt: snapshot giữ số cũ, cảnh báo thay đổi; chốt lại cập nhật và tăng revision", async () => {
        const { bank, food } = await seedMonth();
        const closed = await call(MonthlyReportService.close({ year: YEAR, month: MONTH, note: "ghi chú gốc" }));
        const id = closed.data._id as string;

        await call(ExpensesService.createExpense({ categoryId: food, sourceOfMoneyId: bank, amount: 200_000, spentAt: day(20) }));

        const view = await call(MonthlyReportService.getById(id));
        expect(view.data.snapshot.summary.expense).toBe(1_000_000);
        expect(view.data.changedSinceClose).toBe(true);
        expect(view.data.ledgerLockedThroughMonth).toBe(false);

        // Chốt lại không gửi ghi chú: giữ ghi chú cũ
        const again = await call(MonthlyReportService.close({ year: YEAR, month: MONTH }));
        expect(again.data.revision).toBe(2);
        expect(again.data.snapshot.summary.expense).toBe(1_200_000);
        expect(again.data.reflection.note).toBe("ghi chú gốc");
        expect(again.data.firstClosedAt).toBe(closed.data.firstClosedAt);
        expect(await MonthlyReportsModel.countDocuments()).toBe(1);
        expect((await call(MonthlyReportService.getById(id))).data.changedSinceClose).toBe(false);
    });

    test("nguồn lệch sổ cái được ghi vào khối độ tin cậy", async () => {
        const { bank } = await seedMonth();
        const SourcesOfMoneyModel = (await import("@/server/models/sources-of-money.model")).default;
        await SourcesOfMoneyModel.updateOne({ _id: bank }, { $inc: { balance: 12_345 } });
        const res = await call(MonthlyReportService.preview({ year: YEAR, month: MONTH }));
        expect(res.data.snapshot.integrity.mismatchCount).toBe(1);
        expect(res.data.snapshot.integrity.reconcile.find((item: { diff: number }) => item.diff !== 0).diff).toBe(12_345);
    });

    test("không xem được báo cáo của user khác", async () => {
        await seedMonth();
        const closed = await call(MonthlyReportService.close({ year: YEAR, month: MONTH }));
        testAuth.userId = new mongoose.Types.ObjectId().toString();
        expect((await call(MonthlyReportService.getById(closed.data._id))).status).toBe(404);
        expect((await call(MonthlyReportService.list())).data).toHaveLength(0);
    });
});

describe("Báo cáo tháng — ghi chú", () => {
    test("sửa ghi chú, giới hạn độ dài; snapshot không đổi", async () => {
        await seedMonth();
        const closed = await call(MonthlyReportService.close({ year: YEAR, month: MONTH }));
        const updated = await call(MonthlyReportService.updateReflection(closed.data._id, { note: "rút kinh nghiệm" }));
        expect(updated.data.reflection.note).toBe("rút kinh nghiệm");
        expect(updated.data.snapshot.summary.expense).toBe(1_000_000);
        const tooLong = await call(MonthlyReportService.updateReflection(closed.data._id, { note: "a".repeat(2001) }));
        expect(tooLong.status).toBe(400);
    });

    test("answers chỉ nhận key có trong REPORT_PROMPTS (hiện rỗng nên bỏ hết)", () => {
        const result = normalizeReflection({ answers: [{ key: "x", answer: "y" }] });
        expect(result.ok && result.value.answers).toEqual([]);
    });
});

describe("Báo cáo tháng — chia sẻ có hạn", () => {
    async function closedReport() {
        await seedMonth();
        const closed = await call(MonthlyReportService.close({ year: YEAR, month: MONTH, note: "riêng tư" }));
        return closed.data._id as string;
    }

    test("link bắt buộc có hạn 7 hoặc 30 ngày, phải chọn ít nhất một khối", async () => {
        const id = await closedReport();
        const { MonthlyReportShareService } = await import("@/server/services/monthly-report-share.service");
        const noExpiry = await call(MonthlyReportShareService.createShareLink(id, { expiresInDays: null as any, sections: ["summary"] }));
        expect(noExpiry.status).toBe(400);
        const badDays = await call(MonthlyReportShareService.createShareLink(id, { expiresInDays: 365, sections: ["summary"] }));
        expect(badDays.status).toBe(400);
        const noSection = await call(MonthlyReportShareService.createShareLink(id, { expiresInDays: 7, sections: [] }));
        expect(noSection.status).toBe(400);
        const ok = await call(MonthlyReportShareService.createShareLink(id, { sections: ["summary"] }));
        expect(ok.status).toBe(200);
        expect(new Date(ok.data.expiresAt).getTime() - Date.now()).toBeGreaterThan(6.9 * 86_400_000);
    });

    test("public chỉ trả khối được chọn; ghi chú, độ tin cậy, số dư từng nguồn không lọt ra", async () => {
        const id = await closedReport();
        const { MonthlyReportShareService } = await import("@/server/services/monthly-report-share.service");
        const created = await call(
            MonthlyReportShareService.createShareLink(id, { expiresInDays: 7, sections: ["summary", "expense"] }),
        );
        const view = await call(MonthlyReportShareService.getPublicReport(created.data.token));
        expect(view.status).toBe(200);
        expect(view.data.snapshot.summary.income).toBe(10_000_000);
        expect(view.data.snapshot.expense.top[0].note).toBe("");
        expect(view.data.snapshot.assets).toBeUndefined();
        expect(view.data.snapshot.integrity).toBeUndefined();
        expect(view.data.snapshot.cards).toBeUndefined();
        expect(view.data.note).toBeNull();
        expect(JSON.stringify(view.body)).not.toContain("riêng tư");

        const withNote = await call(
            MonthlyReportShareService.createShareLink(id, { expiresInDays: 7, sections: ["note"] }),
        );
        expect((await call(MonthlyReportShareService.getPublicReport(withNote.data.token))).data.note).toBe("riêng tư");
    });

    test("hết hạn, thu hồi, token sai đều 404; link báo cáo không mở được như link nguồn", async () => {
        const id = await closedReport();
        const { MonthlyReportShareService } = await import("@/server/services/monthly-report-share.service");
        const { ShareLinksService } = await import("@/server/services/share-links.service");
        const ShareLinksModel = (await import("@/server/models/share-links.model")).default;
        const created = await call(
            MonthlyReportShareService.createShareLink(id, { expiresInDays: 7, sections: ["summary"] }),
        );
        const token = created.data.token as string;

        expect((await call(ShareLinksService.getPublicShareInfo(token))).status).toBe(404);
        expect((await call(MonthlyReportShareService.getPublicReport("x".repeat(43)))).status).toBe(404);

        await ShareLinksModel.updateOne({ _id: created.data._id }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
        expect((await call(MonthlyReportShareService.getPublicReport(token))).status).toBe(404);

        await ShareLinksModel.updateOne({ _id: created.data._id }, { $set: { expiresAt: new Date(Date.now() + 86_400_000) } });
        expect((await call(MonthlyReportShareService.getPublicReport(token))).status).toBe(200);
        expect((await call(ShareLinksService.revokeShareLink(created.data._id))).status).toBe(200);
        expect((await call(MonthlyReportShareService.getPublicReport(token))).status).toBe(404);
    });

    test("không tạo link cho báo cáo của user khác", async () => {
        const id = await closedReport();
        const { MonthlyReportShareService } = await import("@/server/services/monthly-report-share.service");
        testAuth.userId = new mongoose.Types.ObjectId().toString();
        expect((await call(MonthlyReportShareService.createShareLink(id, { sections: ["summary"] }))).status).toBe(404);
    });
});
