import { describe, expect, test } from "bun:test";
import { SourcesOfMoneyType } from "@/libs/interfaces/sourcesOfMoneyData";
import {
    allocatePlanned,
    buildPlannedShortfalls,
    getForecastAmount,
    getSpendableAmount,
    getSpendImpact,
} from "@/libs/utils/plannedForecast";

const bank = (balance: number, reservedAmount = 0, _id = "s1") => ({
    _id,
    type: SourcesOfMoneyType.BANK,
    balance,
    reservedAmount,
});
const card = (creditLimit: number, currentDebt: number, reservedAmount = 0, _id = "c1") => ({
    _id,
    type: SourcesOfMoneyType.CREDIT_CARD,
    balance: 0,
    reservedAmount,
    creditDetails: { creditLimit, currentDebt },
});
const planned = (_id: string, amount: number, day: string, sourceOfMoneyId = "s1", status = "PENDING") => ({
    _id,
    amount,
    plannedAt: `${day}T12:00:00+07:00`,
    sourceOfMoneyId,
    status,
});

describe("Dự báo chi dự kiến (giữ chỗ mềm)", () => {
    test("số còn chi được và số dư dự kiến (được âm)", () => {
        expect(getSpendableAmount(bank(3_000_000))).toBe(3_000_000);
        expect(getSpendableAmount(card(10_000_000, 4_000_000))).toBe(6_000_000);
        expect(getForecastAmount(bank(3_000_000, 3_500_000))).toBe(-500_000);
        expect(getForecastAmount(card(10_000_000, 4_000_000, 1_000_000))).toBe(5_000_000);
    });

    test("phân bổ theo ngày, sớm trước: khoản sau thiếu trước", () => {
        const items = [
            planned("internet", 300_000, "2026-12-10"),
            planned("nha", 2_500_000, "2026-12-05"),
            planned("khac", 100_000, "2026-12-01", "s2"),
            planned("da-huy", 900_000, "2026-12-02", "s1", "CANCELLED"),
        ];
        const result = allocatePlanned(bank(2_000_000, 2_800_000), items);
        expect(result.map((r) => [r.item._id, r.shortfall])).toEqual([
            ["nha", 500_000],
            ["internet", 300_000],
        ]);
        expect(allocatePlanned(bank(3_000_000, 2_800_000), items).every((r) => r.shortfall === 0)).toBe(true);
    });

    test("buildPlannedShortfalls chỉ chứa khoản thiếu, trên mọi nguồn", () => {
        const items = [planned("a", 100, "2026-12-05"), planned("b", 500, "2026-12-06", "c1")];
        const map = buildPlannedShortfalls([bank(60, 100), card(1_000, 800, 500)], items);
        expect(map.get("a")).toBe(40);
        expect(map.get("b")).toBe(300);
        expect(buildPlannedShortfalls([bank(1_000, 100)], items).size).toBe(0);
    });

    test("tác động một khoản chi: chỉ báo khi lấn vào giữ chỗ mà vẫn trong số còn chi được", () => {
        const items = [planned("nha", 2_500_000, "2026-12-05")];
        const source = bank(3_000_000, 2_500_000);
        expect(getSpendImpact(source, items, 400_000)).toBeNull();
        const impact = getSpendImpact(source, items, 1_000_000);
        expect(impact?.forecastAfter).toBe(-500_000);
        expect(impact?.spendableAfter).toBe(2_000_000);
        expect(impact?.shortItems.map((s) => [s.item._id, s.shortfall])).toEqual([["nha", 500_000]]);
        // Vượt cả số dư thật: server sẽ từ chối, không phải cảnh báo giữ chỗ
        expect(getSpendImpact(source, items, 3_000_001)).toBeNull();
        // Không có giữ chỗ / không trừ thêm
        expect(getSpendImpact(bank(100), [], 50)).toBeNull();
        expect(getSpendImpact(source, items, 0)).toBeNull();
        expect(getSpendImpact(null, items, 1)).toBeNull();
    });
});
